#!/usr/bin/env node
// Hollowhatch without a browser: bundles the real game with a WebGL-free stand-in for the pixel engine, mounts it in jsdom,
// and plays it through as Hazel and as Violet (hatch, shape, parts, berries, all three friends, growth, pond, log, gate, journal, sister next door).
// Also checks the creature maths on thousands of random hatchlings. Prints PASS/FAIL lines like the e2e tests.
//   node tests/tools/hollowhatch-sim.js            (needs jsdom: npm i jsdom, or JSDOM_DIR=/path/to/node_modules)
const path = require("path"); const fs = require("fs");
const ROOT = path.resolve(__dirname, "../.."); const APP = path.join(ROOT, "app");
const esbuild = require(path.join(APP, "node_modules/esbuild"));
const req = (m) => { try { return require(m); } catch { return require(path.join(process.env.JSDOM_DIR || "", m)); } };
const { JSDOM } = req("jsdom");
let fails = 0; const ok = (label, v) => { if (!v) fails++; console.log((v ? "PASS " : "FAIL ") + label); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const out = path.join(require("os").tmpdir(), "hollowhatch-sim.cjs");
  await esbuild.build({
    entryPoints: [path.join(__dirname, "hollowhatch/entry.tsx")], bundle: true, platform: "node", format: "cjs", outfile: out, jsx: "automatic", logLevel: "error",
    nodePaths: [path.join(APP, "node_modules")], define: { "process.env.NODE_ENV": '"development"', "import.meta.env.BASE_URL": '"/"' },
    plugins: [{ name: "fake-engine", setup(b) { b.onResolve({ filter: /wilds\/pixel\/engine$/ }, () => ({ path: path.join(__dirname, "hollowhatch/fake-engine.ts") })); b.onResolve({ filter: /^\.\/story$/ }, () => ({ path: path.join(__dirname, "hollowhatch/fake-story.ts") })); } }],
  });
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
  const w = dom.window;
  for (const k of ["window", "document", "navigator", "localStorage", "HTMLElement", "HTMLCanvasElement", "Element", "Node", "Event", "MouseEvent", "KeyboardEvent", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame"]) { try { globalThis[k] = w[k]; } catch { Object.defineProperty(globalThis, k, { value: w[k], configurable: true }); } }
  globalThis.IS_REACT_ACT_ENVIRONMENT = false;
  w.Element.prototype.getBoundingClientRect = function () { return { left: 0, top: 0, right: 960, bottom: 600, width: 960, height: 600, x: 0, y: 0 }; };
  w.HTMLElement.prototype.setPointerCapture = function () {};
  const errors = []; const origErr = console.error; console.error = (...a) => { const s = a.map(String).join(" "); if (!/act\(|ReactDOMTestUtils|not wrapped in act/.test(s)) errors.push(s.slice(0, 300)); };
  w.addEventListener("error", (e) => errors.push(String(e.message)));
  require(out); const HH = globalThis.HH; const D = HH.data;

  // ---------- creature maths: thousands of random hatchlings build cleanly
  { const mat = () => new HH.THREE.MeshBasicMaterial(); let bad = 0, maxParts = 0, round = 0;
    for (let i = 0; i < 1500; i++) {
      const c = D.surprise("T", 1 + (i % 3), ["eyes", "mouths", "ears", "feet", "fins", "legs"]); const h = HH.creature.buildHatchling(HH.THREE, c, mat);
      let nan = false; h.group.traverse((o) => { if (![o.position.x, o.position.y, o.position.z].every(Number.isFinite)) nan = true; });
      const pos = h.body.geometry.attributes.position.array; for (let k = 0; k < pos.length; k++) if (!Number.isFinite(pos[k])) { nan = true; break; }
      if (nan || !(h.height > 0)) bad++; maxParts = Math.max(maxParts, h.partMeshes.length);
      for (const p of c.parts) { const s = HH.creature.surfaceAt(c.body.radii, p.dir); const d = HH.creature.dirOf(c.body.radii, s); if (p.dir[1] >= 0 || p.dir[2] <= 0) round = Math.max(round, Math.hypot(d[0] - p.dir[0], d[1] - p.dir[1], d[2] - p.dir[2])); }
      h.dispose();
    }
    ok(`1500 random hatchlings build with no NaN and a positive height (bad ${bad}, up to ${maxParts} part meshes)`, bad === 0);
    // Storybook look: outline normals, ink on a whole hatchling, and the stage stepping its quality down when slow
    { const T3 = HH.THREE; const box = new T3.BoxGeometry(1, 1, 1); const hn = HH.toon.hullNormals(T3, box).array; let fine = true;
      for (let k = 0; k < hn.length; k += 3) { const l = Math.hypot(hn[k], hn[k + 1], hn[k + 2]); if (!(Math.abs(l - 1) < 1e-4) || Math.abs(Math.abs(hn[k]) - 0.57735) > 1e-3) fine = false; }
      ok("outline normals: a box's corners all push out on the diagonal, so its ink line has no gaps", fine);
      let nanHull = 0; const ink = HH.toon.makeInk(T3); const tmat = () => new T3.MeshBasicMaterial();
      for (let i = 0; i < 200; i++) { const h = HH.creature.buildHatchling(T3, D.surprise("T", 1 + (i % 3), ["eyes", "mouths", "ears", "feet", "fins", "legs"]), tmat); ink.add(h.group); let meshes = 0, hulls = 0;
        h.group.traverse((o) => { if (o.userData.hull) { hulls++; const a = o.geometry.getAttribute("aHull").array; for (let k = 0; k < a.length; k++) if (!Number.isFinite(a[k])) nanHull++; } else if (o.isMesh) meshes++; });
        if (hulls !== meshes) nanHull++; const nb = h.body.geometry.attributes.normal.array; for (let k = 0; k < nb.length; k++) if (!Number.isFinite(nb[k])) nanHull++; h.dispose(); }
      ok("200 random hatchlings: every shape gets one clean outline and smooth body normals", nanHull === 0);
      const st = new HH.story.StoryStage(T3, document.createElement("canvas"), 1280, 800); const l0 = st.level; let t = 1000;
      for (let i = 0; i < 300; i++) { t += 33.4; st.tick(t); } const smooth = st.level === l0;
      for (let i = 0; i < 120; i++) { t += 50; st.tick(t); } const dropped = st.level === l0 + 1 && st.w === Math.floor(1280 * HH.story.STORY_SCALES[st.level]);
      for (let i = 0; i < 2000; i++) { t += 80; st.tick(t); }
      ok(`quality: steady 30 fps keeps it sharp, 20 fps steps down one level (to ${st.w}x${st.h} at the floor), never below Featherweight`, smooth && dropped && st.level === HH.story.STORY_SCALES.length - 1 && st.w === 640);
    }
    ok(`a part dragged on the body lands where the finger is (direction round trip error ${round.toFixed(4)})`, round < 1e-6);
    const s = D.initialSave(); let g = s; g = { ...g, creature: D.freshCreature("A") }; for (let i = 0; i < 9; i++) g = D.gather(g);
    ok("9 berries and no friend: no growth spurt yet", !D.growthReady(g)); g = D.gather({ ...g, friends: ["pip"] });
    ok("10 berries and one friend: growth spurt ready", D.growthReady(g)); g = D.grow(g);
    ok("after the spurt: size 2, bud back to 0, legs drawer open", g.creature.size === 2 && g.bud === 0 && D.unlockedDrawers(g).includes("legs"));
    for (let i = 0; i < 10; i++) g = D.gather(g); ok("the second spurt needs a second friend", !D.growthReady(g));
    g = D.grow({ ...g, friends: ["pip", "bramble"] }); ok("size 3 is the biggest in Dewdrop Hollow", g.creature.size === 3 && !D.growthReady({ ...g, bud: 10, friends: ["pip", "bramble", "lull"] }));
    localStorage.setItem(D.KEY, JSON.stringify({ hazel: { creature: { name: "Old", body: { color: "sky" } } } }));
    const old = D.loadSave("hazel"); ok("an old or partial save loads with defaults filled in", old.creature.name === "Old" && old.creature.body.radii.top === 1 && Array.isArray(old.creature.parts) && old.friends.length === 0);
    ok("Violet never gets the song keyboard: Lull asks her for a dance", D.howFor(D.critterById("lull"), "violet") === "dance" && D.howFor(D.critterById("lull"), "hazel") === "song");
    localStorage.clear();
  }

  const q = (el, id) => el.querySelector(`[data-testid="${id}"]`);
  const click = (node) => { node.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); };
  const byText = (el, re) => [...el.querySelectorAll("button")].find((b) => re.test(b.textContent || "") || re.test(b.getAttribute("aria-label") || ""));
  const until = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(50); } return false; };
  const H = () => w.__hollow ?? globalThis.window.__hollow;
  const walk = async (x, z, ms = 20000) => { H().walkTo(x, z); return until(() => { const s = H().stats(); return Math.hypot(s.x - x, s.z - z) < 0.2; }, ms); };
  const ptr = (node, type, x, y) => { const e = new w.MouseEvent(type, { bubbles: true, clientX: x, clientY: y }); node.dispatchEvent(e); };
  const knobXY = (node) => { const m = /translate\((-?\d+)px, (-?\d+)px\)/.exec(node.style.transform || ""); return m ? [+m[1], +m[2]] : [0, 0]; };

  async function befriendByGame(el, id, profile) {
    const c = D.critterById(id); await walk(c.x - 0.9, c.z);
    await until(() => !!q(el, "hh-friend-panel"), 3000);
    const how = D.howFor(c, profile);
    if (how === "snack") { click(q(el, "hh-give")); return until(() => H().save().friends.includes(id), 4000); }
    click(q(el, "hh-start")); await until(() => H().play() && H().play().phase === "turn", 8000);
    // one wrong answer first: gentle replay, then a hint
    const p0 = H().play(); const wrong = how === "song" ? (p0.seq[0] + 1) % 5 : D.MOVES.find((m) => m !== p0.seq[0]);
    const pick = (v) => how === "song" ? q(el, "hh-flowers").querySelectorAll("button")[v] : byText(q(el, "hh-moves"), new RegExp(`^${v}$`, "i"));
    click(pick(wrong)); await sleep(100);
    const replay = H().play() && H().play().phase === "watch" && H().play().misses === 1;
    await until(() => H().play() && H().play().phase === "turn", 8000);
    const p = H().play(); const hinted = /ring-/.test(pick(p.seq[0]).className);
    for (const v of p.seq) { click(pick(v)); await sleep(150); }
    const made = await until(() => H().save().friends.includes(id), 4000);
    return { made, replay, hinted, kind: how };
  }

  // ======== Hazel
  { const m = HH.mount("hazel"); const el = m.el;
    ok("Hazel: the game loads its 3D scene (stand-in renderer)", await until(() => !!H(), 8000));
    ok("Hazel: a brand-new save starts with the seed-egg", !!q(el, "hh-egg"));
    const stars0 = HH.getState().stars.hazel;
    for (let i = 0; i < 4; i++) { click(q(el, "hh-egg")); await sleep(60); }
    ok("Hazel: four taps hatch it and open the Hatchery", !q(el, "hh-egg") && !!q(el, "hh-hatchery") && !!H().save().creature && H().stats().mode === "hatchery");
    ok("Hazel: hatching earns a star (stars feed Hazelwild berries)", HH.getState().stars.hazel === stars0 + 1);
    await sleep(200);
    // squish: drag the top knob up
    const top = q(el, "hh-knob-top"); const [kx, ky] = knobXY(top); const r0 = H().save().creature.body.radii.top;
    ok(`Hazel: six squish knobs sit on the body (top knob at ${kx},${ky})`, el.querySelectorAll('[data-testid^="hh-knob-"]').length === 6 && kx > 0 && ky > 0);
    ptr(top, "pointerdown", kx, ky); for (let i = 1; i <= 6; i++) { ptr(top, "pointermove", kx, ky - i * 12); await sleep(40); } ptr(top, "pointerup", kx, ky - 72); await sleep(150);
    ok(`Hazel: dragging the top knob up stretches the body (top ${r0} to ${H().save().creature.body.radii.top})`, H().save().creature.body.radii.top > r0 + 0.1);
    click(byText(el, /^Colors$/)); await sleep(60); click(byText(el, /^Sky$/)); await sleep(30); click(byText(el, /^Spots$/)); await sleep(30);
    ok("Hazel: colour and pattern change and save", H().save().creature.body.color === "sky" && H().save().creature.body.pattern === "spots");
    click(byText(el, /^Parts$/)); await sleep(60); click(byText(el, /Fins drawer/)); await sleep(60); click(byText(el, /Add Side fins/)); await sleep(30); click(byText(el, /Feet drawer/)); await sleep(60); click(byText(el, /Add Stubby feet/)); await sleep(30);
    ok("Hazel: fins and feet go on (4 parts: eyes, mouth, fins, feet)", H().save().creature.parts.length === 4);
    click(byText(el, /Legs drawer/)); await sleep(50); ok("Hazel: the legs drawer stays locked until a growth spurt", /Grow bigger/.test((q(el, "hh-msg") || {}).textContent || ""));
    const nameIn = q(el, "hh-name"); ok("Hazel: she can type her hatchling's name", nameIn && nameIn.tagName === "INPUT");
    click(q(el, "hh-done")); await sleep(150);
    ok("Hazel: Go explore! opens Dewdrop Hollow and announces the new ability", H().stats().mode === "world" && /swim|hop/i.test((q(el, "hh-msg") || {}).textContent || ""));
    // berries
    for (const b of D.BERRIES.filter((x) => !x.needs).slice(0, 4)) await walk(b.x, b.z);
    ok(`Hazel: walking onto bushes picks berries (pouch ${H().save().berries})`, H().save().berries >= 4 && (q(el, "hh-berries").textContent || "").includes(String(H().save().berries)));
    const pip = await befriendByGame(el, "pip", "hazel"); ok("Hazel: Pip is befriended with a berry snack", pip === true);
    const br = await befriendByGame(el, "bramble", "hazel"); ok(`Hazel: Bramble's dance: a miss replays it (${br.replay}), then a hint glows (${br.hinted}), then friends`, br.made && br.replay && br.hinted);
    const lu = await befriendByGame(el, "lull", "hazel"); ok(`Hazel: Lull's song on the flower keyboard (${lu.kind}), friends after copying the tune`, lu.made && lu.kind === "song");
    ok("Hazel: each friend earned a star", HH.getState().stars.hazel >= stars0 + 4);
    // growth
    for (const b of D.BERRIES.filter((x) => !x.needs)) { if (H().save().bud >= 10) break; await walk(b.x, b.z); }
    ok(`Hazel: the bud meter fills (${H().save().bud}/10) and a Grow! button appears`, !!(await until(() => !!q(el, "hh-grow"), 3000)));
    click(q(el, "hh-grow")); await sleep(100);
    ok("Hazel: growth spurt: size 2, a note about legs and the gate", H().save().creature.size === 2 && /legs/i.test((q(el, "hh-grew") || {}).textContent || ""));
    click(byText(q(el, "hh-grew"), /Yay/));
    // pond with fins, nook behind the log with feet
    const pondBerry0 = H().save().gathered; await walk(D.BERRIES[10].x, D.BERRIES[10].z);
    ok(`Hazel: with fins she swims into the pond (swimming ${H().stats().swim}) and gets the lily-pad berry`, H().stats().swim && H().save().gathered > pondBerry0);
    const logB0 = H().save().gathered; await walk(17.4, -1.2); const intoNook = await walk(D.BERRIES[11].x, D.BERRIES[11].z);
    ok("Hazel: with feet she hops over the log to the hidden berry", intoNook && H().save().gathered > logB0);
    await walk(26.2, 0); await sleep(150);
    ok("Hazel: after growing, the gate blooms: Clover Meadow coming soon", /Clover Meadow/.test((q(el, "hh-spot") || {}).textContent || ""));
    // journal
    click(byText(el, /Journal/)); await sleep(50);
    ok("Hazel: the Field Journal shows her card with Swim and Hop and three friend cards", !!q(el, "hh-journal") && /Swim/.test(q(el, "hh-my-card").textContent) && /Hop/.test(q(el, "hh-my-card").textContent) && !!q(el, "hh-card-lull"));
    const inp = q(el, "hh-card-pip").querySelector("input"); const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set; setter.call(inp, "Puffy"); inp.dispatchEvent(new w.Event("input", { bubbles: true }));
    ok("Hazel: she names Pip in the Journal and it saves", H().save().names.pip === "Puffy");
    click(byText(q(el, "hh-journal"), /^Done$/));
    const st = H().stats(); ok(`Hazel: draw calls in the hollow stay low (${st.draws} meshes drawn with outlines, target under 200)`, st.draws > 0 && st.draws < 200);
    ok(`Hazel: the Storybook ink outlines are on (${st.outlines} outlined shapes, quality level ${st.quality})`, st.outlines > 40 && st.quality >= 0 && st.quality <= 3);
    ok("Hazel: the main save was not changed except stars", !("hollow" in HH.getState()));
    m.unmount();
    const m2 = HH.mount("hazel"); await until(() => !!H() && !!q(m2.el, "hh-berries"), 8000);
    ok("Hazel: coming back keeps her hatchling, friends and size", !q(m2.el, "hh-egg") && H().save().friends.length === 3 && H().save().creature.size === 2);
    m2.unmount();
  }

  // ======== Violet (3): Surprise me, no fins, Lull asks for a dance with the right move glowing, Hazel's hatchling next door
  { const m = HH.mount("violet"); const el = m.el; await until(() => !!H(), 8000);
    for (let i = 0; i < 4; i++) { click(q(el, "hh-egg")); await sleep(60); }
    ok("Violet: the egg hatches for her too", !!q(el, "hh-hatchery") && !!H().save().creature);
    ok("Violet: her name is shown, not a text box (she can't type yet)", q(el, "hh-name") && q(el, "hh-name").tagName !== "INPUT");
    click(q(el, "hh-surprise")); await sleep(50);
    // make sure she has no fins for the pond check
    let c = H().save().creature; const noFins = { ...c, parts: c.parts.filter((p) => !/fin|feet|legs/.test(p.id)) }; localStorage.setItem(D.KEY, JSON.stringify({ ...JSON.parse(localStorage.getItem(D.KEY)), violet: { ...H().save(), creature: noFins } }));
    m.unmount(); const m2 = HH.mount("violet"); const e2 = m2.el; await until(() => !!H() && !!q(e2, "hh-berries"), 8000);
    ok("Violet: Surprise me made a hatchling with eyes and a mouth", H().save().creature.parts.some((p) => p.id.startsWith("eye")) && H().save().creature.parts.some((p) => p.id.startsWith("mouth")));
    await walk(1.6, -1.0); await sleep(200);
    const tag = q(e2, "hh-sister-tag"); ok(`Violet: Hazel's hatchling lives next door with a name tag ("${tag.textContent}")`, /Hazel's/.test(tag.textContent) && tag.style.display !== "none");
    H().walkTo(D.WORLD.pond.x, D.WORLD.pond.z); const hint = await until(() => /fins/i.test((q(e2, "hh-msg") || {}).textContent || ""), 9000);
    ok(`Violet: without fins the pond stops her at the edge (${H().stats().x.toFixed(1)}, ${H().stats().z.toFixed(1)}) with a friendly hint`, hint && !H().stats().swim);
    await walk(3, -1.4); await walk(1.5, 1.2);
    const pip = await befriendByGame(e2, "pip", "violet"); ok("Violet: Pip with a berry", pip === true);
    const lu = await befriendByGame(e2, "lull", "violet"); ok(`Violet: Lull asks her for a dance (${lu.kind}) and the right move glows (${lu.hinted})`, lu.made && lu.kind === "dance" && lu.hinted);
    ok("Violet: her save is separate from Hazel's", H().save().friends.length === 2 && D.loadSave("hazel").friends.length === 3);
    m2.unmount();
  }
  ok(`no errors logged ${JSON.stringify(errors.slice(0, 5))}`, errors.length === 0);
  console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
  console.error = origErr; process.exit(fails ? 1 : 0);
})().catch((e) => { console.log("FAIL crashed: " + (e && e.stack || e)); process.exit(1); });
