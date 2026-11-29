// Hollowhatch in 3D: one canvas, one renderer, two places. The Hatchery (shape your hatchling on a mossy stump) and
// Dewdrop Hollow (a long garden strip under the old hazel tree). Drawn in the Storybook look: toon light and ink outlines.
import type * as T from "three";
import { StoryStage } from "./story";
import { makeInk, toonGradient } from "./toon";
import type { TH } from "../../wilds/pixel/engine";
import { BERRIES, clampRadius, CRITTERS, HOLLOWHATCH_TUNING, partById, WORLD } from "./data";
import type { Ability, CreatureSpec, CritterId, Handle, Move } from "./data";
import { buildCritter, buildHatchling, dirOf, surfaceAt } from "./creature";
import type { CritterMesh, Hatchling } from "./creature";

export type Mode = "hatchery" | "world";
export type Spot = "mirror" | "gate" | "nest" | null;
export interface GameOpts {
  spec: CreatureSpec; sister: CreatureSpec | null; abilities: () => Ability[]; grown: () => number; friends: () => CritterId[];
  onBerry?: (id: number) => void; onNear?: (id: CritterId | null) => void; onSpot?: (s: Spot) => void; onHint?: (k: "pond" | "log") => void;
  onSpec?: (spec: CreatureSpec) => void; onPartOff?: () => void;
}
export interface Game {
  setMode(m: Mode): void; setSpec(spec: CreatureSpec): void; setSister(spec: CreatureSpec | null): void;
  tap(cx: number, cy: number): void; hold(cx: number, cy: number): void; walkTo(x: number, z: number): void;
  hatchDown(cx: number, cy: number): boolean; hatchMove(cx: number, cy: number): void; hatchUp(): void; turn(dx: number): void;
  handleDown(h: Handle, cx: number, cy: number): void; setHandleEls(els: Partial<Record<Handle, HTMLElement | null>>): void; setTagEl(el: HTMLElement | null): void;
  critterAct(id: CritterId, m: Move | "happy" | "note"): void; hatchlingAct(m: Move | "happy"): void; celebrate(): void;
  resize(w: number, h: number): void; setActive(on: boolean): void;
  stats(): { fps: number; w: number; h: number; quality: number; outlines: number; mode: Mode; x: number; z: number; swim: boolean; near: CritterId | null; berries: number; draws: number; parts: number; yaw: number };
  screenOf(x: number, y: number, z: number): { x: number; y: number };
  dispose(): void;
}

const HANDLE_DIRS: Record<Handle, [number, number, number]> = { top: [0, 1, 0], bottom: [0, -1, 0], front: [0, 0, 1], back: [0, 0, -1], side: [1, 0, 0], belly: [0, -0.6, 0.8] };

export function createGame(THREE: TH, canvas: HTMLCanvasElement, w: number, h: number, o: GameOpts): Game {
  const stage = new StoryStage(THREE, canvas, w, h); stage.renderer.info.autoReset = false;
  const grad = toonGradient(THREE); const ink = makeInk(THREE);
  const scene = stage.scene; const skyWorld = new THREE.Color("#fbf1dc"), skyHatch = new THREE.Color("#2f4a3a"); scene.background = skyWorld.clone();
  scene.add(new THREE.HemisphereLight(0xf4fbef, 0x55704a, 1.0)); const sun = new THREE.DirectionalLight(0xfff1dd, 2.8); sun.position.set(4, 9, 7); scene.add(sun);
  const mats = new Map<string, T.Material>();
  const mat = (hex: string, vc = false) => { const k = hex + (vc ? ":vc" : ""); let m = mats.get(k); if (!m) { m = new THREE.MeshToonMaterial({ color: hex, vertexColors: vc, gradientMap: grad }); mats.set(k, m); } return m; };
  const glow = (hex: string) => { const k = hex + ":glow"; let m = mats.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: hex }); mats.set(k, m); } return m; };
  const geos: T.BufferGeometry[] = [];
  const keep = <G extends T.BufferGeometry>(g: G) => { geos.push(g); return g; };

  // ---- static scenery as one instanced mesh of coloured boxes (one draw call for the whole garden)
  type BoxSpec = [number, number, number, number, number, number, string];
  const boxMat = new THREE.MeshToonMaterial({ gradientMap: grad }); mats.set(":box", boxMat);
  const buildBoxes = (list: BoxSpec[], parent: T.Object3D, inked = true) => {
    const im = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(1, 1, 1)), boxMat, list.length); if (!inked) im.userData.noInk = true;
    const d = new THREE.Object3D(), c = new THREE.Color();
    list.forEach(([sx, sy, sz, x, y, z, hex], i) => { d.position.set(x, y, z); d.scale.set(sx, sy, sz); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(hex)); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; parent.add(im); return im;
  };
  const mesh = (g: T.BufferGeometry, hex: string, x: number, y: number, z: number, parent: T.Object3D, m?: T.Material) => { const o = new THREE.Mesh(keep(g), m ?? mat(hex)); o.position.set(x, y, z); parent.add(o); return o; };

  // ======== Dewdrop Hollow
  const world = new THREE.Group(); scene.add(world);
  const B: BoxSpec[] = [];
  const G: BoxSpec[] = []; for (let x = -6; x <= 30; x++) for (let z = -4; z <= 3; z++) G.push([1, 0.3, 1, x, -0.15, z, (x + z) % 2 ? "#8fd36a" : "#86cc62"]);
  buildBoxes(G, world, false); // the lawn: no ink between tiles
  for (let x = -6; x <= 30; x += 2) B.push([2, 0.6, 0.5, x + 0.5, -0.45, 3.75, "#8a5a2e"], [2, 0.3, 0.5, x + 0.5, -0.9, 3.75, "#6b4322"]);           // soil edge (cutaway)
  for (let x = -6; x <= 30; x += 1.5) { const hgt = 1.1 + ((x * 7) % 3) * 0.25; B.push([1.6, hgt, 1, x, hgt / 2, -4.2, x % 3 ? "#3f9a4c" : "#4fae58"]); }  // back hedge
  // the old hazel tree with its hollow, and a cosy nest
  B.push([1.4, 3.4, 1.4, -4.4, 1.7, -2.6, "#8a5a2e"], [0.8, 1.0, 0.2, -4.4, 0.6, -1.85, "#3a2418"], [3.6, 1.4, 3.2, -4.2, 3.8, -2.6, "#3dbb55"], [2.6, 1.0, 2.4, -3.8, 4.8, -2.4, "#58cf6d"], [1.8, 0.9, 1.8, -5.2, 3.2, -1.6, "#3dbb55"]);
  // grass tufts, flowers and toadstools
  const deco = [[-1, 2.2], [2.5, 2.6], [6, -1.8], [9.5, 2.4], [12.6, 2.1], [14.5, -1.8], [16, 2.5], [20, 2.2], [22.5, -1.9], [25.5, 2.3], [4, 2.8], [8, -2.2], [19.6, 2.6], [26, -1.7]];
  deco.forEach(([x, z], i) => { if (i % 3 === 0) { B.push([0.22, 0.45, 0.22, x, 0.22, z, "#fff1d6"], [0.75, 0.3, 0.75, x, 0.55, z, "#e5484d"], [0.14, 0.06, 0.14, x + 0.18, 0.72, z + 0.1, "#ffffff"], [0.12, 0.06, 0.12, x - 0.2, 0.72, z - 0.12, "#ffffff"]); }
    else if (i % 3 === 1) { const c = ["#f59ac0", "#ffd23f", "#ffffff", "#b89cff"][i % 4]; B.push([0.06, 0.4, 0.06, x, 0.2, z, "#3dbb55"], [0.26, 0.14, 0.26, x, 0.45, z, c], [0.1, 0.1, 0.1, x, 0.53, z, "#ffd23f"]); }
    else for (let k = 0; k < 3; k++) B.push([0.08, 0.5 + k * 0.12, 0.08, x + (k - 1) * 0.14, 0.25 + k * 0.06, z, "#3f9a4c"]); });
  // Mirror Pond (change your hatchling here), the sister's nest, the log, the gate to Clover Meadow
  const M = WORLD.mirror, N = WORLD.nest, L = WORLD.log;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; B.push([0.32, 0.2, 0.32, M.x + Math.cos(a) * 0.95, 0.08, M.z + Math.sin(a) * 0.95, i % 2 ? "#b9b3c9" : "#a39cb8"]); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; B.push([0.3, 0.22, 0.3, N.x + Math.cos(a) * 0.75, 0.1, N.z + Math.sin(a) * 0.75, i % 2 ? "#b07a45" : "#c98a4b"]); }
  B.push([0.5, 2.0, 0.5, WORLD.gateX, 1.0, -1.6, "#8a5a2e"], [0.5, 2.0, 0.5, WORLD.gateX, 1.0, 1.6, "#8a5a2e"], [0.5, 0.4, 3.7, WORLD.gateX, 2.1, 0, "#8a5a2e"]);
  for (let z = -3.2; z <= 3.2; z += 1.6) B.push([1, 1.2, 1.2, WORLD.gateX + 1.4, 0.6, z, "#3f9a4c"]);
  buildBoxes(B, world);
  const pond = mesh(new THREE.CylinderGeometry(WORLD.pond.r, WORLD.pond.r, 0.08, 12), "#4aa8e0", WORLD.pond.x, 0.03, WORLD.pond.z, world); void pond;
  mesh(new THREE.CylinderGeometry(WORLD.pond.r * 0.7, WORLD.pond.r * 0.7, 0.09, 10), "#6cc0ef", WORLD.pond.x - 0.2, 0.04, WORLD.pond.z + 0.2, world);
  mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 8), "#3dbb55", BERRIES[10].x, 0.09, BERRIES[10].z, world);                                      // lily pad
  mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.06, 10), "#cfe8ff", M.x, 0.03, M.z, world);                                                      // mirror water
  const log = mesh(new THREE.CylinderGeometry(0.32, 0.36, 3, 7), "#8a5a2e", L.x, 0.3, L.z, world); log.rotation.z = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 7), "#d9a86c", L.x + 1.51, 0.3, L.z, world).rotation.z = Math.PI / 2;
  const gateHedge = mesh(new THREE.BoxGeometry(0.4, 1.6, 2.7), "#2f7d3a", WORLD.gateX, 0.8, 0, world);
  const gateBloom = new THREE.Group(); world.add(gateBloom);
  for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), ["#f59ac0", "#ffd23f", "#ffffff"][i % 3], WORLD.gateX + 0.2, 0.5 + (i % 5) * 0.4, i < 5 ? -1.6 : 1.6, gateBloom);
  for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), ["#f59ac0", "#ffd23f"][i % 2], WORLD.gateX + 0.2, 2.35, -1.5 + i * 0.6, gateBloom);
  // berry bushes (in the boxes) and the berries themselves (one instanced mesh; picked berries shrink away and grow back)
  const bushes: BoxSpec[] = []; BERRIES.forEach((b) => { if (!b.needs) bushes.push([0.8, 0.5, 0.7, b.x, 0.25, b.z, "#3f9a4c"], [0.55, 0.3, 0.5, b.x, 0.6, b.z, "#58cf6d"]); }); buildBoxes(bushes, world);
  const berryIM = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(0.17, 6, 4)), mat("#e5334b"), BERRIES.length); world.add(berryIM);
  const berryY = (i: number) => (BERRIES[i].needs ? 0.3 : 0.92);
  const berryAt: number[] = BERRIES.map(() => 0); // 0 = on the bush; otherwise the time it grows back
  const dmy = new THREE.Object3D();
  const placeBerries = (now: number) => { BERRIES.forEach((b, i) => { const on = berryAt[i] === 0 || now >= berryAt[i]; if (on) berryAt[i] = 0; const bob = Math.sin(now / 400 + i) * 0.04; dmy.position.set(b.x, berryY(i) + bob, b.z); dmy.scale.setScalar(on ? 1 : 0); dmy.updateMatrix(); berryIM.setMatrixAt(i, dmy.matrix); }); berryIM.instanceMatrix.needsUpdate = true; };
  placeBerries(0);
  // critters
  const critters = new Map<CritterId, CritterMesh>();
  const hearts = new Map<CritterId, T.Mesh>();
  CRITTERS.forEach((c) => { const m = buildCritter(THREE, c.id, c.color, mat, glow); m.group.position.set(c.x, 0, c.z); m.group.rotation.y = -0.3; world.add(m.group); critters.set(c.id, m);
    const hm = mesh(new THREE.BoxGeometry(0.2, 0.2, 0.06), "#ff5d8f", c.x, m.height + 0.4, c.z, world, glow("#ff5d8f")); hm.rotation.z = Math.PI / 4; hm.visible = false; hearts.set(c.id, hm); });
  const shadow = new THREE.Mesh(keep(new THREE.CircleGeometry(0.6, 8)), new THREE.MeshBasicMaterial({ color: 0x1a1226, transparent: true, opacity: 0.3 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; world.add(shadow);

  // ======== the Hatchery: a mossy stump in a ring of ferns, lit warm
  const hatch = new THREE.Group(); hatch.visible = false; scene.add(hatch);
  const HB: BoxSpec[] = [];
  const HG: BoxSpec[] = []; for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if (x * x + z * z < 30) HG.push([1, 0.3, 1, x, -0.65, z, (x + z) % 2 ? "#4f8a4a" : "#477e43"]);
  buildBoxes(HG, hatch, false);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const r = 3.6 + (i % 3) * 0.4; HB.push([0.5, 1.4 + (i % 4) * 0.3, 0.5, Math.cos(a) * r, 0.2, Math.sin(a) * r - 0.6, i % 2 ? "#6cc24a" : "#58b048"]); }
  buildBoxes(HB, hatch);
  mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.6, 10), "#8a5a2e", 0, -0.32, 0, hatch); mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.06, 10), "#7fcf5a", 0, 0.0, 0, hatch);

  ink.add(world); ink.add(hatch); // outline everything built so far (hatchlings get theirs as they're built)

  // ---- the player's hatchling (and the sister's, next door)
  let spec = o.spec; let ht: Hatchling = buildHatchling(THREE, spec, mat); ink.add(ht.group); let dirty = false;
  let mode: Mode = "world";
  const pet = { x: 0, z: 0.4, heading: 0.4, tx: 0, tz: 0.4, moving: false };
  const attach = () => { (mode === "world" ? world : hatch).add(ht.group); if (mode === "hatchery") { ht.group.position.set(0, 0.03, 0); ht.group.rotation.y = 0; } };
  attach();
  const rebuild = () => { const parent = ht.group.parent; parent?.remove(ht.group); ht.dispose(); ht = buildHatchling(THREE, spec, mat); ink.add(ht.group); attach(); dirty = false; };
  let sister: Hatchling | null = null; let tagEl: HTMLElement | null = null;
  const placeSister = (s: CreatureSpec | null) => { if (sister) { world.remove(sister.group); sister.dispose(); sister = null; } if (!s) return; sister = buildHatchling(THREE, s, mat); ink.add(sister.group); sister.group.position.set(N.x, 0.05, N.z); sister.group.rotation.y = 0.5; world.add(sister.group); };
  placeSister(o.sister);

  // ---- particles: hearts and sparkles
  const MAXP = 40; const pm = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(1, 1, 1)), new THREE.MeshBasicMaterial(), MAXP); pm.frustumCulled = false; scene.add(pm);
  const zero = new THREE.Matrix4().makeScale(0, 0, 0); const pc = new THREE.Color(); for (let i = 0; i < MAXP; i++) { pm.setMatrixAt(i, zero); pm.setColorAt(i, pc.set("#ffffff")); }
  const parts: { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; s: number }[] = [];
  const emit = (n: number, color: string, x: number, y: number, z: number, spread = 0.4) => { for (let i = 0; i < n && parts.length < MAXP; i++) { const idx = parts.length; parts.push({ x: x + (Math.random() - 0.5) * spread, y, z: z + (Math.random() - 0.5) * spread, vx: (Math.random() - 0.5) * 0.8, vy: 0.9 + Math.random() * 0.8, vz: (Math.random() - 0.5) * 0.6, life: 0, max: 0.8 + Math.random() * 0.6, s: 0.12 + Math.random() * 0.1 }); pm.setColorAt(idx, pc.set(color)); } if (pm.instanceColor) pm.instanceColor.needsUpdate = true; };

  // ---- moving about Dewdrop Hollow: open grass everywhere; the pond needs fins and the nook behind the log needs feet
  const inPond = (x: number, z: number) => Math.hypot(x - WORLD.pond.x, z - WORLD.pond.z) < WORLD.pond.r - 0.15;
  const inNook = (x: number, z: number) => x > L.x - 1.4 && x < L.x + 1.4 && z < -1.4 && z > -3.2;
  const can = (x: number, z: number): true | "pond" | "log" | false => {
    if (x < WORLD.minX || x > (o.grown() > 0 ? WORLD.gateX - 0.7 : WORLD.gateX - 0.6) || z > 2.5 || z < -3.2) return false;
    if (inPond(x, z)) return o.abilities().includes("swim") ? true : "pond";
    if (inNook(x, z)) return o.abilities().includes("hop") ? true : "log";
    if (z >= -1.4) return true;
    if (Math.hypot(x - WORLD.pond.x, z - WORLD.pond.z) < WORLD.pond.r + 0.3) return true; // the pond's grassy rim
    return z >= -1.9;
  };
  let hinted = false;
  const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  const toGround = (cx: number, cy: number): { x: number; z: number } | null => { const r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -(((cy - r.top) / r.height) * 2 - 1)); raycaster.setFromCamera(ndc, stage.camera); return raycaster.ray.intersectPlane(ground, hit) ? { x: hit.x, z: hit.z } : null; };
  const setTarget = (x: number, z: number) => { pet.tx = Math.max(WORLD.minX, Math.min(WORLD.gateX - 0.6, x)); pet.tz = Math.max(-3.1, Math.min(2.4, z)); pet.moving = true; hinted = false; };

  // ---- Hatchery dragging: squish handles, move parts along the body, drag a part off to take it off, or turn the hatchling
  let yawH = 0.5; let handleEls: Partial<Record<Handle, HTMLElement | null>> = {};
  let drag: { k: "handle"; h: Handle; sx: number; sy: number; ux: number; uy: number; ppu: number; r0: number } | { k: "part"; idx: number; mirror: boolean; off: boolean } | { k: "turn"; x: number } | null = null;
  const v3 = new THREE.Vector3();
  const screenOf = (x: number, y: number, z: number) => { const r = canvas.getBoundingClientRect(); v3.set(x, y, z).project(stage.camera); return { x: ((v3.x + 1) / 2) * r.width, y: ((1 - v3.y) / 2) * r.height }; };
  const pivotOf = () => ht.group.children[0] as T.Object3D;
  const handleWorld = (h: Handle) => { const d = HANDLE_DIRS[h]; const l = Math.hypot(d[0], d[1], d[2]); const p = surfaceAt(spec.body.radii, [d[0] / l, d[1] / l, d[2] / l]); const pv = pivotOf(); pv.updateWorldMatrix(true, false); return v3.set(p[0], p[1], p[2]).applyMatrix4(pv.matrixWorld).clone(); };
  const pick = (cx: number, cy: number, objs: T.Object3D[]) => { const r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -(((cy - r.top) / r.height) * 2 - 1)); raycaster.setFromCamera(ndc, stage.camera); return raycaster.intersectObjects(objs, true); };

  // ---- the loop
  let active = true, raf = 0, last = 0, fps = 0, fpsN = 0, fpsT = 0, near: CritterId | null = null, spot: Spot = null, camX = 0, now = 0, celebrateT = 0;
  const frame = (ts: number) => {
    raf = requestAnimationFrame(frame);
    if (!active || document.hidden) { last = ts; return; }
    const dtRaw = (ts - last) / 1000; if (dtRaw < 1 / 31) return; const dt = Math.min(dtRaw, 0.1); last = ts; now += dt * 1000;
    stage.renderer.info.reset(); if (dirty) rebuild();
    let walking = false;
    if (mode === "world") {
      if (pet.moving && !ht.busy()) {
        const dx = pet.tx - pet.x, dz = pet.tz - pet.z, d = Math.hypot(dx, dz);
        if (d < 0.08) pet.moving = false;
        else {
          const st = Math.min(d, HOLLOWHATCH_TUNING.walkSpeed * dt), nx = pet.x + (dx / d) * st, nz = pet.z + (dz / d) * st;
          const tryMove = (x: number, z: number) => { const c = can(x, z); if (c === true) { pet.x = x; pet.z = z; return true; } if ((c === "pond" || c === "log") && !hinted) { hinted = true; o.onHint?.(c); } return false; };
          if (!tryMove(nx, nz) && !tryMove(nx, pet.z) && !tryMove(pet.x, nz)) pet.moving = false;
          else { walking = true; const want = Math.atan2(dx, dz); let df = want - pet.heading; while (df > Math.PI) df -= 2 * Math.PI; while (df < -Math.PI) df += 2 * Math.PI; pet.heading += df * Math.min(1, dt * 9); }
        }
      }
      const swim = inPond(pet.x, pet.z); ht.setSwim(swim);
      const overLog = inNook(pet.x, pet.z) || (pet.x > L.x - 1.4 && pet.x < L.x + 1.4 && Math.abs(pet.z - L.z) < 0.6) ? Math.max(0, 1 - Math.abs(pet.z - L.z) / 0.6) * 0.75 : 0; ht.setLift(overLog);
      ht.group.position.set(pet.x, 0, pet.z); ht.group.rotation.y = pet.heading; shadow.position.set(pet.x, 0.02, pet.z); shadow.visible = !swim;
      // berries
      placeBerries(now);
      BERRIES.forEach((b, i) => { if (berryAt[i] === 0 && Math.hypot(b.x - pet.x, b.z - pet.z) < HOLLOWHATCH_TUNING.pickDist) { berryAt[i] = now + HOLLOWHATCH_TUNING.berryRegrowSec * 1000; emit(5, "#ff5d8f", b.x, berryY(i), b.z); o.onBerry?.(b.id); } });
      // who is near
      let nn: CritterId | null = null; let best = HOLLOWHATCH_TUNING.talkDist;
      CRITTERS.forEach((c) => { const dd = Math.hypot(c.x - pet.x, c.z - pet.z); if (dd < best) { best = dd; nn = c.id; } });
      if (nn !== near) { near = nn; o.onNear?.(near); }
      const sp: Spot = Math.hypot(M.x - pet.x, M.z - pet.z) < 1.25 ? "mirror" : pet.x > WORLD.gateX - 1.4 ? "gate" : Math.hypot(N.x - pet.x, N.z - pet.z) < 1.5 && sister ? "nest" : null;
      if (sp !== spot) { spot = sp; o.onSpot?.(spot); }
      const fr = o.friends();
      critters.forEach((m, id) => { m.update(dt); const c = CRITTERS.find((x) => x.id === id)!; const fx = c.x - pet.x, fz = c.z - pet.z; if (Math.hypot(fx, fz) < 3.5) m.group.rotation.y = Math.atan2(-fx, -fz); const hm = hearts.get(id)!; hm.visible = fr.includes(id); hm.position.y = m.height + 0.4 + Math.sin(now / 300) * 0.08; if (fr.includes(id) && !m.busy() && Math.random() < dt * 0.15) m.perform("happy"); });
      gateHedge.visible = o.grown() === 0; gateBloom.visible = o.grown() > 0;
      sister?.update(dt, false);
      if (tagEl) { if (sister) { const s = screenOf(N.x, sister.height + 0.35, N.z); tagEl.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px) translate(-50%, -100%)`; tagEl.style.display = ""; } else tagEl.style.display = "none"; }
      camX += (Math.max(-1.5, Math.min(25.5, pet.x)) - camX) * Math.min(1, dt * 3);
      stage.orbit(0.12, camX, 0.6, -0.2, 0.55, 40);
    } else {
      ht.group.rotation.y = yawH; ht.setSwim(false); ht.setLift(0);
      const S = HOLLOWHATCH_TUNING.sizeScale[spec.size] ?? 1;
      stage.orbit(0, 0, ht.height * 0.5, 0, 0.32, 40);
      // knobs follow the handles on screen
      (Object.keys(handleEls) as Handle[]).forEach((hk) => { const el = handleEls[hk]; if (!el) return; const p = handleWorld(hk); const s = screenOf(p.x, p.y, p.z); el.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px) translate(-50%, -50%)`; });
      void S;
    }
    ht.update(dt, walking);
    if (celebrateT > 0) { celebrateT -= dt; if (Math.random() < dt * 14) { const p = ht.group.position; emit(2, Math.random() < 0.5 ? "#ffd23f" : "#ff5d8f", p.x, ht.height, p.z, 1.2); } }
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.life >= p.max) parts.splice(i, 1); }
    for (let i = 0; i < MAXP; i++) { const p = parts[i]; if (!p) { pm.setMatrixAt(i, zero); continue; } const s = p.s * (1 - (p.life / p.max) * 0.6); dmy.position.set(p.x, p.y, p.z); dmy.rotation.set(0, 0, Math.PI / 4); dmy.scale.set(s, s, s); dmy.updateMatrix(); pm.setMatrixAt(i, dmy.matrix); }
    pm.instanceMatrix.needsUpdate = true;
    stage.render(); if (stage.tick(ts)) fit();
    fpsN++; fpsT += dt; if (fpsT >= 1) { fps = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }
  };
  raf = requestAnimationFrame(frame);

  /** Fit the view: the engine's own fit zooms far out on tall phones (it keeps a whole island in view); here we only need a strip. */
  const fit = () => { const halfH = mode === "world" ? 3.4 : 1.55 * (HOLLOWHATCH_TUNING.sizeScale[spec.size] ?? 1); stage.frame(halfH); const a = stage.w / stage.h, c = stage.camera; const hh = a < 1 ? halfH / Math.max(a, 0.55) : halfH; c.left = -hh * a; c.right = hh * a; c.top = hh; c.bottom = -hh; c.updateProjectionMatrix(); ink.setThickness((hh * 2 * 2.6) / stage.cssH); }; // ink about 2.6 screen pixels wide
  const setMode = (m: Mode) => {
    mode = m; world.visible = m === "world"; hatch.visible = m === "hatchery"; (scene.background as T.Color).copy(m === "world" ? skyWorld : skyHatch);
    fit(); attach();
  };
  setMode("world");
  return {
    setMode,
    setSpec(s) { spec = s; dirty = true; fit(); },
    setSister: placeSister,
    tap(cx, cy) { const g = toGround(cx, cy); if (g) setTarget(g.x, g.z); },
    hold(cx, cy) { const g = toGround(cx, cy); if (g) { pet.tx = Math.max(WORLD.minX, Math.min(WORLD.gateX - 0.6, g.x)); pet.tz = Math.max(-3.1, Math.min(2.4, g.z)); pet.moving = true; } },
    walkTo: setTarget,
    hatchDown(cx, cy) {
      const hits = pick(cx, cy, ht.partMeshes);
      if (hits.length) { let ob: T.Object3D | null = hits[0].object; while (ob && ob.userData.idx === undefined) ob = ob.parent; if (ob) { const idx = ob.userData.idx as number; const pp = spec.parts[idx]; drag = { k: "part", idx, mirror: !!pp && Math.sign(ob.position.x) !== Math.sign(pp.dir[0] || 1) && Math.abs(pp.dir[0]) > 0.02, off: false }; return true; } }
      drag = { k: "turn", x: cx }; return false;
    },
    hatchMove(cx, cy) {
      if (!drag) return;
      if (drag.k === "turn") { yawH += (cx - drag.x) * 0.012; drag.x = cx; return; }
      if (drag.k === "handle") { const d = (cx - drag.sx) * drag.ux + (cy - drag.sy) * drag.uy; const nr = clampRadius(drag.r0 + d / drag.ppu); if (Math.abs(nr - spec.body.radii[drag.h]) > 0.01) { spec = { ...spec, body: { ...spec.body, radii: { ...spec.body.radii, [drag.h]: Math.round(nr * 100) / 100 } } }; dirty = true; } return; }
      const hitB = pick(cx, cy, [ht.body]);
      if (!hitB.length) { drag.off = true; return; }
      drag.off = false; const lp = ht.body.worldToLocal(hitB[0].point.clone()); let d = dirOf(spec.body.radii, [lp.x, lp.y, lp.z]); if (drag.mirror) d = [-d[0], d[1], d[2]];
      const def = partById(spec.parts[drag.idx]?.id ?? ""); if (def?.pair && Math.abs(d[0]) < 0.12) d = [0.12 * (d[0] < 0 ? -1 : 1), d[1], d[2]]; // a pair keeps a little apart
      const idx = drag.idx; spec = { ...spec, parts: spec.parts.map((p, i) => (i === idx ? { ...p, dir: d } : p)) }; dirty = true;
    },
    hatchUp() {
      if (!drag) return; const d = drag; drag = null;
      if (d.k === "part" && d.off) { const idx = d.idx; spec = { ...spec, parts: spec.parts.filter((_, i) => i !== idx) }; dirty = true; const p = ht.group.position; emit(8, "#ffffff", p.x, ht.height * 0.6, p.z, 1); o.onPartOff?.(); }
      if (d.k !== "turn") o.onSpec?.(spec);
    },
    turn(dx) { yawH += dx; },
    handleDown(hk, cx, cy) {
      const pv = pivotOf(); pv.updateWorldMatrix(true, false); const c = new THREE.Vector3().setFromMatrixPosition(pv.matrixWorld); const cs = screenOf(c.x, c.y, c.z); const hp = handleWorld(hk); const hs = screenOf(hp.x, hp.y, hp.z);
      let ux = hs.x - cs.x, uy = hs.y - cs.y; const len = Math.hypot(ux, uy) || 1; ux /= len; uy /= len; const r0 = spec.body.radii[hk];
      drag = { k: "handle", h: hk, sx: cx, sy: cy, ux, uy, ppu: Math.max(8, len / Math.max(0.3, r0)), r0 };
    },
    setHandleEls(els) { handleEls = els; },
    setTagEl(el) { tagEl = el; },
    critterAct(id, m) { critters.get(id)?.perform(m); if (m === "note") { const c = CRITTERS.find((x) => x.id === id)!; emit(2, "#fff3a6", c.x, critters.get(id)!.height + 0.2, c.z); } },
    hatchlingAct(m) { ht.perform(m); },
    celebrate() { celebrateT = 1.6; ht.perform("happy"); },
    resize: (nw, nh) => { stage.resize(nw, nh); fit(); },
    setActive: (on) => { active = on; },
    stats: () => ({ fps, w: stage.w, h: stage.h, quality: stage.level, outlines: (() => { let k = 0; scene.traverse((x) => { if (x.userData.hull) k++; }); return k; })(), mode, x: pet.x, z: pet.z, swim: inPond(pet.x, pet.z), near, berries: berryAt.filter((v) => v === 0).length, draws: stage.renderer.info.render.calls, parts: spec.parts.length, yaw: yawH }),
    screenOf,
    dispose: () => { cancelAnimationFrame(raf); ht.dispose(); sister?.dispose(); critters.forEach((c) => c.dispose()); geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); ink.dispose(); grad.dispose(); stage.dispose(); },
  };
}
