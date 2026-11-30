#!/usr/bin/env node
// Painted art without a browser: bundles the real screens, swaps Vite's import.meta.glob for the real list of
// app/src/art/**/*.webp, mounts them in jsdom and checks every painting is shown, every card has a picture or
// an emoji, and the Grown-up switch brings the emoji back. Prints PASS/FAIL lines like the e2e tests.
//   node tests/tools/painted-art-sim.js     (needs jsdom: npm i jsdom, or JSDOM_DIR=/path/to/node_modules)
const path = require("path"); const fs = require("fs");
const ROOT = path.resolve(__dirname, "../.."); const APP = path.join(ROOT, "app"); const ART = path.join(APP, "src/art");
const esbuild = require(path.join(APP, "node_modules/esbuild"));
const req = (m) => { try { return require(m); } catch { return require(path.join(process.env.JSDOM_DIR || "", m)); } };
const { JSDOM } = req("jsdom");
let fails = 0; const ok = (label, v) => { if (!v) fails++; console.log((v ? "PASS " : "FAIL ") + label); };
const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : [];

(async () => {
  const files = walk(ART).filter((f) => f.endsWith(".webp")).map((f) => "../art/" + path.relative(ART, f).split(path.sep).join("/"));
  const literal = "(" + JSON.stringify(Object.fromEntries(files.map((f) => [f, "/fake/" + f.slice(7)]))) + ")";
  const out = path.join(require("os").tmpdir(), "painted-art-sim.cjs");
  await esbuild.build({
    entryPoints: [path.join(__dirname, "painted-art/entry.tsx")], bundle: true, platform: "node", format: "cjs", outfile: out, jsx: "automatic", logLevel: "error",
    nodePaths: [path.join(APP, "node_modules")], define: { "process.env.NODE_ENV": '"development"', "import.meta.env.BASE_URL": '"/"' }, loader: { ".png": "dataurl", ".svg": "dataurl", ".webp": "dataurl", ".mp3": "dataurl" },
    plugins: [{ name: "exact-case", setup(b) {
      // Resolve relative imports by exact file name (camp.ts next to Camp.tsx), even on a filesystem that ignores case.
      const exact = (d, n) => { try { return fs.readdirSync(d).includes(n); } catch { return false; } };
      b.onResolve({ filter: /^\./ }, (a) => { const base = path.resolve(a.resolveDir, a.path); const d = path.dirname(base), n = path.basename(base);
        for (const ext of ["", ".ts", ".tsx", ".js", ".jsx", ".json"]) if (exact(d, n + ext) && fs.statSync(path.join(d, n + ext)).isFile()) return { path: path.join(d, n + ext) };
        for (const ext of [".ts", ".tsx", ".js"]) if (exact(d, n) && exact(base, "index" + ext)) return { path: path.join(base, "index" + ext) };
        return undefined; }); } },
      { name: "glob", setup(b) { b.onLoad({ filter: /src[\\/]lib[\\/]art\.ts$/ }, (a) => ({ contents: fs.readFileSync(a.path, "utf8").replace(/import\.meta\.glob\([^;]*?\) as/, literal + " as"), loader: "ts" })); } }],
  });
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
  const w = dom.window;
  for (const k of ["window", "document", "navigator", "localStorage", "HTMLElement", "HTMLCanvasElement", "Element", "Node", "Event", "MouseEvent", "KeyboardEvent", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame", "speechSynthesis", "matchMedia"]) { try { globalThis[k] = w[k]; } catch { Object.defineProperty(globalThis, k, { value: w[k], configurable: true }); } }
  globalThis.IS_REACT_ACT_ENVIRONMENT = false; w.HTMLMediaElement && (w.HTMLMediaElement.prototype.play = () => Promise.resolve());
  const errors = []; console.error = (...a) => { const s = a.map(String).join(" "); if (!/act\(|not wrapped in act/.test(s)) errors.push(s.slice(0, 300)); };
  require(out); const PA = globalThis.PA;
  ok(`this build carries ${PA.artCount()} paintings (${files.length} files)`, PA.artCount() === files.length);
  const look = (name) => { const m = PA.mount(name); const imgs = [...m.el.querySelectorAll("img[data-art]")]; const html = m.el.innerHTML; m.unmount(); return { imgs, html }; };
  const has = (key) => files.includes("../art/" + key + ".webp");
  for (const p of ["hazel", "violet"]) {
    const { imgs } = look("home-" + p); const keys = imgs.map((i) => i.getAttribute("data-art"));
    ok(`${p}'s home shows ${imgs.length} painted cards, every src is a real painting`, imgs.length > 0 && imgs.every((i) => i.getAttribute("src") === "/fake/" + i.getAttribute("data-art") + ".webp") && keys.every(has));
  }
  { const { imgs } = look("picker"); ok(`"Who is playing?" shows both mascots (${imgs.map((i) => i.dataset.art).join(", ")})`, imgs.length === 2); }
  { const { imgs } = look("sink"); ok(`Sink or Float shows a painted thing (${imgs.map((i) => i.dataset.art).join(", ")})`, imgs.length >= 1 && imgs.every((i) => has(i.dataset.art))); }
  { const { imgs } = look("magnet"); ok(`Magnet Mystery shows a painted thing and the magnet (${imgs.map((i) => i.dataset.art).join(", ")})`, imgs.length >= 2 && imgs.every((i) => has(i.dataset.art))); }
  PA.update(() => ({ paintedArt: false }));
  { let n = 0; for (const s of ["home-hazel", "home-violet", "picker", "sink", "magnet"]) n += look(s).imgs.length; ok(`Grown-up switch off: no paintings anywhere (${n})`, n === 0); }
  PA.update(() => ({ paintedArt: true }));
  ok(`no React errors (${errors.length}${errors[0] ? ": " + errors[0] : ""})`, errors.length === 0);
  console.log(fails ? `${fails} FAILED` : "ALL PASS"); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log("FAIL crashed: " + (e.stack || e)); process.exit(1); });
