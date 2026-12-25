import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { call, inTauri, on, type Settings } from "../bridge";
import { ANIMS, type Anim, type PetDef } from "../pet/types";
import { PETS, findPet } from "../pets";
import { Animator, parseEmote } from "../three/animator";
import { Stage } from "../three/stage";

interface PetView {
  id: string;
  kind: string;
  x: number;
  y: number;
  s: number;
  a: Anim;
  f: number;
}

interface Fx {
  k: "dust" | "spark" | "sweat";
  x: number;
  y: number;
}

interface Frame {
  o: string;
  pets: PetView[];
  fx?: Fx[];
}

const CALM = new Set<Anim>(["idle", "sit", "sleep", "talk"]);
let fps = 60;

interface Say {
  id: string | null;
  text: string;
  ms: number;
}

interface Entity {
  view: PetView;
  dx: number;
  dy: number;
  def: PetDef;
  animator: Animator;
  bubble: HTMLDivElement;
  zzz: HTMLDivElement;
  bubbleTimer: number;
}

const label = inTauri ? getCurrentWebviewWindow().label : "preview";
const canvas = document.getElementById("stage") as HTMLCanvasElement;
const layer = document.getElementById("layer") as HTMLDivElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const stage = new Stage(canvas, (window.devicePixelRatio || 1) < 1.5);
const entities = new Map<string, Entity>();
let order: string[] = [];
let viewH = window.innerHeight;
let canvasH = 0;
let shrinkAt = 0;
let dirty = true;
const STEP = 96;

function resize() {
  viewH = window.innerHeight;
  canvasH = -1;
  fitCanvas(true);
}

function fitCanvas(force = false) {
  let top = viewH;
  for (const id of order) {
    const v = entities.get(id)?.view;
    if (v) top = Math.min(top, v.y - v.s * 0.3);
  }
  const want = order.length ? Math.min(viewH, Math.ceil((viewH - Math.max(0, top)) / STEP) * STEP) : 0;
  const now = performance.now();
  if (!force && want < canvasH) {
    if (!shrinkAt) shrinkAt = now + 1200;
    if (now < shrinkAt) return;
  }
  shrinkAt = 0;
  if (!force && want === canvasH) return;
  canvasH = want;
  canvas.style.height = `${Math.max(1, canvasH)}px`;
  canvas.hidden = canvasH === 0;
  if (canvasH > 0) stage.setViewSize(window.innerWidth, canvasH, Math.min(2, window.devicePixelRatio || 1));
  dirty = true;
}

function watchDpr() {
  const mq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
  mq.addEventListener(
    "change",
    () => {
      resize();
      watchDpr();
    },
    { once: true },
  );
}

function create(v: PetView): Entity {
  const def = findPet(v.kind);
  const animator = new Animator(def.build(), reduceMotion);
  animator.anim = v.a;
  animator.facing = v.f;
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.hidden = true;
  const zzz = document.createElement("div");
  zzz.className = "zzz";
  zzz.hidden = true;
  zzz.innerHTML = "<span>z</span><span>z</span><span>Z</span>";
  layer.append(bubble, zzz);
  return { view: v, dx: v.x, dy: v.y, def, animator, bubble, zzz, bubbleTimer: 0 };
}

function applyFrame(pets: PetView[]) {
  const seen = new Set<string>();
  for (const v of pets) {
    seen.add(v.id);
    let e = entities.get(v.id);
    if (!e || e.view.kind !== v.kind) {
      if (e) destroy(e);
      e = create(v);
      entities.set(v.id, e);
    }
    e.view = v;
    e.animator.anim = v.a;
    e.animator.facing = v.f;
    e.zzz.hidden = v.a !== "sleep";
  }
  for (const [id, e] of entities) {
    if (!seen.has(id)) {
      destroy(e);
      entities.delete(id);
    }
  }
  const rank = (a: Anim) => (a === "drag" ? 2 : a === "jump" || a === "fall" ? 1 : 0);
  order = [...pets].sort((a, b) => rank(a.a) - rank(b.a) || a.y - b.y).map((p) => p.id);
  fitCanvas();
  dirty = true;
}

function destroy(e: Entity) {
  window.clearTimeout(e.bubbleTimer);
  e.bubble.remove();
  e.zzz.remove();
}

function say(e: Entity, raw: string, ms: number) {
  const { emote, text } = parseEmote(raw);
  if (emote) e.animator.setEmote(emote, ms / 1000 + 0.4);
  window.clearTimeout(e.bubbleTimer);
  e.bubble.textContent = text;
  e.bubble.classList.remove("out");
  e.bubble.hidden = false;
  void e.bubble.offsetWidth;
  e.bubbleTimer = window.setTimeout(() => {
    e.bubble.classList.add("out");
    e.bubbleTimer = window.setTimeout(() => (e.bubble.hidden = true), 230);
  }, ms);
}

function follow(e: Entity, dt: number) {
  const { x, y, a } = e.view;
  if (a === "drag" || Math.abs(x - e.dx) > 300 || Math.abs(y - e.dy) > 300) {
    e.dx = x;
    e.dy = y;
    return;
  }
  const k = 1 - Math.exp(-dt * 24);
  e.dx += (x - e.dx) * k;
  e.dy += (y - e.dy) * k;
}

function placeDom(e: Entity) {
  const { s } = e.view;
  const x = e.dx;
  const y = e.dy;
  if (!e.bubble.hidden) {
    e.bubble.style.left = `${x + s / 2}px`;
    e.bubble.style.bottom = `${viewH - y - s * 0.1}px`;
  }
  if (!e.zzz.hidden) {
    e.zzz.style.left = `${x + s * 0.66}px`;
    e.zzz.style.top = `${y + s * 0.08}px`;
    e.zzz.style.fontSize = `${Math.max(11, s / 8)}px`;
  }
}

let last = performance.now();
let acc = 0;
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  acc += dt;
  const active = press !== null || order.some((id) => {
    const a = entities.get(id)?.view.a;
    return a !== undefined && !CALM.has(a);
  });
  if (acc >= 1 / (active ? fps : Math.min(fps, 30)) - 0.002) {
    if (order.length === 0) {
      if (dirty) {
        stage.clearAll();
        dirty = false;
      }
    } else {
      fitCanvas();
      stage.clearAll();
      for (const id of order) {
        const e = entities.get(id);
        if (!e) continue;
        e.animator.update(acc);
        follow(e, acc);
        stage.renderAt(e.animator, e.dx, e.dy - (viewH - canvasH), e.view.s, canvasH);
        placeDom(e);
      }
      dirty = false;
    }
    acc = 0;
  }
  requestAnimationFrame(frame);
}

function hitTest(cx: number, cy: number): Entity | null {
  for (let i = order.length - 1; i >= 0; i--) {
    const e = entities.get(order[i]);
    if (!e) continue;
    const { s } = e.view;
    const x = e.dx;
    const y = e.dy;
    if (cx >= x + s * 0.16 && cx <= x + s * 0.84 && cy >= y + s * 0.1 && cy <= y + s) return e;
  }
  return null;
}

let press: { id: string; x: number; y: number; t: number } | null = null;

canvas.addEventListener("pointerdown", (ev) => {
  if (ev.button !== 0) return;
  const e = hitTest(ev.clientX, ev.clientY);
  if (!e) return;
  canvas.setPointerCapture(ev.pointerId);
  press = { id: e.view.id, x: ev.screenX, y: ev.screenY, t: performance.now() };
  document.body.className = "grabbing";
  void call("pet_drag_start", { id: e.view.id });
});

function release(ev: PointerEvent) {
  if (!press) return;
  const { id } = press;
  const moved = Math.hypot(ev.screenX - press.x, ev.screenY - press.y);
  const quick = performance.now() - press.t < 350;
  press = null;
  document.body.className = "";
  void call("pet_drag_end", { id });
  if (moved < 6 && quick) {
    void call("pet_poke", { id });
    const e = entities.get(id);
    if (e) say(e, e.def.lines[Math.floor(Math.random() * e.def.lines.length)], 2600);
  }
}

canvas.addEventListener("pointerup", release);
canvas.addEventListener("pointercancel", release);
canvas.addEventListener("pointermove", (ev) => {
  if (!press) document.body.className = hitTest(ev.clientX, ev.clientY) ? "grab" : "";
});
window.addEventListener("contextmenu", (ev) => {
  ev.preventDefault();
  if (hitTest(ev.clientX, ev.clientY)) void call("open_settings");
});

window.addEventListener("resize", resize);
resize();
watchDpr();
requestAnimationFrame(frame);

function spawnFx(f: Fx) {
  const el = document.createElement("div");
  el.className = `fx fx-${f.k}`;
  el.style.left = `${f.x}px`;
  el.style.top = `${f.y}px`;
  if (f.k === "dust") el.innerHTML = "<i></i><i></i><i></i><i></i>";
  else el.textContent = f.k === "spark" ? "✨" : "💧";
  layer.append(el);
  window.setTimeout(() => el.remove(), 900);
}

void on<Frame>("pet://frame", (f) => {
  if (f.o !== label) return;
  applyFrame(f.pets);
  if (!reduceMotion) f.fx?.forEach(spawnFx);
});
void call<Settings>("get_settings").then((s) => {
  if (s) fps = s.fps;
});
void on<Settings>("settings://changed", (s) => {
  fps = s.fps;
});
void on<Say>("pet://say", (m) => {
  for (const e of entities.values()) if (!m.id || m.id === e.view.id) say(e, m.text, m.ms);
});
void call("overlay_ready");

if (!inTauri) {
  const q = new URLSearchParams(location.search);
  const kinds = q.get("kinds")?.split(",") ?? PETS.slice(0, 6).map((p) => p.id);
  let t = 0;
  window.setInterval(() => {
    t += 0.05;
    const s = Number(q.get("size") ?? 96);
    applyFrame(
      kinds.map((kind, i) => ({
        id: `p${i}`,
        kind,
        x: new URLSearchParams(location.search).has("a") ? 20 + i * (s + 40) : ((i * 170 + t * 40) % (window.innerWidth - s)) | 0,
        y: window.innerHeight - s,
        s,
        a: (new URLSearchParams(location.search).get("a") as Anim | null) ?? ANIMS[(Math.floor(t / 3) + i) % ANIMS.length],
        f: i % 2 ? -1 : 1,
      })),
    );
  }, 50);
  window.setTimeout(() => {
    const first = entities.values().next().value;
    if (!first) return;
    const emotes = q.get("emote")?.split(",");
    if (emotes) [...entities.values()].forEach((e, i) => say(e, `[${emotes[i % emotes.length]}]${emotes[i % emotes.length]}`, 600000));
    else say(first, "Xin chào từ lớp phủ!", 4000);
  }, 800);
}
