// Storybook stage for Hollowhatch: draws straight to the canvas (no pixel post pass), with smooth edges, and steps its own
// resolution down when the tablet can't keep up. Same camera calls as the pixel Stage, so the scene code barely changes.
import type * as T from "three";
import type { TH } from "../../wilds/pixel/engine";

/** Render scale per quality level, as a share of the canvas's CSS size: Sharp, Standard, Light, Featherweight. */
export const STORY_SCALES = [1, 0.8, 0.65, 0.5];
export const STORY_QUALITY_NAMES = ["Sharp", "Standard", "Light", "Featherweight"];
const DROP_BELOW = 24;   // average fps over a window below this steps down one level
const WINDOW_SEC = 2.5;  // how long each average runs
const SETTLE_SEC = 2;    // ignore the first moments (shaders compiling) and the moments after each change

export class StoryStage {
  renderer: T.WebGLRenderer; scene: T.Scene; camera: T.OrthographicCamera;
  w = 1; h = 1; cssW = 1; cssH = 1; halfH = 3.4; level: number;
  private win = 0; private frames = 0; private settle = SETTLE_SEC; private lastT = 0;
  constructor(THREE: TH, public canvas: HTMLCanvasElement, cssW: number, cssH: number, opts: { level?: number } = {}) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "low-power", stencil: false });
    this.renderer.setPixelRatio(1);
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 90);
    this.level = opts.level ?? (Math.max(cssW, cssH) > 1100 ? 1 : 0);
    this.resize(cssW, cssH);
  }
  resize(cssW: number, cssH: number) {
    this.cssW = Math.max(8, cssW); this.cssH = Math.max(8, cssH);
    const s = STORY_SCALES[this.level] ?? 1;
    this.w = Math.max(8, Math.floor(this.cssW * s)); this.h = Math.max(8, Math.floor(this.cssH * s));
    this.renderer.setSize(this.w, this.h, false);
    this.frame(this.halfH);
  }
  frame(halfH: number) {
    this.halfH = halfH; const a = this.w / this.h, c = this.camera;
    c.left = -halfH * a; c.right = halfH * a; c.top = halfH; c.bottom = -halfH; c.updateProjectionMatrix();
  }
  orbit(yaw: number, tx = 0, ty = -0.1, tz = 0, elev = 0.52, dist = 40) {
    const c = this.camera;
    c.position.set(tx + Math.sin(yaw) * Math.cos(elev) * dist, ty + Math.sin(elev) * dist, tz + Math.cos(yaw) * Math.cos(elev) * dist);
    c.lookAt(tx, ty, tz); c.updateMatrixWorld();
  }
  /** Call once per drawn frame with the frame's clock time in ms. Returns true when the quality just stepped down (re-fit the camera). */
  tick(nowMs: number): boolean {
    const dt = this.lastT ? (nowMs - this.lastT) / 1000 : 0; this.lastT = nowMs;
    if (dt > 1) { this.win = 0; this.frames = 0; this.settle = SETTLE_SEC; return false; } // paused or hidden: start over
    if (this.settle > 0) { this.settle -= dt; return false; }
    this.win += dt; this.frames++;
    if (this.win < WINDOW_SEC) return false;
    const fps = this.frames / this.win; this.win = 0; this.frames = 0;
    if (fps < DROP_BELOW && this.level < STORY_SCALES.length - 1) { this.level++; this.settle = SETTLE_SEC; this.resize(this.cssW, this.cssH); return true; }
    return false;
  }
  render() { this.renderer.setRenderTarget(null); this.renderer.render(this.scene, this.camera); }
  dispose() { this.renderer.dispose(); this.renderer.forceContextLoss(); }
}
