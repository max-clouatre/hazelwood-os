// Violet's Cafe: take an order, pay with play money, give change, get a receipt and a star; animal friends; make-a-drink; layouts.
const path = require('path');
const { BASE, OUT, ok } = require('../lib');
const { chromium } = require('playwright');
const SIZES = process.env.FULL ? [[960, 600], [600, 960], [800, 480], [390, 844]] : [[960, 600], [390, 844], [800, 480]];
const shot = (p, n) => p.screenshot({ path: path.join(OUT, 'shots', `cafe-${n}.png`) });
const overflow = (p) => p.evaluate(() => {
  const W = innerWidth, H = innerHeight;
  return [...document.querySelectorAll('button,p,svg')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 2 || r.bottom > H + 2 || r.left < -2 || r.top < -2) && !e.closest('.overflow-y-auto,.overflow-x-auto,.overflow-auto'); }).length;
});
const stars = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('hwos:v1') || '{}').stars?.violet || 0);
const phase = (p) => p.getAttribute('[data-testid=cafe]', 'data-phase');

(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [w, h] of SIZES) {
    const tag = `${w}x${h}`;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, serviceWorkers: 'block' }); const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await p.goto(BASE + '/'); await p.waitForTimeout(400);
    await p.getByText('Violet', { exact: true }).first().click(); await p.waitForTimeout(400);
    await p.getByText("Violet's Cafe", { exact: true }).first().click(); await p.waitForTimeout(500);
    ok(`${tag} door shows two ways to play`, (await p.$$('[data-testid^=mode-]')).length === 2);
    await shot(p, `${tag}-door`); ok(`${tag} door fits`, (await overflow(p)) === 0);

    // ---- a grown-up orders: cookie (1) + donut (2) = 3, pays exactly ----
    await p.click('[data-testid=mode-grownup]'); await p.waitForTimeout(500);
    await p.click('[data-item=cookie]'); await p.click('[data-item=donut]'); await p.click('[data-item=cookie]'); await p.waitForTimeout(300);
    ok(`${tag} total adds up (1+2+1=4)`, (await p.textContent('[data-testid=total]')).trim() === '4');
    await shot(p, `${tag}-order`); ok(`${tag} order screen fits`, (await overflow(p)) === 0);
    await p.click('[aria-label="Remove cookie"]'); await p.waitForTimeout(200);
    ok(`${tag} tapping a ticket row takes one off`, (await p.textContent('[data-testid=total]')).trim() === '3');
    await p.click('[data-testid=pay]'); await p.waitForTimeout(400);
    ok(`${tag} pay opens the register`, (await phase(p)) === 'pay');
    await p.click('[data-testid=ring]'); await p.waitForTimeout(200);
    ok(`${tag} ringing up with no money stays on pay`, (await phase(p)) === 'pay');
    for (let i = 0; i < 3; i++) await p.click('[data-pay=c1]');
    await p.waitForTimeout(200);
    ok(`${tag} paid counts coins`, (await p.textContent('[data-testid=paid]')).trim() === '3');
    await shot(p, `${tag}-pay`); ok(`${tag} pay screen fits`, (await overflow(p)) === 0);
    const before = await stars(p);
    await p.click('[data-testid=ring]'); await p.waitForTimeout(1700);
    ok(`${tag} exact money goes straight to the receipt`, (await phase(p)) === 'receipt');
    ok(`${tag} a sale earns a star`, (await stars(p)) === before + 1);
    await shot(p, `${tag}-receipt`); ok(`${tag} receipt fits`, (await overflow(p)) === 0);

    // ---- change: muffin (2) paid with a 5 -> give back 3 ----
    await p.click('[data-testid=next]'); await p.waitForTimeout(300);
    await p.click('[data-item=muffin]'); await p.click('[data-testid=pay]'); await p.waitForTimeout(300);
    await p.click('[data-pay=b5]'); await p.click('[data-testid=ring]'); await p.waitForTimeout(800);
    ok(`${tag} overpaying asks for change`, (await phase(p)) === 'change' && (await p.textContent('[data-testid=change-due]')).trim() === '3');
    await shot(p, `${tag}-change`); ok(`${tag} change screen fits`, (await overflow(p)) === 0);
    await p.click('[data-give=b5]'); await p.waitForTimeout(500);
    ok(`${tag} too much change is refused`, (await phase(p)) === 'change');
    for (let i = 0; i < 3; i++) await p.click('[data-give=c1]');
    await p.waitForTimeout(1700);
    ok(`${tag} exact change finishes the sale`, (await phase(p)) === 'receipt' && /Change/.test(await p.textContent('[data-testid=receipt]')));

    // ---- make a drink ----
    await p.click('[data-testid=next]'); await p.waitForTimeout(300);
    await p.click('[data-item=mydrink]'); await p.waitForTimeout(300);
    ok(`${tag} make-a-drink opens`, !!(await p.$('[data-testid=builder]')));
    await p.click('[data-cup=mug]'); await p.click('[data-flavor=choc]'); await p.click('[data-top=marsh]'); await p.click('[data-top=sprinkles]');
    await shot(p, `${tag}-builder`); ok(`${tag} builder fits`, (await overflow(p)) === 0);
    await p.click('[data-testid=add-drink]'); await p.waitForTimeout(300);
    ok(`${tag} made drink goes on the order for 3`, !(await p.$('[data-testid=builder]')) && (await p.textContent('[data-testid=total]')).trim() === '3');

    // ---- animal friends ----
    await p.click('[aria-label="Cafe door"]'); await p.waitForTimeout(300);
    await p.click('[data-testid=mode-animals]'); await p.waitForTimeout(600);
    const want = await p.$$eval('[data-want]', (els) => els.map((e) => e.getAttribute('data-want')));
    ok(`${tag} a friend wants something`, want.length >= 1);
    const wrong = ['cookie', 'milk', 'juice', 'cupcake'].find((x) => want.indexOf(x) < 0);
    await p.click(`[data-item=${wrong}]`); await p.waitForTimeout(200);
    await shot(p, `${tag}-animal`); ok(`${tag} animal order screen fits`, (await overflow(p)) === 0);
    for (const x of want) await p.click(`[data-item=${x}]`);
    await p.waitForTimeout(200);
    await p.click('[data-testid=pay]'); await p.waitForTimeout(3500);
    await p.click('[data-testid=ring]'); await p.waitForTimeout(900);
    if ((await phase(p)) === 'change') {
      const due = +(await p.textContent('[data-testid=change-due]')).trim();
      for (let i = 0; i < due; i++) await p.click('[data-give=c1]');
    }
    await p.waitForTimeout(1700);
    ok(`${tag} serving a friend reaches the receipt (wrong item was not added)`, (await phase(p)) === 'receipt' && (await p.$$('[data-testid=receipt] svg')).length >= 1);
    await shot(p, `${tag}-animal-receipt`);
    await p.click('[data-testid=next]'); await p.waitForTimeout(500);
    ok(`${tag} next friend arrives`, (await phase(p)) === 'order' && (await p.$$('[data-want]')).length >= 1);
    await ctx.close();
  }
  ok('no console or page errors ' + JSON.stringify(errs.slice(0, 3)), errs.length === 0);
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
