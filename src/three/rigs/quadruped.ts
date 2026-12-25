import * as THREE from "three";
import type { Params, Phases, Rig } from "../animator";
import { at, face, geo, part, scaled } from "../toon";

export interface QuadOpts {
  fur: string;
  belly: string;
  inner: string;
  nose: string;
  eye?: string;
  outline?: string;
  ear: "pointy" | "tall" | "floppy" | "horn";
  tail: "thin" | "bushy" | "curl" | "stub" | "spike";
  snout: "cat" | "dog" | "fox";
  legLen?: number;
  stripes?: string;
  tailTip?: string;
  wings?: string;
  earColor?: string;
  socks?: string;
}

export function quadruped(o: QuadOpts): Rig {
  const line = o.outline ?? "#2a1f33";
  const L = o.legLen ?? 0.34;
  const hipY = L + 0.08;
  const P = (g: THREE.BufferGeometry, c: string, outline: string | false = line) => part(g, c, { outline });

  const root = new THREE.Group();
  const pose = new THREE.Group();
  root.add(pose);

  const backHip = at(new THREE.Group(), 0, hipY, -0.28);
  pose.add(backHip);
  const torso = new THREE.Group();
  backHip.add(torso);

  const body = scaled(at(P(geo.sphere(0.5), o.fur), 0, 0.16, 0.28), 0.8, 0.68, 1.1);
  torso.add(body);
  torso.add(scaled(at(P(geo.sphere(0.3), o.belly, false), 0, 0.02, 0.36), 0.95, 0.75, 1.15));
  if (o.stripes) {
    for (const dz of [-0.22, 0, 0.22]) {
      const y = 0.16 + 0.335 * Math.sqrt(1 - (dz / 0.55) ** 2);
      const s = scaled(at(P(geo.sphere(0.5, 16, 10), o.stripes, false), 0, y, 0.28 + dz), 0.38, 0.05, 0.075);
      s.rotation.x = -dz * 1.1;
      torso.add(s);
    }
  }

  const legs: { g: THREE.Group; front: boolean; side: number }[] = [];
  const makeLeg = (x: number, front: boolean) => {
    const g = new THREE.Group();
    const len = Math.max(0.02, hipY - 0.2);
    g.add(at(P(geo.capsule(0.1, len), o.fur), 0, -hipY / 2 + 0.02, 0));
    g.add(scaled(at(P(geo.sphere(0.115, 16, 12), o.socks ?? o.fur), 0, -hipY + 0.07, 0.03), 1, 0.7, 1.25));
    legs.push({ g, front, side: Math.sign(x) });
    return g;
  };
  for (const x of [-0.2, 0.2]) {
    pose.add(at(makeLeg(x, false), x, hipY, -0.28));
    torso.add(at(makeLeg(x, true), x, 0, 0.56));
  }

  const tail = at(new THREE.Group(), 0, 0.3, -0.2);
  torso.add(tail);
  const tailSegs: THREE.Group[] = [];
  if (o.tail === "thin") {
    let parent: THREE.Object3D = tail;
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Group();
      seg.add(at(P(geo.capsule(0.055, 0.11), o.fur), 0, 0.1, 0));
      if (i > 0) seg.position.y = 0.19;
      parent.add(seg);
      tailSegs.push(seg);
      parent = seg;
    }
  } else if (o.tail === "bushy") {
    const seg = new THREE.Group();
    seg.add(scaled(at(P(geo.sphere(0.2), o.fur), 0, 0.34, 0), 0.85, 1.9, 0.85));
    seg.add(scaled(at(P(geo.sphere(0.14), o.tailTip ?? o.belly), 0, 0.66, 0), 1, 1.15, 1));
    tail.add(seg);
    tailSegs.push(seg);
  } else if (o.tail === "curl") {
    const seg = new THREE.Group();
    const ring = at(P(geo.torus(0.13, 0.065), o.fur), 0, 0.14, 0.02);
    ring.rotation.y = Math.PI / 2;
    seg.add(ring);
    tail.add(seg);
    tailSegs.push(seg);
  } else if (o.tail === "stub") {
    const seg = new THREE.Group();
    seg.add(at(P(geo.sphere(0.11), o.fur), 0, 0.02, -0.04));
    tail.add(seg);
    tailSegs.push(seg);
  } else {
    const seg = new THREE.Group();
    seg.add(at(P(geo.cone(0.14, 0.6), o.fur), 0, 0.28, 0));
    seg.add(at(P(geo.cone(0.07, 0.16), o.inner), 0, 0.62, 0));
    tail.add(seg);
    tailSegs.push(seg);
  }

  const wings: { g: THREE.Group; side: number }[] = [];
  if (o.wings) {
    for (const side of [-1, 1]) {
      const g = at(new THREE.Group(), side * 0.22, 0.44, 0.22);
      g.add(scaled(at(P(geo.sphere(0.3, 18, 12), o.wings), side * 0.28, 0.05, -0.04), 1.2, 0.12, 0.75));
      torso.add(g);
      wings.push({ g, side });
    }
  }

  const neck = at(new THREE.Group(), 0, 0.36, 0.62);
  torso.add(neck);
  const head = at(new THREE.Group(), 0, 0.3, 0.12);
  neck.add(head);
  head.add(scaled(P(geo.sphere(0.46), o.fur), 1.06, 0.94, 0.95));
  if (o.stripes) {
    for (const dx of [-0.1, 0, 0.1]) {
      head.add(scaled(at(P(geo.sphere(0.5, 12, 8), o.stripes, false), dx, 0.42, 0.08), 0.035, 0.03, 0.16));
    }
  }
  if (o.snout === "cat") {
    head.add(scaled(at(P(geo.sphere(0.17), o.belly), 0, -0.14, 0.34), 1.35, 0.82, 0.8));
    head.add(at(part(geo.sphere(0.045, 12, 8), o.nose, { outline: false }), 0, -0.08, 0.47));
  } else if (o.snout === "dog") {
    head.add(scaled(at(P(geo.sphere(0.19), o.belly), 0, -0.12, 0.38), 1.2, 0.9, 1.2));
    head.add(scaled(at(part(geo.sphere(0.06, 12, 8), o.nose, { outline: false }), 0, -0.05, 0.6), 1.3, 1, 1));
  } else {
    head.add(scaled(at(P(geo.sphere(0.18), o.fur), 0, -0.1, 0.4), 1, 0.75, 1.7));
    for (const s of [-1, 1]) head.add(at(P(geo.sphere(0.15), o.belly, false), s * 0.17, -0.16, 0.3));
    head.add(at(part(geo.sphere(0.05, 12, 8), o.nose, { outline: false }), 0, -0.09, 0.69));
  }

  const ears: { g: THREE.Group; side: number }[] = [];
  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    if (o.ear === "pointy" || o.ear === "tall") {
      const h = o.ear === "tall" ? 0.44 : 0.32;
      at(g, side * 0.25, 0.34, -0.02);
      g.add(at(P(geo.cone(0.15, h), o.fur), 0, h / 2, 0));
      g.add(at(P(geo.cone(0.085, h * 0.62), o.inner, false), 0, h * 0.4, 0.07));
    } else if (o.ear === "floppy") {
      at(g, side * 0.4, 0.18, -0.02);
      g.add(scaled(at(P(geo.sphere(0.15), o.earColor ?? o.fur), 0, -0.16, 0), 0.65, 1.4, 0.45));
    } else {
      at(g, side * 0.18, 0.38, -0.08);
      g.add(at(P(geo.cone(0.065, 0.28), o.inner), 0, 0.14, 0));
    }
    head.add(g);
    ears.push({ g, side });
  }

  const f = face({ spacing: 0.18, size: 0.075, eye: o.eye, y: 0.05, z: 0.4, blushX: 0.28 });
  head.add(f.root);

  const apply = (p: Params, ph: Phases) => {
    const sw = Math.sin(ph.walk);
    const hop = p.bounce * 0.22 * Math.abs(Math.sin(ph.bounce));
    pose.position.y = p.bob * Math.abs(sw) + hop - (hipY - 0.1) * p.sit - (hipY - 0.16) * p.lie;
    torso.rotation.x = -0.55 * p.sit + 0.12 * p.tuck - 0.08 * p.spread;
    const breathe = 1 + Math.sin(ph.t * (p.lie > 0.5 ? 1.6 : 2.6)) * 0.02;
    body.scale.set(0.8 * breathe, 0.68 * breathe, 1.1);

    for (const l of legs) {
      const phase = l.front === (l.side > 0) ? 0 : Math.PI;
      let rx = p.swing * Math.sin(ph.walk + phase);
      if (l.front) rx += 0.55 * p.sit - 1.45 * p.lie - 0.9 * p.tuck - 0.5 * hop;
      else rx += -1.35 * p.sit - 1.45 * p.lie + 0.9 * p.tuck + 0.5 * hop;
      l.g.rotation.x = rx;
      l.g.rotation.z = l.side * 0.55 * p.spread;
      const stretch = l.front ? 1 + 0.2 * p.hang : 1 + 0.15 * p.hang;
      l.g.scale.y = stretch;
    }

    neck.rotation.x = 0.5 * p.sit + 0.32 * p.lie + 0.35 * p.sad - 0.12 * p.tuck;
    neck.position.y = 0.36 - 0.12 * p.lie;
    head.rotation.y = (1 - p.lie) * (1 - p.swing) * Math.sin(ph.t * 0.45) * 0.22;
    head.rotation.z = p.happy * Math.sin(ph.bounce * 0.5) * 0.12 + p.lie * 0.25;

    const wag = p.wag * Math.sin(ph.wag);
    tail.rotation.x = -0.45 - 0.5 * p.sad + 0.35 * p.lie + 0.5 * p.sit + 0.4 * p.hang;
    tail.rotation.z = wag * 0.7;
    tailSegs.forEach((s, i) => {
      if (o.tail === "thin") {
        s.rotation.x = -0.3 - 0.15 * i + 0.25 * p.sad;
        s.rotation.z = p.wag * Math.sin(ph.wag - i * 0.7) * 0.45;
      } else if (o.tail === "bushy") {
        s.rotation.x = -0.6 + 0.4 * p.sad;
      } else if (o.tail === "spike") {
        s.rotation.x = -1.95 + 0.3 * p.sit;
      }
    });

    const flap = (p.tuck + p.spread + p.hang + p.happy) * Math.sin(ph.t * 18) * 0.5;
    for (const w of wings) w.g.rotation.z = w.side * (0.35 + flap - 0.25 * p.lie);

    for (const e of ears) {
      const droop = p.sad * 0.42 + p.lie * 0.3;
      const perk = p.happy * Math.sin(ph.bounce) * 0.1;
      if (o.ear === "floppy") {
        e.g.rotation.z = e.side * (0.25 + droop * 0.3 + p.spread * 0.6 + Math.abs(sw) * p.swing * 0.3);
      } else {
        e.g.rotation.z = -e.side * (0.32 + droop - perk + p.spread * 0.2);
        e.g.rotation.x = droop * 0.5 - p.tuck * 0.4;
      }
    }

    f.set(ph.open, p.happy, p.happy, p.wide);
  };

  return { root, apply };
}
