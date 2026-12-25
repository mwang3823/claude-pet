import * as THREE from "three";
import type { Emote, Params, Phases, Rig } from "../animator";
import { at, flatMat, geo, part, scaled, toonMat } from "../toon";

export interface PandaOpts {
  fur: string;
  dark: string;
  outline?: string;
}

type Eyes = "dot" | "half" | "arc" | "squeeze" | "big" | "closed";
type Mouth = "smile" | "smirk" | "grin" | "ooh" | "flat" | "frown" | "wail";
type Look = Emote | "idle" | "happy" | "sad" | "sleep";

interface Expr {
  eyes: Eyes;
  mouth: Mouth;
  brow: [number, number];
  lift: [number, number];
  blush?: number;
  tears?: boolean;
  heart?: boolean;
  vein?: boolean;
  circles?: boolean;
  ok?: boolean;
  wave?: boolean;
  tilt?: number;
}

const EXPR: Record<Look, Expr> = {
  idle: { eyes: "dot", mouth: "smile", brow: [0, 0], lift: [0, 0] },
  happy: { eyes: "arc", mouth: "grin", brow: [0.15, 0.15], lift: [0.02, 0.02], blush: 0.8 },
  sad: { eyes: "dot", mouth: "frown", brow: [-0.45, -0.45], lift: [-0.01, -0.01] },
  sleep: { eyes: "closed", mouth: "ooh", brow: [0, 0], lift: [-0.02, -0.02] },
  smug: { eyes: "half", mouth: "smirk", brow: [-0.1, 0.35], lift: [-0.01, 0.05], tilt: -0.12 },
  cry: { eyes: "squeeze", mouth: "wail", brow: [-0.5, -0.5], lift: [0.01, 0.01], tears: true },
  love: { eyes: "arc", mouth: "smile", brow: [-0.2, -0.2], lift: [0.03, 0.03], blush: 1.3, heart: true, tilt: 0.12 },
  angry: { eyes: "dot", mouth: "frown", brow: [0.55, 0.55], lift: [-0.03, -0.03], vein: true, blush: 0.6 },
  shock: { eyes: "big", mouth: "ooh", brow: [0.1, 0.1], lift: [0.07, 0.07] },
  meh: { eyes: "half", mouth: "flat", brow: [0, 0], lift: [-0.03, -0.03], tilt: 0.16 },
  ok: { eyes: "half", mouth: "smirk", brow: [0.2, -0.2], lift: [0.04, 0], ok: true },
  tired: { eyes: "half", mouth: "flat", brow: [-0.25, -0.25], lift: [-0.02, -0.02], circles: true },
  bye: { eyes: "arc", mouth: "smile", brow: [0.1, 0.1], lift: [0.02, 0.02], wave: true, tilt: -0.1 },
};

export function panda(o: PandaOpts): Rig {
  const line = o.outline ?? "#1b1720";
  const P = (g: THREE.BufferGeometry, c: string, outline: string | false = line) => part(g, c, { outline });
  const ink = "#1b1720";
  const inkMat = toonMat(ink);

  const root = new THREE.Group();
  const pose = new THREE.Group();
  root.add(pose);

  const legs: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = at(new THREE.Group(), s * 0.19, 0.2, 0.02);
    g.add(scaled(at(P(geo.capsule(0.11, 0.08), o.dark), 0, -0.1, 0), 1, 1, 1.15));
    pose.add(g);
    legs.push(g);
  }

  const body = at(new THREE.Group(), 0, 0.42, 0);
  pose.add(body);
  body.add(scaled(P(geo.sphere(0.36, 28, 20), o.dark), 1.05, 0.95, 0.9));
  body.add(scaled(at(P(geo.sphere(0.25, 20, 14), o.fur, false), 0, -0.05, 0.2), 1, 0.9, 0.6));

  const arms: { g: THREE.Group; side: number }[] = [];
  let okRing: THREE.Mesh | null = null;
  for (const side of [-1, 1]) {
    const g = at(new THREE.Group(), side * 0.33, 0.12, 0.05);
    g.add(scaled(at(P(geo.capsule(0.1, 0.16), o.dark), 0, -0.15, 0), 1, 1, 1));
    if (side === 1) {
      okRing = new THREE.Mesh(geo.torus(0.06, 0.022), inkMat);
      at(okRing, 0, -0.33, 0.04);
      okRing.visible = false;
      g.add(okRing);
    }
    body.add(g);
    arms.push({ g, side });
  }

  const head = at(new THREE.Group(), 0, 0.52, 0.02);
  body.add(head);
  head.add(scaled(P(geo.sphere(0.5, 36, 28), o.fur), 1.08, 0.95, 0.9));
  for (const s of [-1, 1]) {
    head.add(scaled(at(P(geo.sphere(0.14, 18, 12), o.dark), s * 0.38, 0.37, -0.05), 1, 1, 0.6));
  }

  const FZ = 0.43;
  const EX = 0.17;
  const EY = 0.04;

  const eyeSets: Record<Eyes, THREE.Group[]> = { dot: [], half: [], arc: [], squeeze: [], big: [], closed: [] };
  const circles: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const x = side * EX;
    const mk = (k: Eyes) => {
      const g = at(new THREE.Group(), x, EY, FZ);
      head.add(g);
      eyeSets[k].push(g);
      return g;
    };
    const dot = mk("dot");
    dot.add(scaled(new THREE.Mesh(geo.sphere(0.045, 16, 12), inkMat), 1, 1.25, 0.5));
    dot.add(at(new THREE.Mesh(geo.sphere(0.014, 8, 6), flatMat("#ffffff")), 0.014, 0.02, 0.02));

    const half = mk("half");
    half.add(scaled(new THREE.Mesh(geo.sphere(0.05, 16, 12), inkMat), 1.25, 0.42, 0.5));
    const lid = new THREE.Mesh(geo.capsule(0.012, 0.1), inkMat);
    lid.rotation.z = Math.PI / 2 + side * 0.12;
    at(lid, 0, 0.026, 0.01);
    half.add(lid);

    const arc = mk("arc");
    arc.add(at(new THREE.Mesh(geo.torus(0.04, 0.012, Math.PI), inkMat), 0, -0.01, 0.01));

    const sq = mk("squeeze");
    for (const s of [-1, 1]) {
      const c = new THREE.Mesh(geo.capsule(0.012, 0.045), inkMat);
      c.rotation.z = Math.PI / 2 + s * side * 0.55;
      at(c, 0, s * 0.017, 0.01);
      sq.add(c);
    }

    const big = mk("big");
    big.add(scaled(part(geo.sphere(0.065, 18, 12), "#ffffff", { outline: ink, flat: true }), 1, 1.1, 0.5));
    big.add(at(new THREE.Mesh(geo.sphere(0.016, 8, 6), inkMat), -side * 0.01, 0, 0.035));

    const closed = mk("closed");
    const cl = new THREE.Mesh(geo.torus(0.035, 0.011, Math.PI), inkMat);
    cl.rotation.z = Math.PI;
    closed.add(at(cl, 0, 0.01, 0.01));

    const ring = scaled(at(new THREE.Mesh(geo.sphere(0.075, 16, 12), flatMat("#6d6284", 0.55)), x, EY - 0.02, FZ - 0.012), 1.25, 1.05, 0.3);
    head.add(ring);
    circles.push(ring);
  }

  const brows: { m: THREE.Mesh; side: number }[] = [];
  for (const side of [-1, 1]) {
    const m = new THREE.Mesh(geo.capsule(0.022, 0.1), inkMat);
    at(m, side * 0.18, 0.17, 0.41);
    m.rotation.z = Math.PI / 2;
    head.add(m);
    brows.push({ m, side });
  }

  head.add(scaled(at(new THREE.Mesh(geo.sphere(0.04, 12, 10), inkMat), 0, -0.06, 0.445), 1.4, 0.9, 0.6));

  const mouth = at(new THREE.Group(), 0, -0.17, 0.425);
  head.add(mouth);
  const mouths = {} as Record<Mouth, THREE.Object3D>;
  const smile = new THREE.Mesh(geo.torus(0.07, 0.016, Math.PI), inkMat);
  smile.rotation.z = Math.PI;
  mouths.smile = smile;
  const smirk = new THREE.Mesh(geo.torus(0.06, 0.016, Math.PI * 0.75), inkMat);
  smirk.rotation.z = Math.PI + 0.2;
  at(smirk, 0.03, 0.02, 0);
  mouths.smirk = smirk;
  const grin = new THREE.Group();
  grin.add(scaled(new THREE.Mesh(geo.sphere(0.1, 20, 14), toonMat("#6b2335")), 1.3, 0.75, 0.35));
  grin.add(scaled(at(new THREE.Mesh(geo.sphere(0.1, 16, 10), flatMat("#fffaf2")), 0, 0.05, 0.02), 1.05, 0.25, 0.3));
  grin.add(scaled(at(new THREE.Mesh(geo.sphere(0.06, 16, 12), toonMat("#ff7f96")), 0.02, -0.06, 0.04), 1.1, 0.8, 0.6));
  mouths.grin = grin;
  const ooh = scaled(new THREE.Mesh(geo.sphere(0.05, 16, 12), toonMat("#6b2335")), 1, 1.3, 0.4);
  mouths.ooh = ooh;
  const flat = new THREE.Mesh(geo.capsule(0.014, 0.09), inkMat);
  flat.rotation.z = Math.PI / 2;
  mouths.flat = flat;
  const frown = at(new THREE.Mesh(geo.torus(0.06, 0.016, Math.PI), inkMat), 0, -0.04, 0);
  mouths.frown = frown;
  const wail = new THREE.Group();
  wail.add(scaled(new THREE.Mesh(geo.sphere(0.11, 20, 14), toonMat("#5a1d2c")), 1.15, 0.95, 0.35));
  wail.add(scaled(at(new THREE.Mesh(geo.sphere(0.07, 16, 12), toonMat("#ff7f96")), 0, -0.05, 0.04), 1.1, 0.6, 0.5));
  mouths.wail = wail;
  for (const m of Object.values(mouths)) mouth.add(m);

  const blushes: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const b = new THREE.Mesh(geo.sphere(0.07, 14, 10), flatMat("#ff8fa8", 0.75));
    at(b, s * 0.3, -0.08, 0.385);
    head.add(b);
    blushes.push(b);
  }

  const tears: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const t = new THREE.Mesh(geo.capsule(0.024, 0.2), flatMat("#5fb8ff", 0.9));
    t.geometry.translate(0, -0.12, 0);
    at(t, s * EX, EY - 0.02, FZ + 0.005);
    t.rotation.x = -0.35;
    head.add(t);
    tears.push(t);
  }

  const vein = at(new THREE.Group(), 0.3, 0.3, 0.33);
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(geo.capsule(0.012, 0.045), flatMat("#e8344e"));
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    c.rotation.z = a + Math.PI / 2;
    at(c, Math.cos(a) * 0.035, Math.sin(a) * 0.035, 0);
    vein.add(c);
  }
  vein.rotation.y = 0.6;
  head.add(vein);

  const heart = at(new THREE.Group(), 0.42, 0.62, 0.1);
  const red = toonMat("#ff4d6d");
  for (const s of [-1, 1]) heart.add(at(new THREE.Mesh(geo.sphere(0.06, 14, 10), red), s * 0.045, 0, 0));
  const tip = new THREE.Mesh(geo.cone(0.085, 0.11, 16), red);
  tip.rotation.z = Math.PI;
  heart.add(at(tip, 0, -0.06, 0));
  head.add(heart);

  return {
    root,
    emotes: true,
    apply(p: Params, ph: Phases) {
      const s = Math.sin(ph.walk);
      const hop = p.bounce * 0.24 * Math.abs(Math.sin(ph.bounce));
      const walk = Math.min(1, p.swing / 0.55);
      const asleep = p.lie > 0.5;

      const look: Look = ph.emote ?? (asleep ? "sleep" : p.happy > 0.5 ? "happy" : p.wide > 0.5 ? "shock" : p.sad > 0.5 ? "sad" : "idle");
      const x = EXPR[look];

      const sob = x.tears ? Math.sin(ph.t * 18) * 0.015 : 0;
      pose.position.y = walk * 0.05 * Math.abs(s) + hop - 0.05 * p.sit - 0.08 * p.lie + sob;
      body.rotation.z = walk * s * 0.1 + p.happy * Math.sin(ph.bounce * 0.5) * 0.1;
      body.rotation.x = 0.25 * p.lie + 0.1 * p.sad;

      const breathe = Math.sin(ph.t * (asleep ? 1.5 : 2.5)) * 0.025;
      const sy = 1 + breathe + walk * 0.05 * Math.abs(s) - 0.12 * p.lie - 0.06 * p.sit + 0.1 * p.hang + hop * 0.2;
      const sx = 1 / Math.sqrt(sy);
      body.scale.set(sx, sy, sx);

      const shake = look === "angry" ? Math.sin(ph.t * 30) * 0.04 : 0;
      head.rotation.z = (x.tilt ?? 0) + shake + walk * s * 0.06;
      head.rotation.y = look === "bye" ? -0.35 : 0;
      head.rotation.x = look === "shock" ? -0.1 : look === "tired" ? 0.12 : 0;

      legs.forEach((l, i) => {
        l.rotation.x = walk * 0.7 * Math.sin(ph.walk + i * Math.PI) - 1.2 * p.sit - 1.3 * p.lie - 0.6 * p.tuck;
        l.rotation.z = (i ? 1 : -1) * (0.5 * p.spread + 0.3 * p.hang * Math.sin(ph.t * 9 + i));
      });

      for (const a of arms) {
        const flail = (p.spread + p.hang) * Math.sin(ph.t * 14 + a.side) * 0.5;
        const cheer = (ph.emote ? 0 : p.happy) * (1.6 + Math.sin(ph.t * 11 + a.side * 1.5) * 0.5);
        let rz = a.side * (0.25 + cheer + 1.1 * p.spread + 0.8 * p.tuck + flail) + walk * s * 0.3;
        let rx = -walk * s * a.side * 0.5 - 0.5 * p.sit;
        if (a.side === 1 && x.ok) {
          rz = 0.35;
          rx = -2.2;
        } else if (a.side === 1 && x.wave) {
          rz = 2.4 + Math.sin(ph.t * 12) * 0.4;
          rx = 0;
        } else if (x.tears) {
          rz = a.side * 0.15;
          rx = -2.5 + Math.sin(ph.t * 18 + a.side) * 0.08;
        } else if (look === "angry") {
          rz = a.side * 0.9;
          rx = -0.6;
        } else if (look === "shock") {
          rz = a.side * 1.9;
        }
        a.g.rotation.z = rz;
        a.g.rotation.x = rx;
      }
      if (okRing) okRing.visible = !!x.ok;

      for (const b of brows) {
        const i = b.side < 0 ? 0 : 1;
        b.m.position.y = 0.17 + x.lift[i];
        b.m.rotation.z = Math.PI / 2 + b.side * x.brow[i];
      }

      for (const k of Object.keys(eyeSets) as Eyes[]) {
        const on = k === x.eyes;
        for (const g of eyeSets[k]) g.visible = on;
      }
      const open = Math.max(0.1, ph.open);
      for (const g of eyeSets.dot) g.scale.set(1, look === "angry" ? 0.7 * open : open, 1);
      for (const g of eyeSets.half) g.scale.set(1, Math.max(0.4, open * 2), 1);
      for (const g of eyeSets.big) g.scale.setScalar(1 + Math.sin(ph.t * 20) * 0.04);
      for (const c of circles) c.visible = !!x.circles;

      for (const [k, m] of Object.entries(mouths)) m.visible = k === x.mouth;
      ooh.scale.set(1, 1.3 + (asleep ? Math.sin(ph.t * 1.5) * 0.3 : Math.sin(ph.t * 10) * 0.15), 0.4);
      wail.scale.setScalar(1 + Math.sin(ph.t * 18) * 0.06);

      const blush = x.blush ?? 0;
      for (const b of blushes) {
        b.visible = blush > 0.05;
        b.material = flatMat(look === "angry" ? "#ff5a5a" : "#ff8fa8", 0.75);
        b.scale.set(1.4 * blush, 0.7 * blush, 0.35);
      }

      tears.forEach((t, i) => {
        t.visible = !!x.tears;
        t.scale.set(1, 0.7 + Math.abs(Math.sin(ph.t * 6 + i)) * 0.5, 1);
      });
      vein.visible = !!x.vein;
      vein.scale.setScalar(1 + Math.max(0, Math.sin(ph.t * 12)) * 0.25);
      heart.visible = !!x.heart;
      heart.position.y = 0.62 + Math.sin(ph.t * 4) * 0.04;
      heart.scale.setScalar(1 + Math.max(0, Math.sin(ph.t * 8)) * 0.18);
    },
  };
}
