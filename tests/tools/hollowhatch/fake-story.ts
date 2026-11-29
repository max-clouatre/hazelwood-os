// A stand-in for Hollowhatch's StoryStage so the game runs in Node (jsdom) without WebGL. It is the real StoryStage
// (real camera, framing and quality steps) given a renderer that draws nothing; render() counts the meshes it would draw.
import * as THREE from "three";
import type * as T from "three";
import { StoryStage as Real } from "../../../app/src/activities/hollowhatch/story";
export { STORY_SCALES, STORY_QUALITY_NAMES } from "../../../app/src/activities/hollowhatch/story";
class NoRenderer {
  info = { autoReset: true, reset() { this.render.calls = 0; }, render: { calls: 0 } };
  setPixelRatio() {} setSize() {} setRenderTarget() {} render() {} dispose() {} forceContextLoss() {}
}
export class StoryStage extends Real {
  constructor(_T: unknown, canvas: HTMLCanvasElement, w: number, h: number, opts: { level?: number } = {}) {
    super({ ...THREE, WebGLRenderer: NoRenderer } as unknown as typeof THREE, canvas, w, h, opts);
  }
  render() { let n = 0; this.scene.traverseVisible((o) => { if ((o as T.Mesh).isMesh) n++; }); (this.renderer.info.render as { calls: number }).calls = n; }
}
