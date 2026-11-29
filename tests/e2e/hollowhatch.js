// Hollowhatch: hatch the seed-egg, shape the hatchling, explore Dewdrop Hollow, pick berries, befriend Pip, real WebGL frame rate,
// layouts on tablet and phone, and a gentle screen without WebGL. (The full playthrough of every friend and growth runs without a
// browser in tests/tools/hollowhatch-sim.js.)
const { serve, ROOT, OUT, ok } = require('../lib');
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const server = await serve(path.join(ROOT, 'docs'));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const save = (p) => p.evaluate((who) => (JSON.parse(localStorage.getItem('hwos:hollow') || '{}'))[who] || {}, p.__who);
  for (const [who, label, vp] of [['Hazel', 'tablet', { width: 960, height: 600 }], ['Violet', 'phone', { width: 390, height: 844 }]]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: true }); const p = await ctx.newPage(); p.__who = who.toLowerCase(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(server.url + '/'); await p.waitForTimeout(500);
    await p.getByText(who, { exact: true }).click(); await p.waitForTimeout(300);
    await p.getByText('Hollowhatch').first().click(); await p.waitForTimeout(3500);
    ok(`${label}/${who}: Hollowhatch opens on the seed-egg`, await p.getByTestId('hh-egg').isVisible());
    await p.screenshot({ path: `${OUT}/shots/hollowhatch-egg-${label}.png` });
    for (let i = 0; i < 4; i++) { await p.getByTestId('hh-egg').click(); await p.waitForTimeout(150); }
    ok(`${label}: it hatches into the Hatchery with a 3D canvas`, (await p.getByTestId('hh-hatchery').isVisible()) && (await p.getByTestId('hh-view').locator('canvas').count()) === 1);
    ok(`${label}: six squish knobs`, (await p.locator('[data-testid^="hh-knob-"]').count()) === 6);
    await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/shots/hollowhatch-hatchery-${label}.png` });
    await p.getByRole('button', { name: 'Parts' }).click(); await p.getByRole('button', { name: 'Fins drawer' }).click(); await p.getByRole('button', { name: 'Add Side fins' }).click();
    ok(`${label}: adding fins saves`, (await save(p)).creature.parts.some((x) => x.id === 'fin-side'));
    await p.getByTestId('hh-done').click(); await p.waitForTimeout(2500);
    const st = await p.evaluate(() => window.__hollow.stats());
    ok(`${label}: Dewdrop Hollow renders (${st.w}x${st.h} pixels, ${st.fps} fps, ${st.draws} draws)`, st.mode === 'world' && st.w > 100 && st.w <= 420 && st.fps >= 10);
    await p.screenshot({ path: `${OUT}/shots/hollowhatch-world-${label}.png` });
    // tap the grass: the hatchling walks
    const box = await p.getByTestId('hh-view').boundingBox(); await p.mouse.click(box.x + box.width * 0.75, box.y + box.height * 0.6); await p.waitForTimeout(1500);
    ok(`${label}: tapping the grass walks the hatchling`, (await p.evaluate(() => window.__hollow.stats().x)) > 0.5);
    await p.evaluate(() => window.__hollow.walkTo(1.5, 1.2)); await p.waitForTimeout(2500); await p.evaluate(() => window.__hollow.walkTo(4.1, -0.6)); await p.waitForTimeout(2500);
    ok(`${label}: picked a berry and met Pip`, (await save(p)).berries >= 1 && (await p.getByTestId('hh-friend-panel').isVisible()));
    await p.getByTestId('hh-give').click(); await p.waitForTimeout(1200);
    ok(`${label}: Pip became a friend`, ((await save(p)).friends || []).includes('pip'));
    ok(`${label}: no horizontal overflow`, await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    ok(`${label}: no page errors ${JSON.stringify(errs)}`, errs.length === 0);
    await ctx.close();
  }
  { const ctx = await b.newContext({ viewport: { width: 960, height: 600 } }); const p = await ctx.newPage();
    await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    await p.goto(server.url + '/'); await p.waitForTimeout(400); await p.getByText('Hazel', { exact: true }).click(); await p.getByText('Hollowhatch').first().click(); await p.waitForTimeout(2500);
    ok('no WebGL: a gentle screen, not a crash', await p.getByTestId('hh-flat').isVisible()); await ctx.close(); }
  await b.close(); server.close();
})();
