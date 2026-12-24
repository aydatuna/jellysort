// Plays every order in a real browser by carrying the jelly and by tapping arrows in turn, using the solver's shortest route.
// CHROME=/path/to/chrome OUT=folder/for/screenshots PARTS=4 node test.js [part]
const { chromium } = require('playwright-core'), S = require('./src/solver.js');
const OUT = process.env.OUT || '/tmp', part = process.argv[2] === undefined ? null : +process.argv[2];
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }), errors = [], bad = [];
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('file://' + __dirname + '/docs/index.html'); await page.waitForTimeout(500);
  const cdp = await page.context().newCDPSession(page), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const state = () => page.evaluate(() => game.state), N = await page.evaluate(() => LEVELS.length); let ok = 0;
  for (let l = 0; l < N; l++) {
    if (part !== null && l % (+process.env.PARTS || 4) !== part) continue;
    await page.evaluate(l => game.start(l), l); await page.waitForTimeout(1300); await page.screenshot({ path: `${OUT}/o${l + 1}.png` });
    const L = await page.evaluate(() => LEVELS[game.state.lvl]), bd = S.read(L), all = S.ways(bd), big = S.size(bd) > 3e5, found = big && S.search(bd, bd.start, 60, 1500), T = !big && S.table(bd);
    let st = bd.start, d = big ? found.moves : T.get(st), warm = false; if (d !== L.best) bad.push(`${l + 1}: best ${d}, written ${L.best}`);
    while (d > 0) {
      const done = s => bd.shapes.some(m => S.isDone(s, m, bd.goal)), enter = await page.evaluate(n => Array.from({ length: n }, (_, i) => [1, -1].filter(k => game.open(i, k))), bd.lines.length);
      const m = big ? all.find(w => w.hit + '' === found.way[L.best - d] + '') : all.find(w => enter[w.hit[0]].includes(w.hit[1]) && T.get(S.push(st, w.cells), warm) === d - 1);
      if (!m || !enter[m.hit[0]].includes(m.hit[1])) { bad.push(`${l + 1}: the short way needs a closed mould`); break; }
      const [a, h] = await page.evaluate(([l, k]) => [game.arrow(l, k), game.dish], m.hit);
      if (d % 2) await page.touchscreen.tap(a.x, a.y);
      else { // carry it there, finger a little below the arrow because the jelly rides above the finger
        await touch('touchStart', h.x, h.y); for (let i = 1; i <= 5; i++) { await touch('touchMove', h.x + (a.x - h.x) * i / 5, h.y + (a.y + 23 - h.y) * i / 5); await page.waitForTimeout(12); } await touch('touchEnd'); }
      st = S.push(st, m.cells); warm = warm || done(st); d--; await page.waitForTimeout(warm && bd.ice.length ? 620 : 260);
      if ((await state()).s !== st.join('')) { bad.push(`${l + 1}: screen and solver disagree`); break; }
    }
    await page.waitForTimeout(600); const e = await state(); if (e.over && e.locked.every(Boolean)) ok++; else bad.push(`${l + 1}: not won`);
  }
  console.log('won', ok, 'problems', bad, 'errors', errors); await b.close();
})();
