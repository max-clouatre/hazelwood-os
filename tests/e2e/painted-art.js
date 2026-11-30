// Painted art (lib/art.ts, project/PLAN-ART.md): the home cards, the "Who is playing?" mascots, Sink or Float and
// Magnet Mystery show a painted picture where the build has one and the emoji where it does not. Works with any
// number of paintings in the build, including none. The Grown-up switch turns paintings off and on.
const { serve, ROOT, OUT, ok } = require('../lib');
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ART = path.join(ROOT, 'app', 'src', 'art');
const have = (key) => fs.existsSync(path.join(ART, key + '.webp'));

(async () => {
  const server = await serve(path.join(ROOT, 'docs'));
  const b = await chromium.launch();
  const errs = [];
  for (const vp of [{ width: 960, height: 600, tag: 'tablet' }, { width: 390, height: 844, tag: 'phone' }]) {
    const p = await (await b.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: true })).newPage();
    p.on('pageerror', (e) => errs.push(String(e)));
    await p.addInitScript(() => { if (window.speechSynthesis) window.speechSynthesis.speak = () => {}; });
    await p.goto(server.url + '/'); await p.waitForTimeout(800);

    // Who is playing?
    for (const id of ['hazel', 'violet']) {
      const img = p.locator(`img[data-art="mascots/${id}"]`);
      ok(`[${vp.tag}] ${id} mascot is ${have('mascots/' + id) ? 'painted' : 'the emoji'}`, (await img.count()) === (have('mascots/' + id) ? 1 : 0));
    }
    await p.screenshot({ path: path.join(OUT, 'shots', `painted-art-picker-${vp.tag}.png`) });

    // Home cards, both girls
    for (const kid of ['Hazel', 'Violet']) {
      await p.getByText(kid, { exact: true }).click(); await p.waitForTimeout(900);
      const shown = await p.locator('img[data-art^="cards/"]').evaluateAll((els) => els.map((e) => ({ key: e.getAttribute('data-art'), w: e.naturalWidth })));
      const cards = await p.locator('button.anim-pop').count();
      ok(`[${vp.tag}] ${kid}: painted cards load (${shown.length} of ${cards})`, shown.every((s) => s.w > 0 && have(s.key)));
      const emojiCards = await p.locator('button.anim-pop span.emoji').count();
      ok(`[${vp.tag}] ${kid}: every card has a picture or an emoji`, shown.length + emojiCards >= cards);
      const wide = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      ok(`[${vp.tag}] ${kid}: nothing overflows sideways`, !wide);
      await p.screenshot({ path: path.join(OUT, 'shots', `painted-art-home-${kid.toLowerCase()}-${vp.tag}.png`) });
      if (kid === 'Hazel') {
        await p.getByText('Sink or Float?').first().click(); await p.waitForTimeout(900);
        const thing = await p.locator('img[data-art^="things/"]').evaluateAll((els) => els.map((e) => ({ key: e.getAttribute('data-art'), w: e.naturalWidth })));
        const emo = await p.locator('span.emoji.text-7xl').count();
        ok(`[${vp.tag}] Sink or Float shows its item (${thing.length ? thing[0].key : 'emoji'})`, (thing.length === 1 && thing[0].w > 0) || emo === 1);
        await p.screenshot({ path: path.join(OUT, 'shots', `painted-art-sinkfloat-${vp.tag}.png`) });
        await p.goBack().catch(() => {});
        await p.goto(server.url + '/'); await p.waitForTimeout(600);
        await p.getByText('Hazel', { exact: true }).click(); await p.waitForTimeout(600);
        await p.getByText('Magnet Mystery').first().click(); await p.waitForTimeout(900);
        const mag = await p.locator('img[data-art="things/magnet"]').count();
        ok(`[${vp.tag}] Magnet Mystery magnet is ${have('things/magnet') ? 'painted' : 'the emoji'}`, mag === (have('things/magnet') ? 1 : 0));
        await p.screenshot({ path: path.join(OUT, 'shots', `painted-art-magnet-${vp.tag}.png`) });
      }
      await p.goto(server.url + '/'); await p.waitForTimeout(600);
    }

    if (vp.tag === 'tablet') {
      // Grown-up switch: off shows emoji everywhere, on brings paintings back, and it survives a reload.
      await p.getByLabel('Grown-up settings').click(); await p.waitForTimeout(300);
      const q = await p.locator('p.text-5xl').innerText(); const [a, c] = q.match(/(\d+) × (\d+)/).slice(1).map(Number);
      await p.getByRole('button', { name: String(a * c), exact: true }).click(); await p.waitForTimeout(300);
      const box = p.getByTestId('painted-art');
      ok('[tablet] painted pictures switch starts on', await box.isChecked());
      await box.uncheck(); await p.getByRole('button', { name: 'Done' }).click(); await p.waitForTimeout(300);
      ok('[tablet] switch off: no painted pictures on the picker', (await p.locator('img[data-art]').count()) === 0);
      await p.reload(); await p.waitForTimeout(600);
      const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('hwos:v1')).paintedArt);
      ok('[tablet] switch is saved', saved === false);
      await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('hwos:v1')); delete s.paintedArt; localStorage.setItem('hwos:v1', JSON.stringify(s)); });
      await p.reload(); await p.waitForTimeout(600);
      const anyArt = have('mascots/hazel') || have('mascots/violet');
      ok('[tablet] an old save without the field gets paintings on', (await p.locator('img[data-art]').count() > 0) === anyArt);
    }
    await p.context().close();
  }
  ok('no page errors ' + JSON.stringify(errs), errs.length === 0);
  await b.close(); server.close();
})();
