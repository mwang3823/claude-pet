import * as THREE from "three";
import type { Params, Phases, Rig } from "../animator";
import { shade } from "../color";
import { at, face, flatMat, geo, part, scaled, toonMat } from "../toon";

export interface ChubbyOpts {
  body: string;
  belly: string;
  sprout: string;
  nose: string;
  outline?: string;
}

export function chubby(o: ChubbyOpts): Rig {
  const line = o.outline ?? "#22302a";
  const P = (g: THREE.BufferGeometry, c: string, outline: string | false = line) => part(g, c, { outline });
  const dark = "#2a1f2a";
  const limb = shade(o.body, -0.12);

  const root = new THREE.Group();
  const pose = new THREE.Group();
  root.add(pose);

  const legs: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = at(new THREE.Group(), s * 0.24, 0.2, 0.05);
    g.add(scaled(at(P(geo.capsule(0.1, 0.08), limb), 0, -0.1, 0), 1, 1, 1.15));
    pose.add(g);
    legs.push(g);
  }

  const roller = at(new THREE.Group(), 0, 0.62, 0);
  pose.add(roller);
  const body = new THREE.Group();
  roller.add(body);
  body.add(scaled(P(geo.sphere(0.62, 36, 28), o.body), 1, 0.94, 0.94));
  body.add(scaled(at(P(geo.sphere(0.4, 24, 18), o.belly, false), 0, -0.2, 0.3), 1, 0.85, 0.55));
  for (const [x, y] of [[-0.3, 0.12], [-0.36, 0.02], [0.33, 0.1]]) {
    body.add(scaled(at(new THREE.Mesh(geo.sphere(0.022, 8, 6), flatMat(shade(o.body, -0.28))), x, y, 0.5), 1, 1, 0.4));
  }

  const sprout = at(new THREE.Group(), 0, 0.56, 0.02);
  sprout.add(at(P(geo.cylinder(0.02, 0.025, 0.16), shade(o.sprout, -0.2)), 0, 0.08, 0));
  for (const s of [-1, 1]) {
    const leaf = scaled(at(P(geo.sphere(0.1, 16, 10), o.sprout), s * 0.09, 0.17, 0), 1.25, 0.38, 0.7);
    leaf.rotation.z = s * 0.45;
    sprout.add(leaf);
  }
  body.add(sprout);

  const arms: { g: THREE.Group; side: number }[] = [];
  for (const side of [-1, 1]) {
    const g = at(new THREE.Group(), side * 0.56, 0.02, 0.08);
    g.add(scaled(at(P(geo.capsule(0.075, 0.12), limb), 0, -0.12, 0), 1, 1, 1));
    body.add(g);
    arms.push({ g, side });
  }

  const head = new THREE.Group();
  body.add(head);
  const fc = face({ spacing: 0.2, size: 0.07, y: 0.14, z: 0.55, blushX: 0.33 });
  head.add(fc.root);
  head.add(scaled(at(P(geo.sphere(0.07, 16, 12), o.nose, false), 0, 0.02, 0.585), 1.35, 0.9, 0.6));

  const brows: { m: THREE.Mesh; side: number }[] = [];
  for (const side of [-1, 1]) {
    const m = new THREE.Mesh(geo.capsule(0.018, 0.09), toonMat(dark));
    at(m, side * 0.2, 0.28, 0.52);
    m.rotation.z = Math.PI / 2;
    head.add(m);
    brows.push({ m, side });
  }

  const mouth = at(new THREE.Group(), 0, -0.1, 0.56);
  head.add(mouth);
  const smile = new THREE.Mesh(geo.torus(0.07, 0.016, Math.PI), toonMat(dark));
  smile.rotation.z = Math.PI;
  const pout = new THREE.Mesh(geo.torus(0.05, 0.016, Math.PI), toonMat(dark));
  at(pout, 0, -0.04, 0);
  const grin = new THREE.Group();
  grin.add(scaled(new THREE.Mesh(geo.sphere(0.12, 20, 14), toonMat("#6b2335")), 1.25, 0.8, 0.35));
  grin.add(scaled(at(new THREE.Mesh(geo.sphere(0.12, 16, 10), flatMat("#fffaf2")), 0, 0.06, 0.02), 1.0, 0.25, 0.3));
  grin.add(scaled(at(new THREE.Mesh(geo.sphere(0.07, 16, 12), toonMat("#ff7f96")), 0.02, -0.08, 0.05), 1.1, 0.8, 0.6));
  const ooh = scaled(new THREE.Mesh(geo.sphere(0.06, 16, 12), toonMat("#6b2335")), 1, 1.3, 0.4);
  mouth.add(smile, pout, grin, ooh);

  const cheeks: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const c = scaled(at(new THREE.Mesh(geo.sphere(0.14, 18, 12), toonMat(o.body)), s * 0.26, -0.12, 0.46), 1, 0.9, 0.7);
    head.add(c);
    cheeks.push(c);
  }

  return {
    root,
    apply(p: Params, ph: Phases) {
      const s = Math.sin(ph.walk);
      const hop = p.bounce * 0.24 * Math.abs(Math.sin(ph.bounce));
      const roll = Math.min(1, Math.max(0, (p.swing - 0.65) / 0.25));
      const walk = Math.min(1, p.swing / 0.55) * (1 - roll);

      pose.position.y = walk * 0.05 * Math.abs(s) + hop - 0.05 * p.sit - 0.08 * p.lie;
      roller.rotation.x = roll * ((ph.walk * 0.55) % (Math.PI * 2)) + 0.18 * p.lie + 0.1 * p.sad;
      roller.rotation.z = walk * s * 0.1 + p.happy * Math.sin(ph.bounce * 0.5) * 0.12;
      roller.position.y = 0.62 - roll * 0.02;

      const breathe = Math.sin(ph.t * (p.lie > 0.5 ? 1.5 : 2.5)) * 0.03;
      const sy = 1 + breathe + walk * 0.06 * Math.abs(s) - 0.12 * p.lie - 0.06 * p.sit + 0.1 * p.hang + hop * 0.2;
      const sx = 1 / Math.sqrt(sy);
      body.scale.set(sx, sy, sx);

      legs.forEach((l, i) => {
        l.rotation.x = walk * 0.7 * Math.sin(ph.walk + i * Math.PI) - 1.2 * p.sit - 1.3 * p.lie - 0.6 * p.tuck;
        l.rotation.z = (i ? 1 : -1) * (0.5 * p.spread + 0.3 * p.hang * Math.sin(ph.t * 9 + i));
        l.visible = roll < 0.5;
      });

      for (const a of arms) {
        const flail = (p.spread + p.hang) * Math.sin(ph.t * 14 + a.side) * 0.5;
        const wave = p.happy * (1.6 + Math.sin(ph.t * 11 + a.side * 1.5) * 0.5);
        a.g.rotation.z = a.side * (0.25 + wave + 1.1 * p.spread + 0.8 * p.tuck + flail) + walk * s * 0.3;
        a.g.rotation.x = -walk * s * a.side * 0.5 - 0.5 * p.sit;
      }

      sprout.rotation.z = Math.sin(ph.t * 3) * 0.12 + walk * s * 0.25 + p.happy * Math.sin(ph.bounce) * 0.3;
      sprout.rotation.x = -0.4 * p.sad - 0.3 * p.lie;

      const lift = p.wide * 0.05 - p.sad * 0.02;
      for (const b of brows) {
        b.m.position.y = 0.28 + lift;
        b.m.rotation.z = Math.PI / 2 + b.side * (-p.sad * 0.45 + p.wide * 0.15 + p.happy * 0.15);
        b.m.visible = p.lie < 0.6;
      }

      const asleep = p.lie > 0.5;
      grin.visible = p.happy > 0.5;
      ooh.visible = !grin.visible && p.wide > 0.5;
      pout.visible = !grin.visible && !ooh.visible && p.sad > 0.5;
      smile.visible = !grin.visible && !ooh.visible && !pout.visible && !asleep;
      ooh.scale.set(1, 1.3 + Math.sin(ph.t * 10) * 0.15 * p.wide, 0.4);
      const puff = asleep ? 1 + Math.max(0, Math.sin(ph.t * 1.5)) * 0.35 : 1;
      cheeks.forEach((c) => c.scale.set(puff, 0.9 * puff, 0.7));
      if (asleep) {
        ooh.visible = Math.sin(ph.t * 1.5) < -0.2;
        ooh.scale.set(0.6, 0.6, 0.4);
      }

      fc.set(ph.open, p.happy, p.happy + (asleep ? 0.6 : 0), p.wide);
    },
  };
}
