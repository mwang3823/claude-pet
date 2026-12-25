import * as THREE from "three";
import type { Animator } from "./animator";

const HALF = 1.2;
const GROUND_NDC = -0.9;

function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, "rgba(20,12,30,0.9)");
  grad.addColorStop(0.55, "rgba(20,12,30,0.45)");
  grad.addColorStop(1, "rgba(20,12,30,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, 0.1, 50);
  private slot = new THREE.Group();
  private shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

  constructor(canvas?: HTMLCanvasElement, antialias = true) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias, premultipliedAlpha: true, powerPreference: "low-power" });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene.add(new THREE.AmbientLight("#ffffff", 1.15));
    const key = new THREE.DirectionalLight("#fff4e6", 2.1);
    key.position.set(2.5, 5, 6);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight("#b9a8ff", 0.7);
    rim.position.set(-4, 2, -3);
    this.scene.add(rim);

    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.4 }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.002;
    this.scene.add(this.shadow, this.slot);

    this.camera.position.set(0, 2.4, 9);
    this.camera.lookAt(0, 0.85, 0);
    this.camera.updateMatrixWorld();
    const ground = new THREE.Vector3(0, 0, 0).project(this.camera);
    const shift = (ground.y - GROUND_NDC) * HALF;
    this.camera.top += shift;
    this.camera.bottom += shift;
    this.camera.updateProjectionMatrix();
  }

  setSize(px: number, dpr: number) {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(px, px, false);
  }

  setViewSize(w: number, h: number, dpr: number) {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
  }

  clearAll() {
    this.renderer.setScissorTest(false);
    this.renderer.clear();
  }

  renderAt(a: Animator, x: number, y: number, size: number, viewH: number) {
    const r = this.renderer;
    r.setViewport(x, viewH - y - size, size, size);
    r.setScissorTest(false);
    r.autoClear = false;
    r.clearDepth();
    this.render(a);
    r.autoClear = true;
  }

  render(a: Animator) {
    if (this.slot.children[0] !== a.rig.root) {
      this.slot.clear();
      this.slot.add(a.rig.root);
    }
    const p = a.p;
    const f = a.facing < 0 ? -1 : 1;
    this.slot.rotation.z = f * p.climb * 1.4;
    this.slot.position.set(f * p.climb * 0.62, p.climb * 0.72, 0);
    const sq = p.squash * 0.14;
    this.slot.scale.set(1 + sq, 1 - sq, 1 + sq);
    const lift = p.bounce * Math.abs(Math.sin(a.ph.bounce));
    this.shadow.material.opacity = 0.42 * p.ground * (1 - 0.45 * lift);
    this.shadow.scale.setScalar(1 - 0.3 * lift);
    this.renderer.render(this.scene, this.camera);
  }
}
