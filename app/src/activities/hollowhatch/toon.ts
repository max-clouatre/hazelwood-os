// Storybook look for Hollowhatch: three-band toon light and a dark ink outline round every shape.
// The outline is the "inverted hull" trick: each mesh gets a twin drawn from its back faces, pushed out a little in world
// space, so only a thin rim shows behind the real mesh. The push follows smoothed normals (aHull), so boxes and cylinders
// get unbroken lines at their hard edges. Pure three.js objects, nothing here touches the renderer.
import type * as T from "three";
import type { TH } from "../../wilds/pixel/engine";

export const INK = "#26301f";

/** Three tones of light (shadow, mid, lit), sampled without blending so the bands stay crisp. */
export function toonGradient(THREE: TH): T.DataTexture {
  const steps = [95, 175, 255]; const data = new Uint8Array(steps.length * 4);
  steps.forEach((v, i) => { data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v; data[i * 4 + 3] = 255; });
  const t = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}

/** Give a geometry an `aHull` attribute: at each corner, the average of the face normals that meet there. */
export function hullNormals(THREE: TH, geo: T.BufferGeometry): T.BufferAttribute {
  const have = geo.getAttribute("aHull") as T.BufferAttribute | undefined; if (have) return have;
  const pos = geo.getAttribute("position"); const idx = geo.getIndex(); const n = pos.count;
  const key = (i: number) => `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
  const keys: string[] = new Array(n); const sums = new Map<string, [number, number, number]>();
  for (let i = 0; i < n; i++) { keys[i] = key(i); if (!sums.has(keys[i])) sums.set(keys[i], [0, 0, 0]); }
  const tris = idx ? idx.count / 3 : n / 3; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
  for (let t = 0; t < tris; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
    e1.subVectors(b, a); e2.subVectors(c, a); fn.crossVectors(e1, e2); const l = fn.length(); if (!(l > 1e-12)) continue; fn.divideScalar(l);
    // weight each corner by its angle, so a quad counts the same however it is split into triangles
    const corners: [number, T.Vector3, T.Vector3, T.Vector3][] = [[i0, a, b, c], [i1, b, c, a], [i2, c, a, b]];
    for (const [i, p, q, r] of corners) { e1.subVectors(q, p).normalize(); e2.subVectors(r, p).normalize(); const w = Math.acos(Math.max(-1, Math.min(1, e1.dot(e2)))); const s = sums.get(keys[i])!; s[0] += fn.x * w; s[1] += fn.y * w; s[2] += fn.z * w; }
  }
  const out = new Float32Array(n * 3); const nrm = geo.getAttribute("normal");
  for (let i = 0; i < n; i++) {
    const s = sums.get(keys[i])!; let l = Math.hypot(s[0], s[1], s[2]);
    let x = s[0], y = s[1], z = s[2];
    if (!(l > 1e-6)) { if (nrm) { x = nrm.getX(i); y = nrm.getY(i); z = nrm.getZ(i); } else { x = pos.getX(i); y = pos.getY(i); z = pos.getZ(i); } l = Math.hypot(x, y, z) || 1; }
    out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l;
  }
  const attr = new THREE.BufferAttribute(out, 3); geo.setAttribute("aHull", attr); return attr;
}

const VERT = `
attribute vec3 aHull;
uniform float uThick;
void main() {
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix;
  #endif
  vec4 wp = m * vec4(position, 1.0);
  vec3 c0 = m[0].xyz, c1 = m[1].xyz, c2 = m[2].xyz;
  // normals under a scaled matrix: divide each axis by its squared length (inverse transpose for rotate-and-scale matrices)
  vec3 n = aHull.x * c0 / max(dot(c0, c0), 1e-8) + aHull.y * c1 / max(dot(c1, c1), 1e-8) + aHull.z * c2 / max(dot(c2, c2), 1e-8);
  float l = length(n);
  if (l > 1e-6) wp.xyz += n / l * uThick;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const FRAG = `uniform vec3 uInk; void main() { gl_FragColor = vec4(uInk, 1.0); }`;

export interface Ink {
  material: T.ShaderMaterial;
  /** Outline every mesh under `root` (skips ones marked userData.noInk, transparent ones and outlines themselves). */
  add(root: T.Object3D): void;
  /** Outline thickness in world units. */
  setThickness(t: number): void;
  dispose(): void;
}

export function makeInk(THREE: TH, hex = INK): Ink {
  const material = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide,
    uniforms: { uThick: { value: 0.03 }, uInk: { value: new THREE.Color(hex) } },
  });
  const noRay = () => {};
  const add = (root: T.Object3D) => {
    const list: T.Mesh[] = [];
    root.traverse((o) => {
      const m = o as T.Mesh; if (!m.isMesh || m.userData.hull || m.userData.inked || m.userData.noInk) return;
      const mm = m.material as T.Material; if (Array.isArray(mm) || mm.transparent) return; list.push(m);
    });
    for (const m of list) {
      hullNormals(THREE, m.geometry); m.userData.inked = true;
      let hull: T.Mesh;
      if ((m as T.InstancedMesh).isInstancedMesh) {
        const im = m as T.InstancedMesh; const h = new THREE.InstancedMesh(m.geometry, material, im.count);
        h.instanceMatrix = im.instanceMatrix; h.frustumCulled = im.frustumCulled; hull = h;
      } else hull = new THREE.Mesh(m.geometry, material);
      hull.userData.hull = true; hull.raycast = noRay; hull.renderOrder = -1; m.add(hull);
    }
  };
  return { material, add, setThickness: (t) => { material.uniforms.uThick.value = t; }, dispose: () => material.dispose() };
}
