import * as THREE from "three";
import type { Params, Phases, Rig } from "../animator";
import { shade } from "../color";
import { at, face, geo, part, scaled, type Face } from "../toon";

export interface BirdOpts {
  type: "penguin" | "duck";
  body: string;
  belly: string;
  beak: string;
  feet: string;
  outline?: string;
}

export function bird(o: BirdOpts): Rig {
  const line = o.outline ?? "#1d1828";
  const P = (g: THREE.BufferGeometry, c: string, outline: string | false = line) => part(g, c, { outline });
  const root = new THREE.Group();
  const pose = new THREE.Group();
  pose.scale.setScalar(1.3);
  root.add(pose);
  const torso = new THREE.Group();
  pose.add(torso);

  const feet: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const foot = scaled(at(P(geo.sphere(0.12, 16, 10), o.feet), s * 0.16, 0.045, 0.12), 1, 0.45, 1.5);
    pose.add(foot);
    feet.push(foot);
  }

  const flippers: { g: THREE.Group; side: number }[] = [];
  const wingColor = shade(o.body, o.type === "penguin" ? 0.12 : -0.1);
  let head: THREE.Group;
  let fc: Face;

  if (o.type === "penguin") {
    torso.add(scaled(at(P(geo.sphere(0.5), o.body), 0, 0.6, 0), 0.9, 1.15, 0.85));
    torso.add(scaled(at(P(geo.sphere(0.45), o.belly, false), 0, 0.55, 0.2), 0.78, 0.95, 0.6));
    head = at(new THREE.Group(), 0, 0.95, 0);
    torso.add(head);
    head.add(scaled(at(P(geo.sphere(0.3), o.belly, false), 0, 0.02, 0.3), 1.15, 0.72, 0.5));
    const beak = at(P(geo.cone(0.08, 0.22), o.beak), 0, -0.08, 0.52);
    beak.rotation.x = Math.PI / 2;
    head.add(beak);
    fc = face({ spacing: 0.14, size: 0.06, y: 0.04, z: 0.43, blushX: 0.24 });
    for (const side of [-1, 1]) {
      const g = at(new THREE.Group(), side * 0.42, 0.85, 0);
      g.add(scaled(at(P(geo.sphere(0.16), wingColor), 0, -0.22, 0), 0.5, 1.6, 0.9));
      torso.add(g);
      flippers.push({ g, side });
    }
  } else {
    torso.add(scaled(at(P(geo.sphere(0.45), o.body), 0, 0.42, -0.05), 1, 0.78, 1.2));
    torso.add(scaled(at(P(geo.sphere(0.35), o.belly, false), 0, 0.3, 0.1), 0.9, 0.6, 1));
    const tail = at(P(geo.cone(0.12, 0.3), o.body), 0, 0.58, -0.55);
    tail.rotation.x = -0.9;
    torso.add(tail);
    head = at(new THREE.Group(), 0, 0.62, 0.25);
    torso.add(head);
    head.add(at(P(geo.sphere(0.32), o.body), 0, 0.32, 0));
    head.add(at(P(geo.cone(0.05, 0.14), o.body), 0, 0.68, -0.02));
    head.add(scaled(at(P(geo.sphere(0.14), o.beak), 0, 0.24, 0.3), 1.15, 0.38, 1.3));
    fc = face({ spacing: 0.13, size: 0.06, y: 0.4, z: 0.27, blushX: 0.21 });
    for (const side of [-1, 1]) {
      const g = at(new THREE.Group(), side * 0.4, 0.5, -0.05);
      g.add(scaled(at(P(geo.sphere(0.2), wingColor), 0, -0.05, 0), 0.35, 0.8, 1.3));
      torso.add(g);
      flippers.push({ g, side });
    }
  }
  head.add(fc.root);

  return {
    root,
    apply(p: Params, ph: Phases) {
      const sw = Math.sin(ph.walk);
      const hop = p.bounce * 0.2 * Math.abs(Math.sin(ph.bounce));
      pose.position.y = p.bob * Math.abs(sw) + hop - 0.06 * p.sit - 0.1 * p.lie;
      torso.rotation.z = p.swing * sw * 0.16;
      torso.rotation.x = 0.15 * p.lie + 0.1 * p.sad;
      const sq = 1 + Math.sin(ph.t * 2.4) * 0.02 - 0.1 * p.sit - 0.14 * p.lie + 0.08 * p.hang;
      torso.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      feet.forEach((ft, i) => {
        ft.position.y = 0.045 + Math.max(0, Math.sin(ph.walk + i * Math.PI)) * p.swing * 0.12 + 0.05 * p.tuck;
        ft.visible = p.lie < 0.6;
      });
      const up = p.tuck + p.spread + p.happy * 0.6;
      const flap = (p.tuck + p.spread + p.hang + p.happy) * Math.sin(ph.t * 16) * 0.35;
      for (const w of flippers) w.g.rotation.z = w.side * (0.18 + 1.1 * up + flap + p.swing * sw * 0.2);
      head.rotation.x = 0.3 * p.sad + 0.25 * p.lie;
      head.rotation.z = p.happy * Math.sin(ph.bounce * 0.5) * 0.15;
      head.rotation.y = (1 - p.lie) * (1 - p.swing) * Math.sin(ph.t * 0.5) * 0.25;
      fc.set(ph.open, p.happy, p.happy, p.wide);
    },
  };
}
