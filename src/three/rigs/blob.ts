import * as THREE from "three";
import type { Params, Phases, Rig } from "../animator";
import { at, face, flatMat, geo, part, scaled } from "../toon";

export interface BlobOpts {
  type: "slime" | "ghost";
  body: string;
  light: string;
  outline?: string;
}

export function blob(o: BlobOpts): Rig {
  const line = o.outline ?? "#2a2440";
  const root = new THREE.Group();
  const pose = new THREE.Group();
  root.add(pose);

  if (o.type === "slime") {
    pose.scale.setScalar(1.25);
    const jelly = new THREE.Group();
    pose.add(jelly);
    jelly.add(scaled(at(part(geo.sphere(0.55, 36, 26), o.body, { outline: line }), 0, 0.46, 0), 1, 0.82, 1));
    jelly.add(scaled(at(part(geo.sphere(0.42, 24, 16), o.light, { outline: false }), -0.05, 0.6, 0.06), 0.92, 0.55, 0.85));
    jelly.add(scaled(at(new THREE.Mesh(geo.sphere(0.08, 12, 8), flatMat("#ffffff")), -0.26, 0.74, 0.32), 1.3, 0.75, 0.5));
    const fc = face({ spacing: 0.17, size: 0.085, y: 0.48, z: 0.47, blushX: 0.3 });
    jelly.add(fc.root);
    return {
      root,
      apply(p: Params, ph: Phases) {
        const s = Math.sin(ph.walk);
        const air = Math.max(0, s) * p.swing;
        const land = Math.max(0, -s) * p.swing;
        const hop = p.bounce * Math.abs(Math.sin(ph.bounce));
        pose.position.y = air * 0.28 + hop * 0.24;
        let sy = 1 + Math.sin(ph.t * 2.6) * 0.035 + air * 0.16 - land * 0.22 - 0.24 * p.lie + 0.16 * p.tuck - 0.12 * p.spread + 0.3 * p.hang - 0.1 * p.sad + hop * 0.12;
        sy = Math.max(0.55, sy);
        const sx = 1 / Math.sqrt(sy);
        jelly.scale.set(sx, sy, sx);
        jelly.rotation.z = p.happy * Math.sin(ph.bounce * 0.5) * 0.12;
        fc.set(ph.open, p.happy, p.happy, p.wide);
      },
    };
  }

  const float = new THREE.Group();
  pose.add(float);
  float.add(at(part(geo.sphere(0.5, 32, 22), o.body, { outline: line }), 0, 0.78, 0));
  float.add(at(part(geo.cylinder(0.5, 0.53, 0.46), o.body, { outline: line }), 0, 0.55, 0));
  float.add(scaled(at(part(geo.sphere(0.2, 16, 12), o.light, { outline: false }), -0.17, 1.02, 0.28), 1.2, 0.8, 0.6));
  const bumps: THREE.Object3D[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const b = at(part(geo.sphere(0.14, 16, 12), o.body, { outline: line }), Math.sin(a) * 0.4, 0.32, Math.cos(a) * 0.4);
    float.add(b);
    bumps.push(b);
  }
  const arms: { m: THREE.Object3D; side: number }[] = [];
  for (const side of [-1, 1]) {
    const m = at(part(geo.sphere(0.12, 16, 12), o.body, { outline: line }), side * 0.55, 0.62, 0.08);
    float.add(m);
    arms.push({ m, side });
  }
  const mouth = scaled(at(new THREE.Mesh(geo.sphere(0.06, 12, 8), flatMat("#2a2440")), 0, 0.62, 0.48), 1, 1.3, 0.5);
  float.add(mouth);
  const fc = face({ spacing: 0.17, size: 0.085, y: 0.82, z: 0.45, blushX: 0.3 });
  float.add(fc.root);

  return {
    root,
    apply(p: Params, ph: Phases) {
      const hop = p.bounce * Math.abs(Math.sin(ph.bounce)) * 0.2;
      float.position.y = 0.2 + Math.sin(ph.t * 1.8) * 0.07 - 0.14 * p.lie + hop + p.swing * 0.05 * Math.sin(ph.walk);
      float.rotation.z = p.swing * Math.sin(ph.walk * 0.5) * 0.12 + p.happy * Math.sin(ph.bounce * 0.5) * 0.1;
      float.rotation.x = 0.12 * p.swing + 0.15 * p.sad;
      bumps.forEach((b, i) => (b.position.y = 0.32 + Math.sin(ph.t * 4 + i * 1.3) * 0.04));
      const raise = p.happy + p.hang + p.spread;
      for (const a of arms) a.m.position.y = 0.62 + raise * 0.22 + Math.sin(ph.t * 3 + a.side) * 0.03;
      mouth.visible = p.wide > 0.5;
      fc.set(ph.open, p.happy, p.happy, p.wide);
    },
  };
}
