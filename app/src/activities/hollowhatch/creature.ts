// A hatchling as a soft storybook mesh, built in code from its CreatureSpec. The body is a sphere pushed out by six squish handles;
// parts sit on the body's surface at a direction, so reshaping the body keeps every part stuck on.
import type * as T from "three";
import type { TH } from "../../wilds/pixel/engine";
import { colorOf, HOLLOWHATCH_TUNING, partById } from "./data";
import type { CreatureSpec, Handle, Move, PlacedPart } from "./data";

type V3 = [number, number, number];
type Radii = Record<Handle, number>;
const INK = "#2b2540";

/** Where the body surface is in a direction (a unit vector on the undeformed sphere). */
export function surfaceAt(r: Radii, d: V3): V3 {
  const [x, y, z] = d;
  const belly = 1 + (r.belly - 1) * Math.max(0, -y) * Math.max(0, z) * 2; // the tummy handle pushes the lower front out
  return [x * r.side, y * (y > 0 ? r.top : r.bottom) * belly, z * (z > 0 ? r.front : r.back) * belly];
}
/** Outward normal of the body at a direction (ellipsoid normal for that octant). */
export function normalAt(r: Radii, d: V3): V3 {
  const a = r.side, b = d[1] > 0 ? r.top : r.bottom, c = d[2] > 0 ? r.front : r.back;
  const n: V3 = [d[0] / a, d[1] / b, d[2] / c]; const l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l];
}
/** The inverse: a point on the body (local space) back to a direction on the undeformed sphere. */
export function dirOf(r: Radii, p: V3): V3 {
  const v: V3 = [p[0] / r.side, p[1] / (p[1] > 0 ? r.top : r.bottom), p[2] / (p[2] > 0 ? r.front : r.back)]; const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l];
}
const SPOTS: V3[] = [[0.6, 0.6, 0.5], [-0.6, 0.6, 0.5], [0, 0.85, -0.5], [0.85, 0.1, -0.5], [-0.85, 0.1, -0.5], [0.3, 0.3, -0.9], [-0.35, 0.25, -0.9], [0.9, 0.35, 0.2], [-0.9, 0.35, 0.2], [0, 0.98, 0.15]].map((v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l] as V3; });

export interface Hatchling {
  group: T.Group;          // move and turn this
  body: T.Mesh;            // for raycasts in the Hatchery
  partMeshes: T.Object3D[]; // each part's group; userData.idx = its index in spec.parts
  height: number;          // top of the head above the ground, in world units (scaled)
  update(dt: number, walking: boolean): void;
  perform(m: Move | "happy" | "swim"): void;
  busy(): boolean;
  setSwim(on: boolean): void;
  setLift(y: number): void;
  dispose(): void;
}

/** Build a hatchling. `mat(hex)` gives a cached toon material for a colour. */
export function buildHatchling(THREE: TH, spec: CreatureSpec, mat: (hex: string, vc?: boolean) => T.Material): Hatchling {
  const { Group, Mesh, SphereGeometry, BoxGeometry, ConeGeometry, CylinderGeometry, TorusGeometry, Matrix4, Quaternion, Vector3, BufferAttribute } = THREE;
  const r = spec.body.radii; const col = colorOf(spec.body.color);
  const group = new Group(); const pivot = new Group(); group.add(pivot); // pivot carries squash and dance moves
  const S = HOLLOWHATCH_TUNING.sizeScale[spec.size] ?? 1;
  // ---- body: a low-poly sphere, deformed, with face colours for the pattern
  const geo = new SphereGeometry(1, 22, 16).toNonIndexed(); const pos = geo.attributes.position; const n = pos.count;
  const colors = new Float32Array(n * 3); const base = new THREE.Color(col.hex), acc = new THREE.Color(spec.body.pattern === "stars" ? "#fff3a6" : col.accent), tmp = new THREE.Color();
  for (let f = 0; f < n; f += 3) {
    const c: V3 = [0, 0, 0];
    for (let k = 0; k < 3; k++) { c[0] += pos.getX(f + k); c[1] += pos.getY(f + k); c[2] += pos.getZ(f + k); }
    const l = Math.hypot(c[0], c[1], c[2]) || 1; c[0] /= l; c[1] /= l; c[2] /= l;
    let on = false;
    if (spec.body.pattern === "spots") on = SPOTS.some((s) => s[0] * c[0] + s[1] * c[1] + s[2] * c[2] > 0.93);
    if (spec.body.pattern === "stars") on = SPOTS.some((s, i) => i % 2 === 0 && s[0] * c[0] + s[1] * c[1] + s[2] * c[2] > 0.965);
    if (spec.body.pattern === "stripes") on = c[1] > -0.55 && Math.floor((c[2] + 1) * 3.2) % 2 === 0;
    const belly = c[1] < -0.35 && c[2] > 0.1; // a lighter tummy
    tmp.copy(on ? acc : base); if (belly && !on) tmp.lerp(new THREE.Color("#ffffff"), 0.35);
    for (let k = 0; k < 3; k++) { colors[(f + k) * 3] = tmp.r; colors[(f + k) * 3 + 1] = tmp.g; colors[(f + k) * 3 + 2] = tmp.b; }
  }
  const nrm = geo.attributes.normal;
  for (let i = 0; i < n; i++) { const d: V3 = [pos.getX(i), pos.getY(i), pos.getZ(i)]; const p = surfaceAt(r, d); pos.setXYZ(i, p[0], p[1], p[2]); const q = normalAt(r, d); nrm.setXYZ(i, q[0], q[1], q[2]); }
  geo.setAttribute("color", new BufferAttribute(colors, 3)); nrm.needsUpdate = true; // smooth normals from the shape itself, so the toon light bands softly
  const body = new Mesh(geo, mat("#ffffff", true)); pivot.add(body);

  // ---- parts
  const geos: T.BufferGeometry[] = [geo];
  const g = <G extends T.BufferGeometry>(x: G) => { geos.push(x); return x; };
  const part = (geo2: T.BufferGeometry, hex: string, x: number, y: number, z: number, parent: T.Object3D) => { const m = new Mesh(g(geo2), mat(hex)); m.position.set(x, y, z); parent.add(m); return m; };
  const dark = new THREE.Color(col.hex).multiplyScalar(0.72).getStyle(); const accent = col.accent;
  let legLift = 0; // legs and feet raise the body off the ground
  const partMeshes: T.Object3D[] = []; const legs: T.Object3D[] = []; const ears: T.Object3D[] = []; const fins: T.Object3D[] = [];
  const up = new Vector3(0, 1, 0), m4 = new Matrix4(), q = new Quaternion(), zero = new Vector3();
  const place = (pp: PlacedPart, idx: number, mirror: boolean) => {
    const def = partById(pp.id); if (!def) return;
    const d: V3 = mirror ? [-pp.dir[0], pp.dir[1], pp.dir[2]] : pp.dir; const s = pp.scale; const sx = d[0] < 0 ? -1 : 1;
    const p = surfaceAt(r, d); const nn = normalAt(r, d);
    const pg = new Group(); pg.position.set(p[0], p[1], p[2]); pg.userData.idx = idx; pivot.add(pg); partMeshes.push(pg);
    const face = () => { m4.lookAt(new Vector3(nn[0], nn[1], nn[2]), zero, up); q.setFromRotationMatrix(m4); pg.quaternion.copy(q); }; // local +z points out of the body
    switch (def.id) {
      case "eye-round": face(); part(new SphereGeometry(0.2 * s, 10, 8), "#ffffff", 0, 0, 0.04, pg); part(new SphereGeometry(0.11 * s, 9, 6), INK, 0, -0.01, 0.15 * s, pg); part(new BoxGeometry(0.05 * s, 0.05 * s, 0.05 * s), "#ffffff", 0.04 * s, 0.05 * s, 0.24 * s, pg); break;
      case "eye-sleepy": face(); part(new SphereGeometry(0.19 * s, 10, 8), "#ffffff", 0, 0, 0.03, pg).scale.set(1, 0.75, 1); part(new SphereGeometry(0.1 * s, 9, 6), INK, 0, -0.04 * s, 0.14 * s, pg); part(new BoxGeometry(0.42 * s, 0.13 * s, 0.3 * s), dark, 0, 0.1 * s, 0.06, pg); break;
      case "eye-sparkle": face(); part(new SphereGeometry(0.22 * s, 10, 8), "#ffffff", 0, 0, 0.04, pg); part(new SphereGeometry(0.14 * s, 9, 8), "#3a2f7a", 0, -0.02, 0.14 * s, pg); part(new BoxGeometry(0.07 * s, 0.07 * s, 0.05 * s), "#ffffff", 0.05 * s, 0.06 * s, 0.27 * s, pg); part(new BoxGeometry(0.04 * s, 0.04 * s, 0.04 * s), "#ffffff", -0.05 * s, -0.06 * s, 0.27 * s, pg); break;
      case "mouth-smile": { face(); const t = part(new TorusGeometry(0.17 * s, 0.045 * s, 3, 7, Math.PI), INK, 0, 0.03, 0.02, pg); t.rotation.z = Math.PI; break; }
      case "mouth-beak": { face(); const c = part(new ConeGeometry(0.15 * s, 0.34 * s, 4), "#f5a623", 0, 0, 0.14 * s, pg); c.rotation.x = Math.PI / 2; break; }
      case "mouth-teeth": face(); part(new BoxGeometry(0.3 * s, 0.07 * s, 0.06), INK, 0, 0.04, 0.02, pg); part(new BoxGeometry(0.08 * s, 0.12 * s, 0.05), "#ffffff", -0.045 * s, -0.04 * s, 0.04, pg); part(new BoxGeometry(0.08 * s, 0.12 * s, 0.05), "#ffffff", 0.045 * s, -0.04 * s, 0.04, pg); break;
      case "ear-round": { const e = new Group(); pg.add(e); ears.push(e); e.rotation.z = -sx * 0.35; part(new SphereGeometry(0.26 * s, 10, 8), col.hex, 0, 0.12 * s, 0, e).scale.set(1, 1, 0.45); part(new SphereGeometry(0.15 * s, 9, 6), "#ffc2d4", 0, 0.12 * s, 0.07 * s, e).scale.set(1, 1, 0.4); break; }
      case "ear-long": { const e = new Group(); pg.add(e); ears.push(e); e.rotation.z = -sx * 0.22; part(new SphereGeometry(1, 9, 8), col.hex, 0, 0.42 * s, 0, e).scale.set(0.13 * s, 0.48 * s, 0.07 * s); part(new SphereGeometry(1, 8, 6), "#ffc2d4", 0, 0.42 * s, 0.04 * s, e).scale.set(0.07 * s, 0.36 * s, 0.04 * s); break; }
      case "ear-feeler": { const e = new Group(); pg.add(e); ears.push(e); e.rotation.z = -sx * 0.3; part(new CylinderGeometry(0.025 * s, 0.03 * s, 0.5 * s, 4), INK, 0, 0.25 * s, 0, e); part(new SphereGeometry(0.09 * s, 9, 6), accent, 0, 0.52 * s, 0, e); break; }
      case "feet-stubby": legLift = Math.max(legLift, 0.08 * s); part(new BoxGeometry(0.3 * s, 0.14 * s, 0.38 * s), dark, 0, -0.04 * s, 0.06 * s, pg); legs.push(pg); break;
      case "feet-hoppy": legLift = Math.max(legLift, 0.1 * s); part(new SphereGeometry(1, 9, 6), dark, 0, -0.05 * s, 0.14 * s, pg).scale.set(0.17 * s, 0.09 * s, 0.34 * s); legs.push(pg); break;
      case "legs-long": { legLift = Math.max(legLift, 0.62 * s); const L = new Group(); pg.add(L); legs.push(L); part(new CylinderGeometry(0.07 * s, 0.06 * s, 0.7 * s, 5), dark, 0, -0.35 * s, 0, L); part(new BoxGeometry(0.22 * s, 0.09 * s, 0.3 * s), dark, 0, -0.7 * s, 0.05 * s, L); break; }
      case "fin-side": { face(); const f = new Group(); pg.add(f); fins.push(f); const c = part(new ConeGeometry(0.24 * s, 0.5 * s, 3), accent, 0, 0, 0.2 * s, f); c.rotation.x = Math.PI / 2; c.scale.set(1, 1, 0.3); break; }
      case "fin-back": { face(); const f = new Group(); pg.add(f); fins.push(f); const c = part(new ConeGeometry(0.28 * s, 0.5 * s, 3), accent, 0, 0, 0.2 * s, f); c.rotation.x = Math.PI / 2; c.scale.set(0.3, 1, 1); break; }
      case "fin-tail": { face(); const f = new Group(); pg.add(f); fins.push(f); const c = part(new ConeGeometry(0.3 * s, 0.45 * s, 3), accent, 0, 0, 0.18 * s, f); c.rotation.x = -Math.PI / 2; c.scale.set(1, 0.25, 1); break; }
    }
  };
  spec.parts.forEach((pp, i) => { place(pp, i, false); const def = partById(pp.id); if (def?.pair) place(pp, i, true); });
  // ground the hatchling: its lowest point sits on y = 0
  const lowest = r.bottom * (1 + Math.max(0, r.belly - 1) * 0.5);
  pivot.position.y = lowest + legLift; group.scale.setScalar(S);
  const height = (lowest + legLift + r.top + 0.3) * S;

  // ---- motion: bob and squash while walking, little dance moves, swimming low in the water
  let t = 0, walk = 0, move: { k: Move | "happy" | "swim"; t: number; dur: number } | null = null, swim = false, lift = 0;
  const baseY = pivot.position.y;
  return {
    group, body, partMeshes, height,
    update(dt, walking) {
      t += dt; if (walking) walk += dt * 10;
      let y = baseY + lift, sq = 1 + Math.sin(t * 2.4) * 0.02, rz = 0, ry = 0;
      if (walking) { y += Math.abs(Math.sin(walk)) * 0.12; sq = 1 - Math.abs(Math.sin(walk)) * 0.06; rz = Math.sin(walk) * 0.06; }
      if (move) {
        move.t += dt; const k = Math.min(1, move.t / move.dur);
        if (move.k === "hop" || move.k === "happy") y += Math.sin(k * Math.PI * (move.k === "happy" ? 3 : 1)) * (move.k === "hop" ? 0.9 : 0.35);
        if (move.k === "spin") ry = k * Math.PI * 2;
        if (move.k === "wiggle") rz = Math.sin(k * Math.PI * 6) * 0.35;
        if (k >= 1) move = null;
      }
      if (swim) y -= baseY * 0.7 + 0.1;
      pivot.position.y += (y - pivot.position.y) * Math.min(1, dt * 18); pivot.scale.y = sq; pivot.rotation.z = rz; pivot.rotation.y = ry;
      legs.forEach((l, i) => { l.rotation.x = walking ? Math.sin(walk + (i % 2) * Math.PI) * 0.5 : 0; });
      ears.forEach((e, i) => { e.rotation.x = Math.sin(t * 3 + i) * 0.08; });
      fins.forEach((f, i) => { f.rotation.y = Math.sin(t * (swim ? 9 : 2.5) + i) * (swim ? 0.5 : 0.15); });
    },
    perform(k) { move = { k, t: 0, dur: k === "spin" ? 0.8 : k === "happy" ? 1.0 : 0.7 }; },
    busy: () => !!move,
    setSwim(on) { swim = on; },
    setLift(v) { lift = v; },
    dispose() { geos.forEach((x) => x.dispose()); },
  };
}

/** A critter friend in Dewdrop Hollow, built from boxes and spheres. */
export interface CritterMesh { group: T.Group; update(dt: number): void; perform(m: Move | "happy" | "note"): void; busy(): boolean; height: number; dispose(): void }
export function buildCritter(THREE: TH, id: "pip" | "bramble" | "lull", color: string, mat: (hex: string) => T.Material, glow: (hex: string) => T.Material): CritterMesh {
  const { Group, Mesh, SphereGeometry, BoxGeometry, ConeGeometry } = THREE;
  const group = new Group(); const pivot = new Group(); group.add(pivot); const geos: T.BufferGeometry[] = [];
  const part = (geo: T.BufferGeometry, hex: string, x: number, y: number, z: number, m?: T.Material) => { geos.push(geo); const o = new Mesh(geo, m ?? mat(hex)); o.position.set(x, y, z); pivot.add(o); return o; };
  const eyes = (y: number, z: number, w: number) => [-1, 1].forEach((s) => { part(new SphereGeometry(0.09, 9, 6), INK, s * w, y, z); part(new BoxGeometry(0.04, 0.04, 0.04), "#ffffff", s * w + 0.03, y + 0.04, z + 0.07); });
  const wings: T.Mesh[] = []; let baseY = 0, height = 1;
  if (id === "pip") { baseY = 0.42; part(new SphereGeometry(0.42, 14, 10), color, 0, 0, 0); eyes(0.08, 0.36, 0.15); part(new SphereGeometry(0.07, 8, 6), "#ff6f91", -0.24, -0.04, 0.31); part(new SphereGeometry(0.07, 8, 6), "#ff6f91", 0.24, -0.04, 0.31); for (const [x, z] of [[-0.12, 0.05], [0.08, -0.08], [0, 0.12]]) part(new SphereGeometry(0.09, 8, 6), "#ffffff", x, 0.42, z); height = 1.0; }
  if (id === "bramble") { baseY = 0.38; part(new SphereGeometry(0.4, 14, 10), color, 0, 0, 0).scale.set(1.1, 0.9, 1); eyes(0.08, 0.35, 0.14); part(new SphereGeometry(0.07, 8, 6), INK, 0, -0.02, 0.43); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI - Math.PI / 2; const c = part(new ConeGeometry(0.11, 0.32, 4), i % 2 ? "#4f9a5f" : "#6cc24a", Math.sin(a) * 0.32, 0.25 + Math.cos(a) * 0.1, -0.2); c.rotation.x = -0.9; c.rotation.z = -Math.sin(a) * 0.8; } for (const s of [-1, 1]) part(new BoxGeometry(0.14, 0.1, 0.2), "#7a4f2a", s * 0.2, -0.36, 0.08); height = 1.0; }
  if (id === "lull") { baseY = 1.1; part(new SphereGeometry(0.24, 12, 9), color, 0, 0, 0, glow(color)); eyes(0.05, 0.2, 0.09); for (const s of [-1, 1]) { const w = part(new BoxGeometry(0.5, 0.03, 0.36), "#e8f6ff", s * 0.32, 0.06, -0.04, glow("#e8f6ff")); wings.push(w); } part(new SphereGeometry(0.05, 8, 6), "#fff3a6", 0.1, 0.32, 0.04); part(new SphereGeometry(0.05, 8, 6), "#fff3a6", -0.1, 0.32, 0.04); height = 1.7; }
  pivot.position.y = baseY;
  let t = Math.random() * 6, move: { k: Move | "happy" | "note"; t: number; dur: number } | null = null;
  return {
    group, height,
    update(dt) {
      t += dt; let y = baseY + (id === "lull" ? Math.sin(t * 1.6) * 0.15 : Math.abs(Math.sin(t * 1.8)) * 0.04), ry = 0, rz = 0;
      if (move) { move.t += dt; const k = Math.min(1, move.t / move.dur);
        if (move.k === "hop" || move.k === "happy") y += Math.sin(k * Math.PI * (move.k === "happy" ? 3 : 1)) * (move.k === "hop" ? 0.8 : 0.3);
        if (move.k === "spin") ry = k * Math.PI * 2; if (move.k === "wiggle") rz = Math.sin(k * Math.PI * 6) * 0.35; if (move.k === "note") y += Math.sin(k * Math.PI) * 0.25;
        if (k >= 1) move = null; }
      pivot.position.y = y; pivot.rotation.y = ry; pivot.rotation.z = rz;
      wings.forEach((w, i) => { w.rotation.z = Math.sin(t * 12) * 0.6 * (i ? -1 : 1); });
    },
    perform(k) { move = { k, t: 0, dur: k === "spin" ? 0.8 : k === "happy" ? 1.0 : k === "note" ? 0.45 : 0.7 }; },
    busy: () => !!move,
    dispose() { geos.forEach((x) => x.dispose()); },
  };
}
