use serde::Serialize;
use std::collections::HashMap;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

use crate::desk::{self, WinRect};
use crate::lines;
use crate::AppState;

const SPRITE_RES: f64 = 32.0;
const GRAVITY: f64 = 2400.0;
const JUMP: f64 = 720.0;
const WALK: f64 = 55.0;
const RUN: f64 = 150.0;
const CHASE: f64 = 125.0;
const CLIMB: f64 = 80.0;
const OVERLAY_PREFIX: &str = "overlay-";

#[derive(Clone, Copy, PartialEq, Debug)]
enum Mode {
    Idle,
    Walk,
    Run,
    Chase,
    Sit,
    Sleep,
    Air,
    Drag,
    Happy,
    Sad,
    Prep,
    Climb,
    Hang,
    Talk,
}

#[derive(Clone, Copy, Debug)]
enum Then {
    Nothing,
    Jump { win: Option<u64>, tx: f64, ty: f64 },
    Climb { win: Option<u64>, wall: f64, top: f64, side: f64, hang: bool },
    Comfort(u64),
}

#[derive(Clone, Copy, Debug)]
struct ClimbState {
    win: Option<u64>,
    wall: f64,
    top: f64,
    side: f64,
    hang: bool,
    sweat: f64,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Area {
    x: f64,
    y: f64,
    w: f64,
    h: f64,
    wx: f64,
    wy: f64,
    ww: f64,
    wh: f64,
    css: f64,
}

#[derive(Clone, Copy, Debug)]
struct Surface {
    x0: f64,
    x1: f64,
    y: f64,
    win: Option<u64>,
}

#[derive(Clone, Default)]
pub struct Screens {
    areas: Vec<Area>,
    cursor_div: f64,
}

#[derive(Clone, Serialize)]
struct PetView {
    id: String,
    kind: String,
    x: f64,
    y: f64,
    s: f64,
    a: &'static str,
    f: i8,
}

#[derive(Clone, Serialize)]
struct FxView {
    k: &'static str,
    x: f64,
    y: f64,
}

#[derive(Clone, Serialize)]
struct FramePayload {
    o: String,
    pets: Vec<PetView>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    fx: Vec<FxView>,
}

#[derive(Clone, Serialize)]
pub struct SayPayload {
    id: Option<String>,
    text: String,
    ms: u64,
}

#[derive(Clone, Copy)]
struct Fx {
    k: &'static str,
    x: f64,
    y: f64,
}

#[derive(Default)]
struct Out {
    says: Vec<SayPayload>,
    fx: Vec<Fx>,
}

impl Out {
    fn say(&mut self, p: &Pet, text: &str, ms: u64) {
        self.says.push(SayPayload { id: Some(p.id.clone()), text: text.into(), ms });
    }
}

struct Pet {
    id: String,
    num: u64,
    kind: String,
    x: f64,
    y: f64,
    vx: f64,
    vy: f64,
    mode: Mode,
    timer: f64,
    dir: f64,
    after_land: (Mode, f64),
    drag_off: (f64, f64),
    trail: Vec<(f64, f64, f64)>,
    size: f64,
    on: Option<u64>,
    on_last: (f64, f64),
    aimed: bool,
    goal: Option<f64>,
    goal_until: f64,
    then: Then,
    climb: Option<ClimbState>,
    chase_pet: Option<u64>,
    edge_ok: f64,
    cd_social: f64,
    cd_shake: f64,
    hurt: bool,
    comfort: Option<u64>,
}

impl Pet {
    fn anim(&self) -> &'static str {
        match self.mode {
            Mode::Idle => "idle",
            Mode::Walk => "walk",
            Mode::Run | Mode::Chase => "run",
            Mode::Sit => "sit",
            Mode::Sleep => "sleep",
            Mode::Air if self.vy < 0.0 => "jump",
            Mode::Air => "fall",
            Mode::Drag => "drag",
            Mode::Happy => "happy",
            Mode::Sad => "sad",
            Mode::Prep => "crouch",
            Mode::Climb => "climb",
            Mode::Hang => "hang",
            Mode::Talk => "talk",
        }
    }

    fn grounded(&self) -> bool {
        !matches!(self.mode, Mode::Air | Mode::Drag | Mode::Climb | Mode::Hang)
    }

    fn free(&self) -> bool {
        matches!(self.mode, Mode::Idle | Mode::Walk | Mode::Sit) && self.goal.is_none() && self.chase_pet.is_none()
    }

    fn cx(&self) -> f64 {
        self.x + self.size / 2.0
    }

    fn feet(&self) -> f64 {
        self.y + self.size
    }

    fn launch(&mut self, vy: f64, vx: f64, then: Mode, secs: f64) {
        self.mode = Mode::Air;
        self.vy = vy;
        self.vx = vx;
        self.after_land = (then, secs);
        self.on = None;
        self.climb = None;
        self.aimed = false;
    }

    fn reset_plans(&mut self) {
        self.goal = None;
        self.then = Then::Nothing;
        self.climb = None;
        self.chase_pet = None;
        self.aimed = false;
        self.comfort = None;
    }

    fn hit(&self, cx: f64, cy: f64) -> bool {
        let s = self.size;
        cx >= self.x + s * 0.16 && cx <= self.x + s * 0.84 && cy >= self.y + s * 0.1 && cy <= self.y + s
    }
}

struct Rng(u64);

impl Rng {
    fn next(&mut self) -> f64 {
        let mut x = self.0;
        x ^= x << 13;
        x ^= x >> 7;
        x ^= x << 17;
        self.0 = x;
        (x >> 11) as f64 / (1u64 << 53) as f64
    }

    fn range(&mut self, a: f64, b: f64) -> f64 {
        a + (b - a) * self.next()
    }

    fn chance(&mut self, p: f64) -> bool {
        self.next() < p
    }

    fn index(&mut self, n: usize) -> usize {
        ((self.next() * n as f64) as usize).min(n.saturating_sub(1))
    }

    fn pick<'a>(&mut self, items: &[&'a str]) -> &'a str {
        items[self.index(items.len())]
    }
}

struct Queued {
    at: f64,
    num: u64,
    text: &'static str,
    conv: u64,
    talk: bool,
    wake: bool,
    ms: u64,
}

fn line_secs(text: &str) -> f64 {
    let body = text.strip_prefix('[').and_then(|t| t.split_once(']')).map_or(text, |(_, rest)| rest);
    (1.4 + body.chars().count() as f64 * 0.05).clamp(1.9, 3.8)
}

pub struct World {
    pets: Vec<Pet>,
    rng: Rng,
    clock: f64,
    next_id: u64,
    sprite_css: f64,
    last_break: Instant,
    force_frame: bool,
    frame_tick: u64,
    last_frames: Vec<String>,
    ignoring: Vec<Option<bool>>,
    wins: HashMap<u64, WinRect>,
    win_surfaces: Vec<Surface>,
    queue: Vec<Queued>,
    conv: u64,
    next_social: f64,
    next_solo: f64,
    tags: Vec<(u64, u64, f64)>,
}

impl Default for World {
    fn default() -> Self {
        let seed = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos() as u64)
            .unwrap_or(0x9E37_79B9_7F4A_7C15)
            | 1;
        Self {
            pets: Vec::new(),
            rng: Rng(seed),
            clock: 0.0,
            next_id: 0,
            sprite_css: SPRITE_RES * 3.0,
            last_break: Instant::now(),
            force_frame: true,
            frame_tick: 0,
            last_frames: Vec::new(),
            ignoring: Vec::new(),
            wins: HashMap::new(),
            win_surfaces: Vec::new(),
            queue: Vec::new(),
            conv: 0,
            next_social: 8.0,
            next_solo: 25.0,
            tags: Vec::new(),
        }
    }
}

#[derive(Default)]
struct TickOut {
    frames: Vec<FramePayload>,
    ignore: Vec<(usize, bool)>,
    says: Vec<SayPayload>,
}

#[derive(Clone, Copy)]
pub struct Opts {
    pub speed: f64,
    pub quiet: bool,
    pub break_minutes: u32,
    pub fps: u32,
    pub explore: bool,
    pub chatter: bool,
}

struct Ctx<'a> {
    areas: &'a [Area],
    surfaces: &'a [Surface],
    wins: &'a HashMap<u64, WinRect>,
    targets: &'a [(u64, f64)],
    cursor: (f64, f64),
    opts: Opts,
    sprite_css: f64,
    clock: f64,
}

fn covered(areas: &[Area], x: f64, y: f64) -> bool {
    areas.iter().any(|a| x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h)
}

fn area_for(areas: &[Area], cx: f64, bottom: f64) -> Option<&Area> {
    let mut best: Option<(f64, &Area)> = None;
    for a in areas {
        let dx = if cx < a.x {
            a.x - cx
        } else if cx > a.x + a.w {
            cx - a.x - a.w
        } else {
            0.0
        };
        let dy = if bottom < a.y {
            a.y - bottom
        } else if bottom > a.y + a.h {
            bottom - a.y - a.h
        } else {
            0.0
        };
        let d = dx * 1000.0 + dy;
        if best.is_none_or(|(bd, _)| d < bd) {
            best = Some((d, a));
        }
    }
    best.map(|(_, a)| a)
}

fn support(surfaces: &[Surface], cx: f64, feet: f64, tol: f64) -> Option<Surface> {
    surfaces
        .iter()
        .filter(|s| cx >= s.x0 && cx <= s.x1 && (s.y - feet).abs() <= tol)
        .min_by(|a, b| (a.y - feet).abs().total_cmp(&(b.y - feet).abs()))
        .copied()
}

fn below(surfaces: &[Surface], cx: f64, feet: f64) -> Option<Surface> {
    surfaces
        .iter()
        .filter(|s| cx >= s.x0 && cx <= s.x1 && s.y >= feet - 1.0)
        .min_by(|a, b| a.y.total_cmp(&b.y))
        .copied()
}

fn floors(areas: &[Area]) -> Vec<Surface> {
    areas
        .iter()
        .map(|a| Surface { x0: a.wx, x1: a.wx + a.ww, y: a.wy + a.wh, win: None })
        .collect()
}

fn aim(p: &mut Pet, tx: f64, ty: f64, unit: f64) {
    let g = GRAVITY * unit;
    let dh = p.feet() - ty;
    let h = dh.max(0.0) + p.size * 0.55;
    let vy = -(2.0 * g * h).sqrt();
    let rise = -vy / g;
    let fall = (2.0 * (h - dh).max(1.0) / g).sqrt();
    let vx = (tx - p.cx()) / (rise + fall);
    p.launch(vy, vx, Mode::Happy, 0.7);
    p.aimed = true;
    if vx.abs() > 1.0 {
        p.dir = vx.signum();
    }
}

fn land(p: &mut Pet, s: Surface, ctx: &Ctx, rng: &mut Rng, out: &mut Out, unit: f64) {
    let impact = p.vy;
    p.y = s.y - p.size;
    p.vy = 0.0;
    p.vx = 0.0;
    p.aimed = false;
    p.on = s.win;
    if let Some(r) = s.win.and_then(|id| ctx.wins.get(&id)) {
        p.on_last = (r.x, r.y);
    }
    if impact > 900.0 * unit {
        out.fx.push(Fx { k: "dust", x: p.cx(), y: s.y });
    }
    if impact > 2200.0 * unit && !ctx.opts.quiet {
        p.mode = Mode::Sad;
        p.timer = 1.6;
        p.hurt = true;
        out.say(p, rng.pick(&["Ui da!", "Đau quá 😵", "Nhẹ tay thôi mà!", "Phản lưới nhà…"]), 1600);
    } else {
        p.mode = p.after_land.0;
        p.timer = p.after_land.1;
    }
    p.after_land = (Mode::Idle, 2.0);
}

fn start_then(p: &mut Pet, ctx: &Ctx, rng: &mut Rng, out: &mut Out, unit: f64) {
    match std::mem::replace(&mut p.then, Then::Nothing) {
        Then::Jump { win, tx, ty } => {
            let ty = match win {
                Some(id) => match ctx.wins.get(&id) {
                    Some(r) => r.y,
                    None => {
                        p.mode = Mode::Idle;
                        p.timer = 1.0;
                        return;
                    }
                },
                None => ty,
            };
            if rng.chance(0.35) {
                out.say(p, rng.pick(lines::JUMP_UP), 1400);
            }
            aim(p, tx, ty, unit);
            out.fx.push(Fx { k: "dust", x: p.cx(), y: p.feet() });
        }
        Then::Climb { win, wall, top, side, hang } => {
            p.mode = Mode::Climb;
            p.dir = side;
            p.on = None;
            p.climb = Some(ClimbState { win, wall, top, side, hang, sweat: ctx.clock + rng.range(1.0, 2.0) });
            out.fx.push(Fx { k: "dust", x: p.cx(), y: p.feet() });
        }
        _ => {
            p.mode = Mode::Idle;
            p.timer = 1.0;
        }
    }
}

fn arrive(p: &mut Pet, rng: &mut Rng) {
    p.goal = None;
    match p.then {
        Then::Jump { tx, .. } => {
            p.dir = if tx >= p.cx() { 1.0 } else { -1.0 };
            p.mode = Mode::Prep;
            p.timer = 0.35;
        }
        Then::Climb { side, .. } => {
            p.dir = side;
            p.mode = Mode::Prep;
            p.timer = 0.5;
        }
        Then::Comfort(num) => {
            p.then = Then::Nothing;
            p.comfort = Some(num);
            p.mode = Mode::Idle;
            p.timer = 0.5;
        }
        Then::Nothing => {
            p.mode = if rng.chance(0.4) { Mode::Happy } else { Mode::Idle };
            p.timer = rng.range(1.0, 2.5);
        }
    }
}

fn plan_explore(p: &mut Pet, ctx: &Ctx, rng: &mut Rng, out: &mut Out, unit: f64) -> bool {
    let (cx, feet, size) = (p.cx(), p.feet(), p.size);
    let cands: Vec<Surface> = ctx
        .surfaces
        .iter()
        .filter(|s| s.win.is_some() && s.win != p.on && s.y < feet - size * 0.4 && s.x1 - s.x0 >= size * 1.1)
        .filter(|s| (s.x0.max(cx.min(s.x1)) - cx).abs() < 1500.0 * unit)
        .copied()
        .collect();
    if cands.is_empty() {
        return false;
    }
    let s = cands[rng.index(cands.len())];
    let land_x = cx.clamp(s.x0 + size * 0.5, s.x1 - size * 0.5);
    let dh = feet - s.y;
    if dh <= size * 2.3 {
        let side = if land_x >= cx { 1.0 } else { -1.0 };
        let approach = land_x - side * size * 1.1;
        p.then = Then::Jump { win: s.win, tx: land_x, ty: s.y };
        p.goal = Some(approach);
        p.goal_until = ctx.clock + 20.0;
        p.mode = Mode::Walk;
        return true;
    }
    let Some(r) = s.win.and_then(|id| ctx.wins.get(&id)) else {
        return false;
    };
    if r.y + r.h < feet - size * 0.6 {
        return false;
    }
    let mut sides = Vec::new();
    if (s.x0 - r.x).abs() < 2.0 && covered(ctx.areas, r.x - size * 0.4, feet - size * 0.5) {
        sides.push((r.x, 1.0));
    }
    if (s.x1 - (r.x + r.w)).abs() < 2.0 && covered(ctx.areas, r.x + r.w + size * 0.4, feet - size * 0.5) {
        sides.push((r.x + r.w, -1.0));
    }
    let Some(&(wall, side)) = sides.iter().min_by(|a, b| (a.0 - cx).abs().total_cmp(&(b.0 - cx).abs())) else {
        return false;
    };
    p.then = Then::Climb { win: s.win, wall, top: r.y, side, hang: false };
    p.goal = Some(wall - side * size * 0.3);
    p.goal_until = ctx.clock + 25.0;
    p.mode = Mode::Walk;
    if rng.chance(0.5) {
        out.say(p, rng.pick(lines::CLIMB_START), 1800);
    }
    true
}

fn choose_next(p: &mut Pet, ctx: &Ctx, rng: &mut Rng, out: &mut Out, unit: f64) {
    p.chase_pet = None;
    if p.goal.is_some() && ctx.clock < p.goal_until {
        p.mode = Mode::Walk;
        p.timer = 30.0;
        return;
    }
    p.goal = None;
    p.then = Then::Nothing;
    let explore = ctx.opts.explore && !ctx.opts.quiet;
    let multi = ctx.areas.len() > 1;
    let on_win = p.on.is_some();
    let table: Vec<(u8, f64, f64, f64)> = if ctx.opts.quiet {
        vec![(0, 35.0, 3.0, 7.0), (1, 25.0, 2.0, 5.0), (4, 25.0, 5.0, 12.0), (5, 15.0, 12.0, 30.0)]
    } else {
        vec![
            (0, 24.0, 2.0, 5.0),
            (1, 30.0, 2.0, 6.0),
            (2, 7.0, 1.0, 2.5),
            (4, 11.0, 4.0, 8.0),
            (5, if on_win { 3.0 } else { 6.0 }, 8.0, 20.0),
            (3, 6.0, 3.0, 6.0),
            (6, 5.0, 0.0, 0.0),
            (7, 4.0, 1.2, 2.0),
            (8, if explore { 11.0 } else { 0.0 }, 0.0, 0.0),
            (9, if multi { 5.0 } else { 0.0 }, 0.0, 0.0),
            (10, if on_win { 8.0 } else { 0.0 }, 0.0, 0.0),
        ]
    };
    let total: f64 = table.iter().map(|t| t.1).sum();
    let mut r = rng.next() * total;
    let mut chosen = table[0];
    for t in &table {
        if r < t.1 {
            chosen = *t;
            break;
        }
        r -= t.1;
    }
    let (kind, _, lo, hi) = chosen;
    if matches!(kind, 1 | 2) && rng.chance(0.5) {
        p.dir = -p.dir;
    }
    match kind {
        6 => {
            p.launch(-JUMP * unit * rng.range(0.7, 1.0), p.dir * 90.0 * unit, Mode::Idle, 1.5);
            return;
        }
        8 => {
            if plan_explore(p, ctx, rng, out, unit) {
                p.timer = 30.0;
                return;
            }
        }
        9 => {
            let here = area_for(ctx.areas, p.cx(), p.feet()).cloned();
            let others: Vec<&Area> = ctx.areas.iter().filter(|a| Some(*a) != here.as_ref()).collect();
            if !others.is_empty() {
                let a = others[rng.index(others.len())];
                p.goal = Some(a.wx + rng.range(0.2, 0.8) * a.ww);
                p.goal_until = ctx.clock + 40.0;
                p.mode = Mode::Walk;
                p.timer = 40.0;
                if rng.chance(0.6) {
                    out.say(p, rng.pick(lines::TRAVEL), 2000);
                }
                return;
            }
        }
        10 => {
            p.launch(-JUMP * unit * 0.45, p.dir * 160.0 * unit, Mode::Idle, 1.2);
            return;
        }
        _ => {}
    }
    p.mode = match kind {
        1 => Mode::Walk,
        2 => Mode::Run,
        3 => Mode::Chase,
        4 => Mode::Sit,
        5 => Mode::Sleep,
        7 => Mode::Happy,
        _ => Mode::Idle,
    };
    p.timer = if hi > 0.0 { rng.range(lo, hi) } else { rng.range(2.0, 4.0) };
}

fn step(p: &mut Pet, dt: f64, ctx: &Ctx, rng: &mut Rng, out: &mut Out) {
    if p.mode == Mode::Drag {
        p.x = ctx.cursor.0 - p.drag_off.0;
        p.y = ctx.cursor.1 - p.drag_off.1;
        p.trail.push((ctx.clock, p.x, p.y));
        if p.trail.len() > 10 {
            p.trail.remove(0);
        }
        if let Some(a) = area_for(ctx.areas, p.cx(), p.feet()) {
            p.size = ctx.sprite_css / a.css;
        }
        return;
    }

    let Some(area) = area_for(ctx.areas, p.cx(), p.feet()).cloned() else {
        return;
    };
    let size = ctx.sprite_css / area.css;
    if (size - p.size).abs() > 0.01 {
        p.x += (p.size - size) / 2.0;
        p.y += p.size - size;
        p.size = size;
    }
    let unit = 1.0 / area.css;
    let half = size / 2.0;
    let inner = size * 0.34;

    if let Some(id) = p.on {
        match ctx.wins.get(&id) {
            Some(r) => {
                let (dx, dy) = (r.x - p.on_last.0, r.y - p.on_last.1);
                if dx != 0.0 || dy != 0.0 {
                    p.x += dx;
                    p.y += dy;
                    p.on_last = (r.x, r.y);
                    if dx.hypot(dy) > 45.0 * unit && ctx.clock > p.cd_shake {
                        p.cd_shake = ctx.clock + 6.0;
                        out.say(p, rng.pick(lines::WINDOW_SHAKE), 1500);
                    }
                }
            }
            None => {
                p.on = None;
                if p.grounded() {
                    p.reset_plans();
                    p.launch(0.0, 0.0, Mode::Sad, 1.2);
                    if rng.chance(0.7) {
                        out.say(p, rng.pick(lines::WINDOW_GONE), 1600);
                    }
                }
            }
        }
    }

    p.timer -= dt;
    match p.mode {
        Mode::Air => {
            p.vy += GRAVITY * unit * dt;
            let nx = p.x + p.vx * dt;
            if p.aimed || covered(ctx.areas, nx + half + p.vx.signum() * inner, p.y + size * 0.5) {
                p.x = nx;
            } else {
                p.vx = -p.vx * 0.4;
                if p.vx.abs() > 1.0 {
                    p.dir = p.vx.signum();
                }
            }
            if !p.aimed {
                p.vx *= (1.0 - 0.6 * dt).max(0.0);
            }
            let prev_feet = p.feet();
            let prev_y = p.y;
            p.y += p.vy * dt;
            if p.vy < 0.0 && !covered(ctx.areas, p.cx(), p.y + size * 0.1) {
                p.y = prev_y;
                p.vy = 0.0;
            }
            if p.vy >= 0.0 {
                let (cx, nf) = (p.cx(), p.feet());
                let hit = ctx
                    .surfaces
                    .iter()
                    .filter(|s| cx >= s.x0 && cx <= s.x1 && prev_feet <= s.y + 1.0 && nf >= s.y)
                    .min_by(|a, b| a.y.total_cmp(&b.y))
                    .copied();
                if let Some(s) = hit {
                    land(p, s, ctx, rng, out, unit);
                } else if nf > area.y + area.h + size {
                    if let Some(s) = below(ctx.surfaces, area.wx + area.ww / 2.0, area.y) {
                        p.x = p.x.clamp(s.x0 - half + inner, s.x1 - half - inner);
                        p.y = s.y - size;
                        land(p, s, ctx, rng, out, unit);
                    }
                }
            }
            return;
        }
        Mode::Climb => {
            let Some(mut c) = p.climb else {
                p.launch(0.0, 0.0, Mode::Idle, 1.0);
                return;
            };
            if let Some(id) = c.win {
                match ctx.wins.get(&id) {
                    Some(r) => {
                        c.wall = if c.side > 0.0 { r.x } else { r.x + r.w };
                        c.top = r.y;
                    }
                    None => {
                        p.launch(0.0, -c.side * 60.0 * unit, Mode::Sad, 1.2);
                        out.say(p, rng.pick(lines::WINDOW_GONE), 1600);
                        return;
                    }
                }
            }
            p.dir = c.side;
            p.x = c.wall - c.side * size * 0.14 - half;
            p.y -= CLIMB * unit * ctx.opts.speed.max(0.6) * dt;
            if ctx.clock > c.sweat {
                c.sweat = ctx.clock + rng.range(1.2, 2.2);
                out.fx.push(Fx { k: "sweat", x: p.cx() - c.side * size * 0.2, y: p.y + size * 0.2 });
            }
            let ceiling = !covered(ctx.areas, p.cx(), p.y + size * 0.05);
            if c.hang && (p.y <= c.top || ceiling) {
                p.climb = None;
                p.mode = Mode::Hang;
                p.timer = rng.range(1.5, 3.2);
                if rng.chance(0.45) {
                    out.say(p, rng.pick(lines::WALL_HANG), 1600);
                }
                p.climb = Some(c);
                return;
            }
            if !c.hang && p.y + size * 0.55 <= c.top {
                p.climb = None;
                p.y = c.top - size;
                p.x = c.wall + c.side * size * 0.25 - half;
                p.on = c.win;
                if let Some(r) = c.win.and_then(|id| ctx.wins.get(&id)) {
                    p.on_last = (r.x, r.y);
                }
                p.mode = Mode::Happy;
                p.timer = 1.1;
                out.fx.push(Fx { k: "dust", x: c.wall, y: c.top });
                if rng.chance(0.6) {
                    out.say(p, rng.pick(lines::CLIMB_TOP), 1800);
                }
                return;
            }
            if ceiling {
                p.launch(0.0, -c.side * 80.0 * unit, Mode::Idle, 1.0);
                return;
            }
            p.climb = Some(c);
            return;
        }
        Mode::Hang => {
            if let Some(c) = p.climb {
                p.x = c.wall - c.side * size * 0.14 - half;
            }
            if p.timer <= 0.0 {
                let side = p.dir;
                if rng.chance(0.65) {
                    out.fx.push(Fx { k: "dust", x: p.cx() + side * half * 0.5, y: p.y + size * 0.6 });
                    p.launch(-JUMP * unit * 0.5, -side * 240.0 * unit, Mode::Happy, 0.8);
                    p.dir = -side;
                } else {
                    p.launch(0.0, -side * 40.0 * unit, Mode::Idle, 1.0);
                }
            }
            return;
        }
        Mode::Prep => {
            if p.timer <= 0.0 {
                start_then(p, ctx, rng, out, unit);
            }
            return;
        }
        Mode::Walk | Mode::Run | Mode::Chase => {
            let (cx, feet) = (p.cx(), p.feet());
            if let Some(gx) = p.goal {
                let dx = gx - cx;
                if dx.abs() < 8.0 * unit {
                    arrive(p, rng);
                    return;
                }
                if ctx.clock > p.goal_until {
                    p.reset_plans();
                    p.mode = Mode::Idle;
                    p.timer = 1.0;
                    return;
                }
                p.dir = dx.signum();
                p.mode = if dx.abs() > 380.0 * unit { Mode::Run } else { Mode::Walk };
            }
            if p.mode == Mode::Chase {
                let tx = match p.chase_pet {
                    Some(n) => ctx.targets.iter().find(|t| t.0 == n).map(|t| t.1),
                    None => Some(ctx.cursor.0),
                };
                match tx {
                    Some(tx) => {
                        let dx = tx - cx;
                        if p.chase_pet.is_none() && dx.abs() < 26.0 * unit {
                            p.mode = Mode::Happy;
                            p.timer = 1.5;
                        } else if dx.abs() > 2.0 {
                            p.dir = dx.signum();
                        }
                    }
                    None => p.chase_pet = None,
                }
            }
            if matches!(p.mode, Mode::Walk | Mode::Run | Mode::Chase) {
                let base = match p.mode {
                    Mode::Walk => WALK,
                    Mode::Run => RUN,
                    _ => CHASE,
                };
                let nx = p.x + p.dir * base * unit * ctx.opts.speed * dt;
                let ncx = nx + half;
                if !covered(ctx.areas, ncx + p.dir * inner, feet - size * 0.3) {
                    let beyond = ncx + p.dir * size * 0.75;
                    let step_up = ctx
                        .surfaces
                        .iter()
                        .filter(|s| beyond >= s.x0 && beyond <= s.x1 && s.y < feet - 2.0 && s.y >= feet - size * 2.3)
                        .max_by(|a, b| a.y.total_cmp(&b.y))
                        .copied();
                    if let Some(s) = step_up {
                        p.then = Then::Jump { win: s.win, tx: beyond + p.dir * size * 0.25, ty: s.y };
                        p.mode = Mode::Prep;
                        p.timer = 0.3;
                    } else if ctx.opts.explore && !ctx.opts.quiet && p.on.is_none() && p.goal.is_none() && rng.chance(0.4) {
                        let wall = if p.dir > 0.0 { area.x + area.w } else { area.x };
                        let top = (feet - rng.range(0.35, 0.7) * area.h).max(area.y + size * 0.4);
                        p.then = Then::Climb { win: None, wall, top, side: p.dir, hang: true };
                        p.mode = Mode::Prep;
                        p.timer = 0.45;
                        if rng.chance(0.4) {
                            out.say(p, rng.pick(lines::CLIMB_START), 1600);
                        }
                    } else {
                        p.dir = -p.dir;
                        if p.goal.is_some() {
                            p.reset_plans();
                            p.mode = Mode::Idle;
                            p.timer = 1.5;
                        } else if p.mode == Mode::Chase {
                            p.mode = Mode::Sit;
                            p.timer = 2.0;
                        }
                    }
                    return;
                }
                let ahead = ncx + p.dir * size * 0.28;
                if support(ctx.surfaces, ahead, feet, 3.0).is_none() && ctx.clock > p.edge_ok {
                    let drop = below(ctx.surfaces, ahead, feet).map(|s| s.y - feet).unwrap_or(f64::MAX);
                    if drop < size * 0.7 || p.goal.is_some() {
                        p.x = nx;
                    } else {
                        let r = rng.next();
                        if r < 0.5 {
                            p.dir = -p.dir;
                        } else if r < 0.8 {
                            p.launch(-JUMP * unit * 0.4, p.dir * 150.0 * unit, Mode::Idle, 1.2);
                            return;
                        } else {
                            p.edge_ok = ctx.clock + 1.0;
                            p.x = nx;
                        }
                    }
                } else {
                    p.x = nx;
                }
            }
        }
        _ => {}
    }

    match support(ctx.surfaces, p.cx(), p.feet(), 3.0) {
        Some(s) => {
            p.y = s.y - size;
            if p.on != s.win {
                p.on = s.win;
                if let Some(r) = s.win.and_then(|id| ctx.wins.get(&id)) {
                    p.on_last = (r.x, r.y);
                }
            }
        }
        None => {
            p.launch(0.0, p.dir * 30.0 * unit, Mode::Idle, 1.0);
            return;
        }
    }
    if p.timer <= 0.0 {
        choose_next(p, ctx, rng, out, unit);
    }
}

impl World {
    fn find(&mut self, id: &str) -> Option<&mut Pet> {
        self.pets.iter_mut().find(|p| p.id == id)
    }

    fn index_of(&self, num: u64) -> Option<usize> {
        self.pets.iter().position(|p| p.num == num)
    }

    pub fn poke(&mut self, id: &str) {
        let (j1, j2) = (self.rng.range(0.65, 0.85), self.rng.range(1.0, 2.0));
        let sprite = self.sprite_css;
        if let Some(p) = self.find(id) {
            if p.grounded() {
                let u = p.size / sprite;
                p.reset_plans();
                p.launch(-JUMP * u * j1, 0.0, Mode::Happy, j2);
            }
        }
    }

    pub fn drag_start(&mut self, id: &str, cx: f64, cy: f64) {
        if let Some(p) = self.find(id) {
            p.reset_plans();
            p.mode = Mode::Drag;
            p.on = None;
            p.drag_off = (cx - p.x, cy - p.y);
            p.trail.clear();
            p.vx = 0.0;
            p.vy = 0.0;
        }
        self.force_frame = true;
    }

    pub fn drag_end(&mut self, id: &str) {
        let clock = self.clock;
        let sprite = self.sprite_css;
        if let Some(p) = self.find(id) {
            if p.mode != Mode::Drag {
                return;
            }
            let recent: Vec<_> = p.trail.iter().filter(|t| clock - t.0 < 0.1).copied().collect();
            let (vx, vy) = match (recent.first(), recent.last()) {
                (Some(a), Some(b)) if b.0 - a.0 > 0.005 => ((b.1 - a.1) / (b.0 - a.0), (b.2 - a.2) / (b.0 - a.0)),
                _ => (0.0, 0.0),
            };
            let lim = 3000.0 * p.size / sprite;
            p.launch(vy.clamp(-lim, lim), vx.clamp(-lim, lim), Mode::Idle, 1.5);
            if vx.abs() > 1.0 {
                p.dir = vx.signum();
            }
            p.trail.clear();
        }
    }

    pub fn is_dragging(&self) -> bool {
        self.pets.iter().any(|p| p.mode == Mode::Drag)
    }

    pub fn needs_fast_scan(&self) -> bool {
        self.pets.iter().any(|p| p.on.is_some() || p.climb.is_some_and(|c| c.win.is_some()) || matches!(p.then, Then::Jump { win: Some(_), .. } | Then::Climb { win: Some(_), .. }))
    }

    pub fn has_pets(&self) -> bool {
        !self.pets.is_empty()
    }

    pub fn request_frame(&mut self) {
        self.force_frame = true;
    }

    pub fn reset_break(&mut self) {
        self.last_break = Instant::now();
    }

    pub fn set_windows(&mut self, list: Vec<WinRect>, areas: &[Area]) {
        let mut segs = Vec::new();
        for (i, w) in list.iter().enumerate() {
            if w.w < 160.0 || w.h < 90.0 {
                continue;
            }
            let y = w.y;
            let cx = w.x + w.w / 2.0;
            let Some(a) = areas.iter().find(|a| cx >= a.x && cx <= a.x + a.w && y >= a.y && y <= a.y + a.h) else {
                continue;
            };
            let head = self.sprite_css / a.css;
            if y < a.wy + head * 1.05 || y > a.wy + a.wh - head * 0.6 {
                continue;
            }
            let mut parts = vec![(w.x.max(a.x), (w.x + w.w).min(a.x + a.w))];
            for o in &list[..i] {
                if o.w < 40.0 || o.h < 40.0 || o.y > y || o.y + o.h < y {
                    continue;
                }
                let (ox0, ox1) = (o.x, o.x + o.w);
                parts = parts
                    .into_iter()
                    .flat_map(|(a0, a1)| {
                        let mut v = Vec::new();
                        if ox1 <= a0 || ox0 >= a1 {
                            v.push((a0, a1));
                        } else {
                            if ox0 > a0 {
                                v.push((a0, ox0));
                            }
                            if ox1 < a1 {
                                v.push((ox1, a1));
                            }
                        }
                        v
                    })
                    .collect();
            }
            for (x0, x1) in parts {
                if x1 - x0 >= head * 0.9 {
                    segs.push(Surface { x0, x1, y, win: Some(w.id) });
                }
            }
        }
        self.wins = list.into_iter().map(|w| (w.id, w)).collect();
        self.win_surfaces = segs;
    }

    pub fn clear_windows(&mut self) {
        self.wins.clear();
        self.win_surfaces.clear();
    }

    fn react(&mut self, kind: &str) {
        let sprite = self.sprite_css;
        for p in self.pets.iter_mut() {
            if !p.grounded() {
                continue;
            }
            let u = p.size / sprite;
            let k = self.rng.range(0.85, 1.15);
            match kind {
                "party" => {
                    p.reset_plans();
                    p.launch(-JUMP * u * k, 0.0, Mode::Happy, 2.2)
                }
                "jump" => {
                    p.reset_plans();
                    p.launch(-JUMP * u * 0.6 * k, 0.0, Mode::Idle, 1.5)
                }
                "think" => {
                    p.mode = Mode::Sit;
                    p.timer = 4.0;
                }
                "sad" => {
                    p.mode = Mode::Sad;
                    p.timer = 2.5;
                }
                "wake" => {
                    if p.mode == Mode::Sleep {
                        p.mode = Mode::Idle;
                        p.timer = 1.0;
                    }
                }
                _ => {
                    p.mode = Mode::Happy;
                    p.timer = 2.0;
                }
            }
        }
    }

    fn queue_line(&mut self, at: f64, num: u64, text: &'static str, conv: u64, talk: bool, wake: bool) {
        self.queue.push(Queued { at, num, text, conv, talk, wake, ms: 2500 });
    }

    fn face(&mut self, a: usize, b: usize) {
        let (ax, bx) = (self.pets[a].cx(), self.pets[b].cx());
        self.pets[a].dir = if bx >= ax { 1.0 } else { -1.0 };
        self.pets[b].dir = -self.pets[a].dir;
    }

    fn social(&mut self, quiet: bool, out: &mut Out) {
        let now = self.clock;
        let mut dead: Vec<u64> = Vec::new();
        let due: Vec<Queued> = {
            let (ready, rest): (Vec<_>, Vec<_>) = std::mem::take(&mut self.queue).into_iter().partition(|q| q.at <= now);
            self.queue = rest;
            ready
        };
        for q in due {
            if dead.contains(&q.conv) {
                continue;
            }
            let Some(i) = self.index_of(q.num) else {
                dead.push(q.conv);
                continue;
            };
            if q.talk && self.pets[i].mode != Mode::Talk {
                dead.push(q.conv);
                continue;
            }
            if q.wake {
                let p = &mut self.pets[i];
                if p.mode == Mode::Sleep {
                    p.mode = Mode::Sad;
                    p.timer = 1.8;
                }
            }
            out.say(&self.pets[i], q.text, q.ms);
        }
        if !dead.is_empty() {
            self.queue.retain(|q| !dead.contains(&q.conv));
        }

        let tags = std::mem::take(&mut self.tags);
        for (a, b, until) in tags {
            let (Some(ia), Some(ib)) = (self.index_of(a), self.index_of(b)) else {
                continue;
            };
            if self.pets[ia].chase_pet != Some(b) || !self.pets[ib].grounded() {
                self.pets[ia].chase_pet = None;
                continue;
            }
            let dx = self.pets[ib].cx() - self.pets[ia].cx();
            let same = (self.pets[ib].feet() - self.pets[ia].feet()).abs() < self.pets[ia].size * 0.5;
            if dx.abs() < self.pets[ia].size * 0.45 && same {
                let (l1, l2) = lines::TAG_CAUGHT[self.rng.index(lines::TAG_CAUGHT.len())];
                self.pets[ia].chase_pet = None;
                self.pets[ia].mode = Mode::Happy;
                self.pets[ia].timer = 1.6;
                self.pets[ib].mode = Mode::Sad;
                self.pets[ib].timer = 1.6;
                self.face(ia, ib);
                self.conv += 1;
                self.queue_line(now, a, l1, self.conv, false, false);
                self.queue_line(now + 1.2, b, l2, self.conv, false, false);
                continue;
            }
            if now > until {
                let (l1, l2) = lines::TAG_ESCAPED[self.rng.index(lines::TAG_ESCAPED.len())];
                self.pets[ia].chase_pet = None;
                self.pets[ia].mode = Mode::Sit;
                self.pets[ia].timer = 2.0;
                self.pets[ib].mode = Mode::Happy;
                self.pets[ib].timer = 1.4;
                self.face(ia, ib);
                self.conv += 1;
                self.queue_line(now, a, l1, self.conv, false, false);
                self.queue_line(now + 1.2, b, l2, self.conv, false, false);
                continue;
            }
            let pa = &mut self.pets[ia];
            pa.mode = Mode::Chase;
            pa.timer = 5.0;
            let pb = &mut self.pets[ib];
            if matches!(pb.mode, Mode::Idle | Mode::Walk | Mode::Sit | Mode::Run) {
                pb.mode = Mode::Run;
                pb.timer = 5.0;
                if dx.abs() < pb.size * 3.0 {
                    pb.dir = if dx >= 0.0 { 1.0 } else { -1.0 };
                }
            }
            self.tags.push((a, b, until));
        }

        for i in 0..self.pets.len() {
            if self.pets[i].hurt {
                self.pets[i].hurt = false;
                let (hx, hf, hn, hs) = (self.pets[i].cx(), self.pets[i].feet(), self.pets[i].num, self.pets[i].size);
                let helper = (0..self.pets.len())
                    .filter(|&j| j != i && self.pets[j].free() && (self.pets[j].feet() - hf).abs() < 4.0 && (self.pets[j].cx() - hx).abs() < hs * 10.0)
                    .min_by(|&a, &b| (self.pets[a].cx() - hx).abs().total_cmp(&(self.pets[b].cx() - hx).abs()));
                if let Some(j) = helper {
                    let side = if self.pets[j].cx() < hx { -1.0 } else { 1.0 };
                    let h = &mut self.pets[j];
                    h.goal = Some(hx + side * hs * 0.8);
                    h.goal_until = now + 8.0;
                    h.then = Then::Comfort(hn);
                    h.mode = Mode::Walk;
                    h.timer = 10.0;
                }
            }
            if let Some(target) = self.pets[i].comfort.take() {
                if let Some(t) = self.index_of(target) {
                    let (l1, l2) = lines::COMFORT[self.rng.index(lines::COMFORT.len())];
                    self.face(i, t);
                    self.pets[i].mode = Mode::Talk;
                    self.pets[i].timer = 3.0;
                    self.conv += 1;
                    let (a, b) = (self.pets[i].num, target);
                    self.queue_line(now, a, l1, self.conv, false, false);
                    self.queue_line(now + 1.6, b, l2, self.conv, false, false);
                }
            }
        }

        if now >= self.next_solo {
            let free: Vec<usize> = (0..self.pets.len()).filter(|&i| matches!(self.pets[i].mode, Mode::Idle | Mode::Sit)).collect();
            if free.is_empty() {
                self.next_solo = now + 5.0;
            } else {
                let i = free[self.rng.index(free.len())];
                let pool = if self.pets[i].kind == "panda" && self.rng.next() < 0.6 { lines::PANDA_SOLO } else { lines::SOLO };
                let text = self.rng.pick(pool);
                out.say(&self.pets[i], text, 2600);
                self.next_solo = now + if quiet { self.rng.range(120.0, 220.0) } else { self.rng.range(35.0, 80.0) };
            }
        }

        if now < self.next_social || self.pets.len() < 2 {
            return;
        }
        let n = self.pets.len();
        let mut pair = None;
        'outer: for i in 0..n {
            for j in (i + 1)..n {
                let (a, b) = (&self.pets[i], &self.pets[j]);
                if a.cd_social > now || b.cd_social > now || !a.grounded() || !b.grounded() {
                    continue;
                }
                if (a.feet() - b.feet()).abs() > 4.0 || (a.cx() - b.cx()).abs() > a.size * 1.6 {
                    continue;
                }
                let sleeping = (a.mode == Mode::Sleep && b.free()) || (b.mode == Mode::Sleep && a.free());
                if sleeping || (a.free() && b.free()) {
                    pair = Some((i, j));
                    break 'outer;
                }
            }
        }
        let Some((i, j)) = pair else {
            self.next_social = now + 1.0;
            return;
        };
        self.next_social = now + if quiet { self.rng.range(60.0, 90.0) } else { self.rng.range(14.0, 26.0) };
        self.pets[i].cd_social = now + 40.0;
        self.pets[j].cd_social = now + 40.0;
        self.conv += 1;
        let conv = self.conv;
        let (ni, nj) = (self.pets[i].num, self.pets[j].num);

        if self.pets[i].mode == Mode::Sleep || self.pets[j].mode == Mode::Sleep {
            let (w, s) = if self.pets[i].mode == Mode::Sleep { (j, i) } else { (i, j) };
            let (l1, l2) = lines::WAKE_UP[self.rng.index(lines::WAKE_UP.len())];
            self.pets[w].mode = Mode::Talk;
            self.pets[w].timer = 3.2;
            let (wd, sd) = (self.pets[w].cx(), self.pets[s].cx());
            self.pets[w].dir = if sd >= wd { 1.0 } else { -1.0 };
            let (nw, ns) = (self.pets[w].num, self.pets[s].num);
            self.queue_line(now, nw, l1, conv, false, false);
            self.queue_line(now + 1.8, ns, l2, conv, false, true);
            return;
        }

        let approaching = self.pets[i].mode == Mode::Walk && self.pets[j].mode == Mode::Walk && self.pets[i].dir != self.pets[j].dir;
        let r = self.rng.next();
        if (approaching && r < 0.5) || r > 0.88 {
            let (l1, l2) = lines::HIGH_FIVE[self.rng.index(lines::HIGH_FIVE.len())];
            self.face(i, j);
            let sprite = self.sprite_css;
            for k in [i, j] {
                let u = self.pets[k].size / sprite;
                self.pets[k].launch(-JUMP * u * 0.5, 0.0, Mode::Happy, 1.0);
            }
            let mid = (self.pets[i].cx() + self.pets[j].cx()) / 2.0;
            out.fx.push(Fx { k: "spark", x: mid, y: self.pets[i].y - self.pets[i].size * 0.1 });
            self.queue_line(now, ni, l1, conv, false, false);
            self.queue_line(now + 0.9, nj, l2, conv, false, false);
        } else if r < 0.62 || quiet {
            let panda = self.pets[i].kind == "panda" || self.pets[j].kind == "panda";
            let pool = if self.rng.next() < if panda { 0.85 } else { 0.5 } { lines::MEME_CHATS } else { lines::CHATS };
            let script = pool[self.rng.index(pool.len())];
            self.face(i, j);
            let mut at = now;
            for (who, text) in script.iter() {
                let num = if *who == 0 { ni } else { nj };
                let secs = line_secs(text);
                self.queue.push(Queued { at, num, text, conv, talk: true, wake: false, ms: ((secs - 0.15) * 1000.0) as u64 });
                at += secs;
            }
            for k in [i, j] {
                self.pets[k].mode = Mode::Talk;
                self.pets[k].timer = at - now + 0.8;
            }
        } else {
            let (l1, l2) = lines::TAG_START[self.rng.index(lines::TAG_START.len())];
            self.face(i, j);
            self.pets[i].chase_pet = Some(nj);
            self.pets[i].mode = Mode::Prep;
            self.pets[i].then = Then::Nothing;
            self.pets[i].timer = 0.9;
            self.pets[j].mode = Mode::Run;
            self.pets[j].timer = 5.0;
            self.pets[j].dir = -self.pets[j].dir;
            self.tags.push((ni, nj, now + 7.0));
            self.queue_line(now, ni, l1, conv, false, false);
            self.queue_line(now + 0.8, nj, l2, conv, false, false);
        }
    }

    fn tick(&mut self, dt: f64, screens: &Screens, labels: &[String], cursor: (f64, f64), opts: Opts) -> TickOut {
        let mut out = TickOut::default();
        self.clock += dt;
        let areas = &screens.areas;
        if areas.is_empty() {
            return out;
        }
        if opts.break_minutes > 0 && self.last_break.elapsed() >= Duration::from_secs(opts.break_minutes as u64 * 60) {
            self.last_break = Instant::now();
            self.react("party");
            out.says.push(SayPayload {
                id: None,
                text: self.rng.pick(&["Nghỉ mắt 20 giây nhé 👀", "Đứng dậy vươn vai nào 🙆", "Uống miếng nước đi ☕", "Nghỉ chút rồi code tiếp 💪"]).into(),
                ms: 6000,
            });
        }
        let mut surfaces = floors(areas);
        if opts.explore {
            surfaces.extend(self.win_surfaces.iter().copied());
        }
        let targets: Vec<(u64, f64)> = self.pets.iter().map(|p| (p.num, p.cx())).collect();
        let mut fx_out = Out::default();
        {
            let ctx = Ctx {
                areas,
                surfaces: &surfaces,
                wins: &self.wins,
                targets: &targets,
                cursor,
                opts,
                sprite_css: self.sprite_css,
                clock: self.clock,
            };
            for p in self.pets.iter_mut() {
                step(p, dt, &ctx, &mut self.rng, &mut fx_out);
            }
        }
        if opts.chatter {
            self.social(opts.quiet, &mut fx_out);
        } else {
            self.queue.clear();
            self.tags.clear();
            for p in self.pets.iter_mut() {
                p.hurt = false;
                p.comfort = None;
            }
        }
        out.says.append(&mut fx_out.says);

        if self.last_frames.len() != labels.len() {
            self.last_frames = vec![String::new(); labels.len()];
            self.ignoring = vec![None; labels.len()];
            self.force_frame = true;
        }
        let heartbeat = (self.clock * 2.0).floor() != ((self.clock - dt) * 2.0).floor();
        let dragging = self.is_dragging();
        self.frame_tick = self.frame_tick.wrapping_add(1);
        let send_slot = dragging || opts.fps >= 60 || self.frame_tick % 2 == 0;
        for (i, (area, label)) in areas.iter().zip(labels.iter()).enumerate() {
            let mut views = Vec::new();
            let mut over = false;
            for p in &self.pets {
                let s = p.size;
                let visible = p.x + s > area.wx && p.x < area.wx + area.ww && p.y + s > area.wy - s && p.y < area.wy + area.wh;
                if !visible {
                    continue;
                }
                if p.mode == Mode::Drag || p.hit(cursor.0, cursor.1) {
                    over = true;
                }
                views.push(PetView {
                    id: p.id.clone(),
                    kind: p.kind.clone(),
                    x: ((p.x - area.wx) * area.css * 10.0).round() / 10.0,
                    y: ((p.y - area.wy) * area.css * 10.0).round() / 10.0,
                    s: self.sprite_css,
                    a: p.anim(),
                    f: if p.dir < 0.0 { -1 } else { 1 },
                });
            }
            let fx: Vec<FxView> = fx_out
                .fx
                .iter()
                .filter(|f| f.x >= area.wx && f.x <= area.wx + area.ww && f.y >= area.wy && f.y <= area.wy + area.wh)
                .map(|f| FxView { k: f.k, x: ((f.x - area.wx) * area.css).round(), y: ((f.y - area.wy) * area.css).round() })
                .collect();
            let ignore = !over;
            if self.ignoring[i] != Some(ignore) {
                self.ignoring[i] = Some(ignore);
                out.ignore.push((i, ignore));
            }
            let key = serde_json::to_string(&views).unwrap_or_default();
            if self.force_frame || heartbeat || !fx.is_empty() || (send_slot && key != self.last_frames[i]) {
                self.last_frames[i] = key;
                out.frames.push(FramePayload { o: label.clone(), pets: views, fx });
            }
        }
        self.force_frame = false;
        out
    }
}

pub fn read_screens(app: &AppHandle) -> Screens {
    let monitors = app.available_monitors().unwrap_or_default();
    let primary_scale = app.primary_monitor().ok().flatten().map(|m| m.scale_factor()).unwrap_or(1.0);
    let areas = monitors
        .iter()
        .map(|m| {
            let scale = m.scale_factor();
            let div = if cfg!(target_os = "macos") { scale } else { 1.0 };
            let css = if cfg!(target_os = "macos") { 1.0 } else { 1.0 / scale };
            let pos = m.position();
            let size = m.size();
            let wa = m.work_area();
            Area {
                x: pos.x as f64 / div,
                y: pos.y as f64 / div,
                w: size.width as f64 / div,
                h: size.height as f64 / div,
                wx: wa.position.x as f64 / div,
                wy: wa.position.y as f64 / div,
                ww: wa.size.width as f64 / div,
                wh: wa.size.height as f64 / div,
                css,
            }
        })
        .collect();
    Screens {
        areas,
        cursor_div: if cfg!(target_os = "macos") { primary_scale } else { 1.0 },
    }
}

pub fn cursor(app: &AppHandle, screens: &Screens) -> Option<(f64, f64)> {
    let div = if screens.cursor_div > 0.0 { screens.cursor_div } else { 1.0 };
    app.cursor_position().ok().map(|p| (p.x / div, p.y / div))
}

fn place(win: &WebviewWindow, a: &Area) {
    if cfg!(target_os = "macos") {
        let _ = win.set_size(tauri::LogicalSize::new(a.ww, a.wh));
        let _ = win.set_position(tauri::LogicalPosition::new(a.wx, a.wy));
    } else {
        let _ = win.set_size(tauri::PhysicalSize::new(a.ww.round() as u32, a.wh.round() as u32));
        let _ = win.set_position(tauri::PhysicalPosition::new(a.wx.round() as i32, a.wy.round() as i32));
    }
}

fn overlay_windows(app: &AppHandle) -> Vec<WebviewWindow> {
    app.webview_windows()
        .into_iter()
        .filter(|(label, _)| label.starts_with(OVERLAY_PREFIX))
        .map(|(_, w)| w)
        .collect()
}

pub fn close_overlays(app: &AppHandle) {
    for w in overlay_windows(app) {
        let _ = w.destroy();
    }
}

fn build_overlays(app: &AppHandle, screens: &Screens, generation: u64) -> Vec<String> {
    close_overlays(app);
    let mut labels = Vec::new();
    for (i, a) in screens.areas.iter().enumerate() {
        let label = format!("{OVERLAY_PREFIX}{generation}-{i}");
        let built = WebviewWindowBuilder::new(app, &label, WebviewUrl::App("overlay.html".into()))
            .title("Claude Pet")
            .transparent(true)
            .decorations(false)
            .always_on_top(true)
            .skip_taskbar(true)
            .resizable(false)
            .shadow(false)
            .focused(false)
            .visible_on_all_workspaces(true)
            .inner_size(a.ww * a.css, a.wh * a.css)
            .position(a.wx * a.css, a.wy * a.css)
            .build();
        match built {
            Ok(win) => {
                place(&win, a);
                let _ = win.set_ignore_cursor_events(true);
            }
            Err(e) => eprintln!("claude-pet: không tạo được lớp phủ {label}: {e}"),
        }
        labels.push(label);
    }
    labels
}

pub fn start_loop(app: AppHandle) {
    std::thread::spawn(move || {
        let mut last = Instant::now();
        let mut n: u64 = 0;
        let mut screens = Screens::default();
        let mut labels: Vec<String> = Vec::new();
        let mut generation: u64 = 0;
        let mut was_hidden = true;
        let mut cursor_pos = (-1e9, -1e9);
        let mut had_windows = false;
        loop {
            std::thread::sleep(Duration::from_millis(16));
            let now = Instant::now();
            let dt = (now - last).as_secs_f64().min(0.05);
            last = now;
            let state = app.state::<AppState>();
            let (opts, hidden) = {
                let s = state.settings.lock().unwrap();
                (
                    Opts { speed: s.speed, quiet: s.quiet, break_minutes: s.break_minutes, fps: s.fps, explore: s.explore, chatter: s.chatter },
                    s.hidden,
                )
            };
            if hidden {
                if !was_hidden {
                    close_overlays(&app);
                    labels.clear();
                    was_hidden = true;
                }
                continue;
            }
            if n.is_multiple_of(90) || screens.areas.is_empty() {
                let fresh = read_screens(&app);
                if fresh.areas != screens.areas || was_hidden || labels.len() != fresh.areas.len() {
                    generation += 1;
                    labels = build_overlays(&app, &fresh, generation);
                    state.world.lock().unwrap().request_frame();
                }
                screens = fresh;
                was_hidden = false;
            }
            n = n.wrapping_add(1);
            let (dragging, fast, any) = {
                let w = state.world.lock().unwrap();
                (w.is_dragging(), w.needs_fast_scan(), w.has_pets())
            };
            if opts.explore && any {
                if n.is_multiple_of(if fast { 3 } else { 12 }) {
                    let list = desk::scan();
                    state.world.lock().unwrap().set_windows(list, &screens.areas);
                    had_windows = true;
                }
            } else if had_windows {
                state.world.lock().unwrap().clear_windows();
                had_windows = false;
            }
            if dragging || n.is_multiple_of(2) {
                cursor_pos = cursor(&app, &screens).unwrap_or((-1e9, -1e9));
            }
            let out = state.world.lock().unwrap().tick(dt, &screens, &labels, cursor_pos, opts);
            for (i, ignore) in out.ignore {
                if let Some(w) = labels.get(i).and_then(|l| app.get_webview_window(l)) {
                    let _ = w.set_ignore_cursor_events(ignore);
                }
            }
            for f in out.frames {
                let target = f.o.clone();
                let _ = app.emit_to(target.as_str(), "pet://frame", f);
            }
            for s in out.says {
                let _ = app.emit("pet://say", s);
            }
        }
    });
}

pub fn respawn(app: &AppHandle) {
    let state = app.state::<AppState>();
    let settings = state.settings.lock().unwrap().clone();
    let screens = read_screens(app);
    let mut w = state.world.lock().unwrap();
    w.sprite_css = SPRITE_RES * settings.scale;
    w.pets.clear();
    w.queue.clear();
    w.tags.clear();
    w.force_frame = true;
    let Some(home) = screens.areas.first().cloned() else {
        return;
    };
    let size = w.sprite_css / home.css;
    for kind in settings.pets.iter() {
        let num = w.next_id;
        w.next_id += 1;
        let x = home.wx + w.rng.next() * (home.ww - size).max(1.0);
        let y = home.wy + home.wh - size - w.rng.range(160.0, 320.0) / home.css;
        let dir = if w.rng.next() < 0.5 { -1.0 } else { 1.0 };
        let cd = w.clock + w.rng.range(4.0, 12.0);
        w.pets.push(Pet {
            id: format!("pet-{num}"),
            num,
            kind: kind.clone(),
            x,
            y,
            vx: 0.0,
            vy: 0.0,
            mode: Mode::Air,
            timer: 0.0,
            dir,
            after_land: (Mode::Happy, 1.2),
            drag_off: (0.0, 0.0),
            trail: Vec::new(),
            size,
            on: None,
            on_last: (0.0, 0.0),
            aimed: false,
            goal: None,
            goal_until: 0.0,
            then: Then::Nothing,
            climb: None,
            chase_pet: None,
            edge_ok: 0.0,
            cd_social: cd,
            cd_shake: 0.0,
            hurt: false,
            comfort: None,
        });
    }
}

pub fn cursor_now(app: &AppHandle) -> Option<(f64, f64)> {
    cursor(app, &read_screens(app))
}

pub fn external_event(app: &AppHandle, name: &str, text: Option<String>) {
    let state = app.state::<AppState>();
    let (react_claude, quiet) = {
        let s = state.settings.lock().unwrap();
        (s.claude_react, s.quiet)
    };
    let mut world = state.world.lock().unwrap();
    let (kind, line, claude): (&str, Option<String>, bool) = match name {
        "Stop" => ("party", Some(world.rng.pick(&["Claude làm xong rồi! 🎉", "Xong việc rồi nè ✨", "Hoàn thành! Kiểm tra đi 👀"]).into()), true),
        "Notification" => ("jump", Some(world.rng.pick(&["Claude đang chờ bạn đó 👀", "Ê, Claude cần bạn trả lời!", "Có việc cần bạn duyệt nè 🔔"]).into()), true),
        "UserPromptSubmit" => ("think", if quiet { None } else { Some(world.rng.pick(&["Để Claude nghĩ chút… 🤔", "Đang làm nè ⌛", "Claude bắt tay vào việc!"]).into()) }, true),
        "SessionStart" => ("wake", Some(world.rng.pick(&["Chào bạn! Code thôi 💪", "Phiên mới, năng lượng mới ⚡"]).into()), true),
        "party" | "happy" | "jump" | "sad" | "think" | "wake" => (name, text, false),
        "say" => ("wake", text, false),
        _ => return,
    };
    if claude && !react_claude {
        return;
    }
    world.react(kind);
    drop(world);
    if let Some(text) = line {
        let _ = app.emit("pet://say", SayPayload { id: None, text, ms: 3500 });
    }
}
