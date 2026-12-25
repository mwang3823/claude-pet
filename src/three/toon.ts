import * as THREE from "three";

const OUTLINE = 0.028;

let gradient: THREE.DataTexture | null = null;
function gradientMap() {
  if (!gradient) {
    const data = new Uint8Array([120, 120, 120, 255, 196, 196, 196, 255, 255, 255, 255, 255]);
    gradient = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
    gradient.minFilter = THREE.NearestFilter;
    gradient.magFilter = THREE.NearestFilter;
    gradient.needsUpdate = true;
  }
  return gradient;
}

const mats = new Map<string, THREE.Material>();

export function toonMat(color: string): THREE.MeshToonMaterial {
  const key = `toon:${color}`;
  let m = mats.get(key) as THREE.MeshToonMaterial | undefined;
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap: gradientMap() });
    mats.set(key, m);
  }
  return m;
}

export function flatMat(color: string, opacity = 1): THREE.MeshBasicMaterial {
  const key = `flat:${color}:${opacity}`;
  let m = mats.get(key) as THREE.MeshBasicMaterial | undefined;
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
    mats.set(key, m);
  }
  return m;
}

function outlineMat(color: string) {
  const key = `line:${color}`;
  let m = mats.get(key) as THREE.MeshBasicMaterial | undefined;
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
    mats.set(key, m);
  }
  return m;
}

export interface PartOpts {
  outline?: string | false;
  flat?: boolean;
  opacity?: number;
}

export function part(geo: THREE.BufferGeometry, color: string, opts: PartOpts = {}): THREE.Mesh {
  const mat = opts.flat || opts.opacity !== undefined ? flatMat(color, opts.opacity ?? 1) : toonMat(color);
  const mesh = new THREE.Mesh(geo, mat);
  if (opts.outline !== false) {
    geo.computeBoundingSphere();
    const r = geo.boundingSphere?.radius ?? 1;
    const hull = new THREE.Mesh(geo, outlineMat(opts.outline ?? "#2a1f33"));
    hull.scale.setScalar(1 + OUTLINE / r);
    hull.renderOrder = -1;
    mesh.add(hull);
  }
  return mesh;
}

export const geo = {
  sphere: (r: number, w = 28, h = 20) => new THREE.SphereGeometry(r, w, h),
  capsule: (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 6, 16),
  cone: (r: number, h: number, seg = 16) => new THREE.ConeGeometry(r, h, seg),
  cylinder: (rt: number, rb: number, h: number) => new THREE.CylinderGeometry(rt, rb, h, 24),
  torus: (r: number, tube: number, arc = Math.PI * 2) => new THREE.TorusGeometry(r, tube, 10, 28, arc),
};

export function at<T extends THREE.Object3D>(obj: T, x: number, y: number, z: number): T {
  obj.position.set(x, y, z);
  return obj;
}

export function scaled<T extends THREE.Object3D>(obj: T, x: number, y: number, z: number): T {
  obj.scale.set(x, y, z);
  return obj;
}

export function group(...children: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  if (children.length) g.add(...children);
  return g;
}

export interface Face {
  root: THREE.Group;
  set(open: number, happy: number, blush: number, wide: number): void;
}

export interface FaceOpts {
  spacing: number;
  size: number;
  eye?: string;
  pupil?: string;
  y?: number;
  z: number;
  blushX?: number;
  glow?: boolean;
}

export function face(o: FaceOpts): Face {
  const root = new THREE.Group();
  const y = o.y ?? 0;
  const eyes: THREE.Group[] = [];
  const arcs: THREE.Mesh[] = [];
  const blushes: THREE.Mesh[] = [];
  const pupilColor = o.pupil ?? "#1d1626";
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    const base = o.eye ?? pupilColor;
    const ball = new THREE.Mesh(geo.sphere(o.size, 20, 14), o.glow ? flatMat(base) : toonMat(base));
    scaled(ball, 1, 1.25, 0.55);
    eye.add(ball);
    if (o.eye && !o.glow) {
      const pupil = new THREE.Mesh(geo.sphere(o.size * 0.55, 16, 12), toonMat(pupilColor));
      scaled(at(pupil, 0, 0, o.size * 0.35), 0.8, 1.3, 0.5);
      eye.add(pupil);
    }
    const shine = new THREE.Mesh(geo.sphere(o.size * 0.32, 10, 8), flatMat("#ffffff"));
    at(shine, o.size * 0.32, o.size * 0.42, o.size * 0.5);
    eye.add(shine);
    at(eye, side * o.spacing, y, o.z);
    root.add(eye);
    eyes.push(eye);

    const arc = new THREE.Mesh(geo.torus(o.size * 0.75, o.size * 0.22, Math.PI), o.glow ? flatMat(base) : toonMat(pupilColor));
    at(arc, side * o.spacing, y - o.size * 0.2, o.z + o.size * 0.2);
    arc.visible = false;
    root.add(arc);
    arcs.push(arc);

    if (o.blushX !== undefined) {
      const b = new THREE.Mesh(geo.sphere(o.size * 0.85, 14, 10), flatMat("#ff8fa8", 0.75));
      scaled(at(b, side * o.blushX, y - o.size * 1.6, o.z - o.size * 0.3), 1.4, 0.65, 0.35);
      root.add(b);
      blushes.push(b);
    }
  }
  return {
    root,
    set(open, happy, blush, wide) {
      const showArc = happy > 0.5;
      const s = 1 + wide * 0.25;
      for (const e of eyes) {
        e.visible = !showArc;
        e.scale.set(s, Math.max(0.1, open) * s, s);
      }
      for (const a of arcs) a.visible = showArc;
      for (const b of blushes) {
        b.visible = blush > 0.05;
        b.scale.set(1.4 * blush, 0.65 * blush, 0.35);
      }
    },
  };
}
