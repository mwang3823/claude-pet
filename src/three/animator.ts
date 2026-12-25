import type * as THREE from "three";
import type { Anim } from "../pet/types";

export interface Params {
  swing: number;
  swingFreq: number;
  bob: number;
  sit: number;
  lie: number;
  tuck: number;
  spread: number;
  hang: number;
  bounce: number;
  happy: number;
  sad: number;
  wag: number;
  wagFreq: number;
  wide: number;
  turn: number;
  ground: number;
  climb: number;
  squash: number;
}

export type Emote = "smug" | "cry" | "love" | "angry" | "shock" | "meh" | "ok" | "tired" | "bye";

export const EMOTES: Emote[] = ["smug", "cry", "love", "angry", "shock", "meh", "ok", "tired", "bye"];

export interface Phases {
  t: number;
  walk: number;
  wag: number;
  bounce: number;
  open: number;
  emote: Emote | null;
}

export interface Rig {
  root: THREE.Group;
  emotes?: boolean;
  apply(p: Params, ph: Phases): void;
}

const BASE: Params = {
  swing: 0,
  swingFreq: 6,
  bob: 0,
  sit: 0,
  lie: 0,
  tuck: 0,
  spread: 0,
  hang: 0,
  bounce: 0,
  happy: 0,
  sad: 0,
  wag: 0.25,
  wagFreq: 3,
  wide: 0,
  turn: 0.55,
  ground: 1,
  climb: 0,
  squash: 0,
};

const TARGETS: Record<Anim, Partial<Params>> = {
  idle: {},
  walk: { swing: 0.55, swingFreq: 9, bob: 0.035, wag: 0.35, wagFreq: 5, turn: 0.95 },
  run: { swing: 0.95, swingFreq: 15, bob: 0.07, wag: 0.5, wagFreq: 9, turn: 1.05 },
  sit: { sit: 1, wag: 0.2, wagFreq: 2, turn: 0.4 },
  sleep: { lie: 1, wag: 0.05, wagFreq: 1, turn: 0.3 },
  jump: { tuck: 1, wag: 0.1, turn: 0.9, ground: 0 },
  fall: { spread: 1, wide: 1, wag: 0.6, wagFreq: 12, turn: 0.7, ground: 0 },
  drag: { hang: 1, wide: 1, swing: 0.35, swingFreq: 4, wag: 0.3, wagFreq: 3, turn: 0.35, ground: 0 },
  happy: { bounce: 1, happy: 1, wag: 0.8, wagFreq: 16, turn: 0.15 },
  sad: { sit: 1, sad: 1, wag: 0, turn: 0.3 },
  crouch: { tuck: 0.55, sit: 0.3, wide: 0.7, squash: 1, wag: 0.9, wagFreq: 14, turn: 0.95 },
  climb: { climb: 1, swing: 0.85, swingFreq: 12, bob: 0.03, wag: 0.4, wagFreq: 7, turn: 1.1, ground: 0 },
  hang: { climb: 1, swing: 0.2, swingFreq: 3, wide: 0.8, wag: 0.6, wagFreq: 4, turn: 1.1, ground: 0 },
  talk: { bounce: 0.18, happy: 0.45, wag: 0.5, wagFreq: 6, turn: 0.75 },
};

const EMOTE_FACE: Record<Emote, Partial<Params>> = {
  smug: { happy: 0.6 },
  cry: { sad: 1 },
  love: { happy: 1 },
  angry: { sad: 0.4, wide: 0.4 },
  shock: { wide: 1 },
  meh: {},
  ok: { happy: 0.6 },
  tired: { sad: 0.4 },
  bye: { happy: 0.7 },
};

export class Animator {
  readonly p: Params = { ...BASE };
  readonly ph: Phases = { t: 0, walk: 0, wag: 0, bounce: 0, open: 1, emote: null };
  anim: Anim = "idle";
  facing = 1;
  yaw = 0.5;
  private nextBlink = 2 + Math.random() * 3;
  private blinkT = -1;
  private emoteT = 0;

  constructor(readonly rig: Rig, readonly reduceMotion = false) {}

  setEmote(e: Emote | null, secs = 3) {
    this.ph.emote = e;
    this.emoteT = e ? secs : 0;
  }

  update(dt: number) {
    const ph = this.ph;
    if (ph.emote) {
      this.emoteT -= dt;
      if (this.emoteT <= 0 || this.anim === "sleep" || this.anim === "drag" || this.anim === "fall") ph.emote = null;
    }
    const faceOverride = ph.emote && !this.rig.emotes ? EMOTE_FACE[ph.emote] : {};
    const target = { ...BASE, ...TARGETS[this.anim], ...faceOverride };
    const k = 1 - Math.exp(-dt * 9);
    const p = this.p as unknown as Record<string, number>;
    const tg = target as unknown as Record<string, number>;
    for (const key of Object.keys(tg)) p[key] += (tg[key] - p[key]) * k;

    const m = this.reduceMotion ? 0.25 : 1;
    ph.t += dt;
    ph.walk += this.p.swingFreq * dt * m;
    ph.wag += this.p.wagFreq * dt * m;
    ph.bounce += 11 * dt * m;

    let open = 1 - this.p.lie;
    if (this.p.sad > 0.5) open = Math.min(open, 0.55);
    if (ph.emote === "meh" || ph.emote === "tired") open = Math.min(open, 0.5);
    this.nextBlink -= dt;
    if (this.nextBlink <= 0 && this.blinkT < 0) {
      this.blinkT = 0;
      this.nextBlink = 2.5 + Math.random() * 3.5;
    }
    if (this.blinkT >= 0) {
      this.blinkT += dt;
      const b = this.blinkT / 0.16;
      open *= b < 1 ? Math.abs(1 - 2 * b) : 1;
      if (b >= 1) this.blinkT = -1;
    }
    ph.open = open;

    const wantYaw = this.facing * this.p.turn;
    this.yaw += (wantYaw - this.yaw) * (1 - Math.exp(-dt * 7));
    this.rig.root.rotation.y = this.yaw;
    this.rig.apply(this.p, ph);
  }
}

export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function parseEmote(text: string): { emote: Emote | null; text: string } {
  const m = /^\s*\[(\w+)\]\s*/.exec(text);
  if (!m) return { emote: null, text };
  const e = m[1] as Emote;
  return { emote: EMOTES.includes(e) ? e : null, text: text.slice(m[0].length) };
}
