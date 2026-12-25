import { call, DEFAULT_SETTINGS, inTauri, on, type Settings } from "../bridge";
import type { Anim, PetDef } from "../pet/types";
import { GROUPS, PETS, findPet } from "../pets";
import { Animator } from "../three/animator";
import { Stage } from "../three/stage";

const MAX_PETS = 12;
const RES = 32;
const CARD = 104;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const grid = $<HTMLDivElement>("grid");
const groupsNav = $<HTMLElement>("groups");
const countPill = $<HTMLSpanElement>("count");
const scaleIn = $<HTMLInputElement>("scale");
const speedIn = $<HTMLInputElement>("speed");
const quietIn = $<HTMLInputElement>("quiet");
const fpsIn = $<HTMLSelectElement>("fps");
const exploreIn = $<HTMLInputElement>("explore");
const chatterIn = $<HTMLInputElement>("chatter");
const breakIn = $<HTMLSelectElement>("break");
const claudeIn = $<HTMLInputElement>("claude");
const applyBtn = $<HTMLButtonElement>("apply");
const hideBtn = $<HTMLButtonElement>("hide");
const toastEl = $<HTMLSpanElement>("toast");
const hookState = $<HTMLSpanElement>("hookState");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const stage = new Stage();
const dpr = Math.min(2, window.devicePixelRatio || 1);
stage.setSize(CARD, dpr);

let saved: Settings = { ...DEFAULT_SETTINGS };
let cur: Settings = { ...DEFAULT_SETTINGS };
let filter: string = "all";
let hovered: string | null = null;

interface Card {
  def: PetDef;
  el: HTMLDivElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  count: HTMLElement;
  animator: Animator;
}

const cards: Card[] = [];

function counts(): Map<string, number> {
  const m = new Map<string, number>();
  for (const id of cur.pets) m.set(id, (m.get(id) ?? 0) + 1);
  return m;
}

function setCount(id: string, n: number) {
  const m = counts();
  const total = cur.pets.length - (m.get(id) ?? 0);
  const next = Math.max(0, Math.min(n, MAX_PETS - total, 5));
  if (next > 0) m.set(id, next);
  else m.delete(id);
  cur.pets = PETS.flatMap((p) => Array<string>(m.get(p.id) ?? 0).fill(p.id));
  if (next < n) toast(`Tối đa ${MAX_PETS} pet cùng lúc`);
  refresh();
}

let toastTimer = 0;
function toast(text: string) {
  toastEl.textContent = text;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toastEl.textContent = ""), 3200);
}

function buildGroups() {
  for (const g of GROUPS) {
    const b = document.createElement("button");
    b.className = "chip";
    b.textContent = g.label;
    b.dataset.group = g.id;
    b.addEventListener("click", () => {
      filter = g.id;
      refresh();
    });
    groupsNav.append(b);
  }
}

function buildCards() {
  for (const def of PETS) {
    const el = document.createElement("div");
    el.className = "card";
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.innerHTML = `
      <span class="badge"><button class="step" data-d="-1" aria-label="Bớt">−</button><b>1</b><button class="step" data-d="1" aria-label="Thêm">+</button></span>
      <canvas></canvas>
      <div class="name"></div>
      <div class="desc"></div>`;
    el.querySelector(".name")!.textContent = def.name;
    el.querySelector(".desc")!.textContent = def.desc;
    el.setAttribute("aria-label", def.name);
    const canvas = el.querySelector("canvas")!;
    canvas.width = Math.round(CARD * dpr);
    canvas.height = Math.round(CARD * dpr);
    const card: Card = {
      def,
      el,
      canvas,
      ctx: canvas.getContext("2d")!,
      count: el.querySelector("b")!,
      animator: new Animator(def.build(), reduceMotion),
    };
    card.animator.anim = "sit";
    const toggle = () => setCount(def.id, (counts().get(def.id) ?? 0) > 0 ? 0 : 1);
    el.addEventListener("click", toggle);
    el.addEventListener("keydown", (e) => {
      if (e.target !== el) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle();
      }
    });
    el.addEventListener("mouseenter", () => (hovered = def.id));
    el.addEventListener("mouseleave", () => (hovered = null));
    el.querySelectorAll<HTMLButtonElement>(".step").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        setCount(def.id, (counts().get(def.id) ?? 0) + Number(b.dataset.d));
      }),
    );
    grid.append(el);
    cards.push(card);
  }
}

function dirty() {
  return JSON.stringify(cur) !== JSON.stringify(saved);
}

function refresh() {
  const m = counts();
  countPill.textContent = `${cur.pets.length} / ${MAX_PETS} pet`;
  groupsNav.querySelectorAll<HTMLButtonElement>(".chip").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.group === filter)));
  for (const c of cards) {
    const n = m.get(c.def.id) ?? 0;
    c.el.hidden = filter !== "all" && c.def.group !== filter;
    c.el.setAttribute("aria-pressed", String(n > 0));
    c.count.textContent = String(n);
  }
  scaleIn.value = String(cur.scale);
  speedIn.value = String(cur.speed);
  quietIn.checked = cur.quiet;
  fpsIn.value = String(cur.fps);
  exploreIn.checked = cur.explore;
  chatterIn.checked = cur.chatter;
  claudeIn.checked = cur.claudeReact;
  breakIn.value = String(cur.breakMinutes);
  $("scaleOut").textContent = `${RES * cur.scale}px`;
  $("speedOut").textContent = `×${cur.speed.toFixed(1)}`;
  hideBtn.textContent = saved.hidden ? "Hiện pet" : "Ẩn tất cả pet";
  applyBtn.disabled = !dirty();
}

let last = performance.now();
let acc = 0;
function animate(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  acc += dt;
  if (acc >= 1 / 30 - 0.001) {
    const m = counts();
    for (const c of cards) {
      if (c.el.hidden) continue;
      const want: Anim = hovered === c.def.id ? "walk" : (m.get(c.def.id) ?? 0) > 0 ? "happy" : "idle";
      c.animator.anim = want;
      c.animator.update(acc);
      if (!isVisible(c.el)) continue;
      stage.render(c.animator);
      c.ctx.clearRect(0, 0, c.canvas.width, c.canvas.height);
      c.ctx.drawImage(stage.renderer.domElement, 0, 0, c.canvas.width, c.canvas.height);
    }
    logoAnimator.update(acc);
    stage.render(logoAnimator);
    logoCtx.clearRect(0, 0, logo.width, logo.height);
    logoCtx.drawImage(stage.renderer.domElement, 0, 0, logo.width, logo.height);
    acc = 0;
  }
  requestAnimationFrame(animate);
}

function isVisible(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const g = grid.getBoundingClientRect();
  return r.bottom > g.top && r.top < g.bottom;
}

const logo = $<HTMLCanvasElement>("logo");
logo.width = Math.round(56 * dpr);
logo.height = Math.round(56 * dpr);
const logoCtx = logo.getContext("2d")!;
const logoAnimator = new Animator(findPet("cat-orange").build(), reduceMotion);
logoAnimator.anim = "walk";

async function save(next: Settings, message: string) {
  try {
    await call("save_settings", { settings: next });
    saved = structuredClone(next);
    toast(message);
  } catch (e) {
    toast(`Lỗi: ${e}`);
  }
  refresh();
}

async function hookStatus() {
  if (!inTauri) {
    hookState.textContent = "Chỉ khả dụng trong app";
    return;
  }
  const on = await call<boolean>("hooks_status").catch(() => false);
  hookState.classList.toggle("on", !!on);
  hookState.textContent = on ? "Đã kết nối Claude Code" : "Chưa cài hook";
}

function bindControls() {
  scaleIn.addEventListener("input", () => {
    cur.scale = Number(scaleIn.value);
    refresh();
  });
  speedIn.addEventListener("input", () => {
    cur.speed = Number(speedIn.value);
    refresh();
  });
  quietIn.addEventListener("change", () => {
    cur.quiet = quietIn.checked;
    refresh();
  });
  fpsIn.addEventListener("change", () => {
    cur.fps = Number(fpsIn.value);
    refresh();
  });
  exploreIn.addEventListener("change", () => {
    cur.explore = exploreIn.checked;
    refresh();
  });
  chatterIn.addEventListener("change", () => {
    cur.chatter = chatterIn.checked;
    refresh();
  });
  claudeIn.addEventListener("change", () => {
    cur.claudeReact = claudeIn.checked;
    refresh();
  });
  breakIn.addEventListener("change", () => {
    cur.breakMinutes = Number(breakIn.value);
    refresh();
  });
  applyBtn.addEventListener("click", () => {
    if (cur.pets.length === 0) {
      toast("Chọn ít nhất 1 pet nhé");
      return;
    }
    void save(structuredClone(cur), "Đã áp dụng ✓");
  });
  hideBtn.addEventListener("click", () => {
    const hidden = !saved.hidden;
    cur.hidden = hidden;
    void save({ ...structuredClone(saved), hidden }, hidden ? "Đã ẩn pet" : "Pet đã quay lại");
  });
  $("hookInstall").addEventListener("click", async () => {
    try {
      const path = await call<string>("install_hooks");
      toast(path ? `Đã cài hook vào ${path}` : "Chỉ khả dụng trong app");
    } catch (e) {
      toast(`Lỗi: ${e}`);
    }
    void hookStatus();
  });
  $("hookRemove").addEventListener("click", async () => {
    try {
      await call("uninstall_hooks");
      toast("Đã gỡ hook");
    } catch (e) {
      toast(`Lỗi: ${e}`);
    }
    void hookStatus();
  });
  $("hookTest").addEventListener("click", () => void call("test_event", { name: "Stop" }));
  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
      e.preventDefault();
      applyBtn.click();
    }
  });
}

async function init() {
  buildGroups();
  buildCards();
  bindControls();
  const s = await call<Settings>("get_settings").catch(() => undefined);
  if (s) {
    saved = structuredClone(s);
    cur = structuredClone(s);
  }
  refresh();
  void hookStatus();
  requestAnimationFrame(animate);
  void on<Settings>("settings://changed", (s) => {
    saved = structuredClone(s);
    cur.hidden = s.hidden;
    refresh();
  });
}

void init();
