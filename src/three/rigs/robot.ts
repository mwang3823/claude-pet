import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Params, Phases, Rig } from "../animator";
import { shade } from "../color";
import { at, face, geo, part, scaled } from "../toon";

export interface RobotOpts {
  metal: string;
  screen: string;
  glow: string;
  outline?: string;
}

export function robot(o: RobotOpts): Rig {
  const line = o.outline ?? "#232838";
  const metal2 = shade(o.metal, -0.2);
  const metal3 = shade(o.metal, -0.42);
  const P = (g: THREE.BufferGeometry, c: string, outline: string | false = line) => part(g, c, { outline });
  const box = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 4, r);

  const root = new THREE.Group();
  const pose = new THREE.Group();
  root.add(pose);

  const legs: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = at(new THREE.Group(), s * 0.15, 0.38, 0);
    g.add(at(P(geo.capsule(0.08, 0.18), metal3), 0, -0.17, 0));
    g.add(at(P(box(0.2, 0.09, 0.28, 0.04), metal2), 0, -0.335, 0.03));
    pose.add(g);
    legs.push(g);
  }

  const torso = new THREE.Group();
  pose.add(torso);
  torso.add(at(P(box(0.62, 0.5, 0.46, 0.12), o.metal), 0, 0.62, 0));
  torso.add(at(P(box(0.28, 0.16, 0.04, 0.03), metal2, false), 0, 0.64, 0.23));
  const chest = new THREE.MeshBasicMaterial({ color: o.glow });
  torso.add(at(new THREE.Mesh(geo.sphere(0.035, 12, 8), chest), 0.07, 0.64, 0.255));
  torso.add(at(P(geo.cylinder(0.08, 0.1, 0.1), metal2), 0, 0.9, 0));

  const arms: { g: THREE.Group; side: number }[] = [];
  for (const side of [-1, 1]) {
    const g = at(new THREE.Group(), side * 0.38, 0.8, 0);
    g.add(at(P(geo.capsule(0.07, 0.22), metal2), 0, -0.19, 0));
    g.add(at(P(geo.sphere(0.085, 14, 10), metal3), 0, -0.37, 0));
    torso.add(g);
    arms.push({ g, side });
  }

  const head = at(new THREE.Group(), 0, 1.15, 0);
  torso.add(head);
  head.add(P(box(0.84, 0.64, 0.62, 0.15), o.metal));
  head.add(at(P(box(0.66, 0.42, 0.06, 0.06), o.screen, false), 0, 0, 0.3));
  for (const s of [-1, 1]) {
    const bolt = at(P(geo.cylinder(0.08, 0.08, 0.1), metal2), s * 0.46, 0, 0);
    bolt.rotation.z = Math.PI / 2;
    head.add(bolt);
  }
  head.add(at(P(geo.cylinder(0.018, 0.018, 0.24), metal3), 0, 0.42, 0));
  const lamp = new THREE.MeshBasicMaterial({ color: "#ff6b6b" });
  head.add(at(new THREE.Mesh(geo.sphere(0.065, 14, 10), lamp), 0, 0.56, 0));
  const fc = face({ spacing: 0.15, size: 0.07, eye: o.glow, glow: true, y: 0.02, z: 0.34 });
  head.add(scaled(fc.root, 1, 1, 1));
  const red = new THREE.Color("#ff6b6b");
  const glow = new THREE.Color(o.glow);

  return {
    root,
    apply(p: Params, ph: Phases) {
      const sw = Math.sin(ph.walk);
      const hop = p.bounce * 0.2 * Math.abs(Math.sin(ph.bounce));
      pose.position.y = p.bob * Math.abs(sw) + hop - 0.14 * p.sit - 0.22 * p.lie;
      torso.rotation.z = p.swing * sw * 0.06;
      legs.forEach((l, i) => {
        l.rotation.x = p.swing * Math.sin(ph.walk + i * Math.PI) - 1.3 * p.sit - 1.4 * p.lie - 0.5 * p.tuck;
        l.rotation.z = (i ? 1 : -1) * 0.4 * p.spread;
      });
      for (const a of arms) {
        const wave = p.happy * (1.2 + Math.sin(ph.t * 12 + a.side) * 0.4);
        a.g.rotation.x = -p.swing * Math.sin(ph.walk + (a.side > 0 ? 0 : Math.PI)) * 0.8 - 0.4 * p.hang;
        a.g.rotation.z = a.side * (0.12 + wave + 0.9 * p.spread + 0.5 * p.tuck);
      }
      head.rotation.x = 0.35 * p.lie + 0.3 * p.sad;
      head.rotation.y = (1 - p.lie) * (1 - p.swing) * Math.sin(ph.t * 0.6) * 0.3;
      head.rotation.z = p.happy * Math.sin(ph.bounce * 0.5) * 0.12;
      lamp.color.copy(Math.floor(ph.t * 2) % 2 ? glow : red);
      chest.color.copy(Math.floor(ph.t * 3) % 2 ? glow : red);
      fc.set(Math.max(ph.open, p.lie > 0.5 ? 0.12 : 0), p.happy, 0, p.wide);
    },
  };
}
