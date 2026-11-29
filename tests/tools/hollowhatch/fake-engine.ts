// A stand-in for wilds/pixel/engine.ts so Hollowhatch can be played in Node (jsdom) without WebGL.
// Same API as Stage; the camera and scene are real three.js objects, only drawing is skipped.
import * as THREE from "three";
import type * as T from "three";
export type TH = typeof import("three");
export interface PostOpts { palette: boolean; outline: boolean; dither: boolean }
export const DEFAULT_POST: PostOpts = { palette: true, outline: true, dither: true };
export const INK_HEX = "#2b2540";
export const toonMap = () => null;
export class Stage {
  scene: T.Scene; camera: T.OrthographicCamera; w = 1; h = 1; halfH = 6.1; post: PostOpts; snap = { value: new THREE.Vector2(1, 1) };
  renderer = { info: { autoReset: true, reset() { this.render.calls = 0; }, render: { calls: 0 } }, dispose() {}, forceContextLoss() {} };
  constructor(_T: TH, public canvas: HTMLCanvasElement, w: number, h: number, post: PostOpts) { this.scene = new THREE.Scene(); this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 90); this.post = post; this.resize(w, h); }
  resize(w: number, h: number) { this.w = Math.max(8, Math.floor(w)); this.h = Math.max(8, Math.floor(h)); this.frame(this.halfH); }
  frame(halfH: number) { this.halfH = halfH; const a = this.w / this.h, c = this.camera; const hh = a < 1 ? Math.max(halfH, 7.4 / a) : halfH; c.left = -hh * a; c.right = hh * a; c.top = hh; c.bottom = -hh; c.updateProjectionMatrix(); }
  orbit(yaw: number, tx = 0, ty = -0.1, tz = 0, elev = 0.52, dist = 40) { const c = this.camera; c.position.set(tx + Math.sin(yaw) * Math.cos(elev) * dist, ty + Math.sin(elev) * dist, tz + Math.cos(yaw) * Math.cos(elev) * dist); c.lookAt(tx, ty, tz); c.updateMatrixWorld(); }
  render() { let n = 0; this.scene.traverseVisible((o) => { if ((o as T.Mesh).isMesh) n++; }); this.renderer.info.render.calls = n; }
  ps1<M extends T.Material>(m: M): M { return m; }
  dispose() {}
}
