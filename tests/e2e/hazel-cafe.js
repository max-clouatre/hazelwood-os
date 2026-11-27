// Hazel's Cafe: written orders, ticket checks, typing the total, counting change, tips, a whole day, cafe stars and
// level unlocks, the make-a-drink step, old saves, and layouts. Math.random is seeded so runs repeat.
const path = require('path');
const { BASE, OUT, ok } = require('../lib');
const { chromium } = require('playwright');
const SIZES = process.env.FULL ? [[960, 600], [600, 960], [800, 480], [390, 844]] : [[960, 600], [390, 844], [800, 480]];
const VAL = { p1: 1, n5: 5, d10: 10, q25: 25, b100: 100, b500: 500, b1000: 1000, b2000: 2000 };
const shot = (p, n) => p.screenshot({ path: path.join(OUT, 'shots', `hazel-cafe-${n}.png`) });
const overflow = (p) => p.evaluate(() => {
  const W = innerWidth, H = innerHeight;
  return [...document.querySelectorAll('button,p,svg')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 2 || r.bottom > H + 2 || r.left < -2 || r.top < -2) && !e.closest('.overflow-y-auto,.overflow-x-auto,.overflow-auto'); }).length;
});
const save = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('hwos:v1') || '{}'));
const phase = (p) => p.getAttribute('[data-testid=hazel-cafe]', 'data-phase');
const wants = async (p) => JSON.parse(await p.getAttribute('[data-testid=customer]', 'data-wants'));
const seedRandom = () => { let s = 12345; Math.random = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; };

async function makeDrink(p, d) {
  await p.click('[data-item=mydrink]'); await p.waitForTimeout(200);
  await p.click(`[data-cup=${d.cup}]`); await p.click(`[data-flavor=${d.flavor}]`);
  for (const t of ['whip', 'sprinkles', 'marsh', 'cherry', 'straw']) {
    const on = await p.$eval(`[data-top=${t}]`, (e) => e.className.indexOf('bg-mustard') >= 0);
    if (on !== (d.tops.indexOf(t) >= 0)) await p.click(`[data-top=${t}]`);
  }
  await p.click('[data-testid=add-drink]'); await p.waitForTimeout(200);
}

/** Serve the customer on screen correctly. Returns { drink } so the test knows what it saw. */
async function serveOne(p, tag, { check = false, drinkTest = false } = {}) {
  const w = await wants(p);
  const drink = w.find((x) => x.drink);
  if (drink && drinkTest) { // a wrong drink first: the customer explains what is wrong and it stays off the ticket
    await p.click('[data-item=mydrink]'); await p.waitForTimeout(200);
    await p.click(`[data-cup=${drink.drink.cup === 'mug' ? 'glass' : 'mug'}]`); await p.click('[data-testid=add-drink]'); await p.waitForTimeout(200);
    ok(`${tag} a wrong drink is explained, not added`, !!(await p.$('[data-testid=builder]')) && /warm|cold/.test(await p.textContent('[data-testid=drink-note]')));
    await shot(p, `${tag}-builder`); ok(`${tag} builder fits`, (await overflow(p)) === 0);
    await p.click('[aria-label=Close]'); await p.waitForTimeout(150);
  }
  for (const x of w) {
    if (x.drink) await makeDrink(p, x.drink);
    else for (let i = 0; i < x.qty; i++) await p.click(`[data-item=${x.id}]`);
  }
  if (drink && drinkTest) ok(`${tag} the right drink goes on the ticket`, !(await p.$('[data-testid=builder]')) && (await p.$$('[data-row=mydrink]')).length === 1);
  await p.click('[data-testid=ring]'); await p.waitForTimeout(250);
  if (check) ok(`${tag} a correct ticket moves to the total`, (await phase(p)) === 'total');
  const answer = +(await p.textContent('[data-testid=answer]'));
  for (const d of String(answer)) await p.click(`[data-key="${d}"]`);
  await p.click('[data-testid=enter]'); await p.waitForTimeout(400);
  if ((await phase(p)) === 'change' && !(await p.$('[data-testid=exact]'))) {
    const paid = Math.round(parseFloat((await p.textContent('[data-testid=paid]')).replace('$', '')) * 100);
    let left = paid - answer;
    const kinds = (await p.$$eval('[data-give]', (els) => els.map((e) => e.getAttribute('data-give')))).sort((a, b) => VAL[b] - VAL[a]);
    for (const k of kinds) while (left >= VAL[k]) { await p.click(`[data-give=${k}]`); left -= VAL[k]; }
    await p.click('[data-testid=hand-over]'); await p.waitForTimeout(300);
  } else {
    await p.waitForTimeout(2600); // exact money: the sale finishes by itself
  }
  return { drink: !!drink };
}

(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [w, h] of SIZES) {
    const tag = `${w}x${h}`;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, serviceWorkers: 'block' }); const p = await ctx.newPage();
    await p.addInitScript(seedRandom);
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    // an old-shaped save (no hazelCafe field) must load
    await p.addInitScript(() => { if (!localStorage.getItem('hwos:v1')) localStorage.setItem('hwos:v1', JSON.stringify({ stars: { hazel: 4, violet: 2 }, sound: false })); });
    await p.goto(BASE + '/'); await p.waitForTimeout(400);
    await p.getByText('Hazel', { exact: true }).first().click(); await p.waitForTimeout(400);
    await p.getByText("Hazel's Cafe", { exact: true }).first().click(); await p.waitForTimeout(500);
    ok(`${tag} door loads an old save with 0 cafe stars`, (await p.textContent('[data-testid=cafe-stars]')).trim() === '0');
    ok(`${tag} door shows 4 levels, only the first open`, (await p.$$('[data-testid=door] [data-level]')).length === 4 && (await p.$$('[data-testid=door] [data-level]:not([disabled])')).length === 1);
    await shot(p, `${tag}-door`); ok(`${tag} door fits`, (await overflow(p)) === 0);

    // ---- level 1, customer 1: a wrong ticket is caught, a wrong total is caught, change is counted ----
    await p.click('[data-testid=door] [data-level="1"]'); await p.waitForTimeout(500);
    ok(`${tag} a written order shows`, /please[?.]$/.test((await p.textContent('[data-testid=order-text]')).trim()));
    const w1 = await wants(p);
    const extra = ['lemonade', 'cookie', 'juice', 'donut', 'muffin', 'icecream'].find((x) => !w1.some((y) => y.id === x));
    await p.click(`[data-item=${extra}]`);
    await shot(p, `${tag}-order`); ok(`${tag} order screen fits`, (await overflow(p)) === 0);
    await p.click('[data-testid=ring]'); await p.waitForTimeout(250);
    ok(`${tag} an item nobody asked for is caught`, (await phase(p)) === 'order' && /didn't ask|asked for/.test(await p.textContent('[data-testid=said]')));
    await p.click(`[data-row=${extra}]`); await p.waitForTimeout(150);
    for (const x of w1) for (let i = 0; i < x.qty; i++) await p.click(`[data-item=${x.id}]`);
    await p.click('[data-testid=ring]'); await p.waitForTimeout(250);
    ok(`${tag} the right ticket moves on to the total`, (await phase(p)) === 'total');
    const answer = +(await p.textContent('[data-testid=answer]'));
    await p.click('[data-key="9"]'); await p.click('[data-key="9"]'); await p.click('[data-testid=enter]'); await p.waitForTimeout(200);
    ok(`${tag} a wrong total is caught`, (await phase(p)) === 'total' && /less|more/.test(await p.textContent('[data-testid=said]')));
    await p.click('[data-key=clear]');
    await p.click('[data-testid=hint]'); await p.waitForTimeout(100);
    ok(`${tag} hint 1 lines up the prices`, !!(await p.$('[data-testid=hint1]')));
    await shot(p, `${tag}-total`); ok(`${tag} total screen fits`, (await overflow(p)) === 0);
    for (const d of String(answer)) await p.click(`[data-key="${d}"]`);
    ok(`${tag} the register shows what she typed`, (await p.textContent('[data-testid=display]')).trim() === `$${Math.floor(answer / 100)}.${String(answer % 100).padStart(2, '0')}`);
    await p.click('[data-testid=enter]'); await p.waitForTimeout(400);
    let ph = await phase(p);
    if (ph === 'change' && !(await p.$('[data-testid=exact]'))) {
      ok(`${tag} the register does not show the change`, !(await p.$('[data-testid=countup]')) && !/Change \$/.test(await p.textContent('[data-testid=change]')));
      await p.click('[data-testid=hand-over]'); await p.waitForTimeout(200);
      ok(`${tag} no change is caught`, (await phase(p)) === 'change');
      await p.click('[data-testid=hint]'); await p.waitForTimeout(100);
      ok(`${tag} hint 1 counts up`, !!(await p.$('[data-testid=countup]')));
      await p.click('[data-testid=hint]'); await p.waitForTimeout(100);
      ok(`${tag} hint 2 suggests the next piece`, !!(await p.$('[data-testid=next-piece]')));
      await shot(p, `${tag}-change`); ok(`${tag} change screen fits`, (await overflow(p)) === 0);
      const paid = Math.round(parseFloat((await p.textContent('[data-testid=paid]')).replace('$', '')) * 100);
      await p.click('[data-give=b500]'); if (paid - answer < 500) { await p.click('[data-testid=hand-over]'); await p.waitForTimeout(200); ok(`${tag} too much change is caught`, (await phase(p)) === 'change'); await p.click('[data-testid=given] button'); }
      let left = paid - answer - (paid - answer >= 500 ? 500 : 0);
      for (const k of ['b500', 'b100']) while (left >= VAL[k]) { await p.click(`[data-give=${k}]`); left -= VAL[k]; }
      const before = (await save(p)).stars.hazel;
      await p.click('[data-testid=hand-over]'); await p.waitForTimeout(300);
      ph = await phase(p);
      ok(`${tag} exact change finishes the sale and earns a star`, ph === 'thanks' && (await save(p)).stars.hazel === before + 1);
    } else {
      await p.waitForTimeout(2600); ph = await phase(p);
      ok(`${tag} exact money finishes by itself`, ph === 'thanks');
    }
    await shot(p, `${tag}-receipt`); ok(`${tag} receipt fits`, (await overflow(p)) === 0);

    // ---- the rest of the day, served smoothly ----
    await p.click('[data-testid=next]'); await p.waitForTimeout(300);
    for (let i = 1; i < 5; i++) { await serveOne(p, tag); await p.click('[data-testid=next]'); await p.waitForTimeout(300); }
    ok(`${tag} after 5 customers the cafe closes`, (await phase(p)) === 'closed');
    const s1 = (await save(p)).hazelCafe;
    const dayStars = +(await p.getAttribute('[data-testid=day-stars]', 'data-stars'));
    ok(`${tag} the day earns 2 cafe stars (4 of 5 smooth) and is saved`, dayStars === 2 && s1.stars === 2 && s1.days === 1 && s1.savings > 0);
    await shot(p, `${tag}-closed`); ok(`${tag} closing screen fits`, (await overflow(p)) === 0);

    // ---- a second day unlocks the Bake Shop ----
    await p.click('[data-testid=again]'); await p.waitForTimeout(400);
    for (let i = 0; i < 5; i++) { await serveOne(p, tag); await p.click('[data-testid=next]'); await p.waitForTimeout(300); }
    const s2 = (await save(p)).hazelCafe;
    ok(`${tag} a smooth day earns 3 stars and opens the Bake Shop`, s2.stars === 5 && /Bake Shop/.test(await p.textContent('[data-testid=closed]')));

    // ---- Corner Cafe and Grand Cafe: specials, made drinks, coins ----
    await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('hwos:v1')); s.hazelCafe.stars = 20; localStorage.setItem('hwos:v1', JSON.stringify(s)); });
    await p.reload(); await p.waitForTimeout(400);
    await p.getByText('Hazel', { exact: true }).first().click(); await p.waitForTimeout(300);
    await p.getByText("Hazel's Cafe", { exact: true }).first().click(); await p.waitForTimeout(400);
    ok(`${tag} with 20 cafe stars every level is open`, (await p.$$('[data-testid=door] [data-level]:not([disabled])')).length === 4);
    let sawDrink = false, served = 0;
    for (const lv of ['3', '4']) {
      await p.click(`[data-testid=door] [data-level="${lv}"]`); await p.waitForTimeout(400);
      if (lv === '3') { ok(`${tag} the Corner Cafe has a special`, !!(await p.$('[data-testid=special]'))); await shot(p, `${tag}-menu-l3`); ok(`${tag} level 3 menu fits`, (await overflow(p)) === 0); }
      const n = lv === '3' ? 5 : 6;
      for (let i = 0; i < n; i++) {
        const r = await serveOne(p, `${tag} L${lv}`, { drinkTest: !sawDrink });
        if (r.drink) sawDrink = true;
        served++;
        await p.click('[data-testid=next]'); await p.waitForTimeout(300);
      }
      ok(`${tag} level ${lv} day closes`, (await phase(p)) === 'closed');
      await p.click('text=Door'); await p.waitForTimeout(300);
    }
    ok(`${tag} a made-drink order came up and was served`, sawDrink);
    await ctx.close();
  }
  ok('no console or page errors ' + JSON.stringify(errs.slice(0, 3)), errs.length === 0);
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
