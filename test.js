// Plays every order in a real browser by carrying the jelly and by tapping arrows in turn, using the solver's shortest route.
// CHROME=/path/to/chrome OUT=folder/for/screenshots node test.js [part, of PARTS=4]
const { chromium } = require('playwright-core'), fs = require('fs'), S = require('./src/solver.js');
const OUT = process.env.OUT || '/tmp', part = process.argv[2] === undefined ? null : +process.argv[2];
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }), errors = [], bad = [];
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('file://' + __dirname + '/docs/index.html'); await page.waitForTimeout(500);
  const cdp = await page.context().newCDPSession(page), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const state = () => page.evaluate(() => game.state);
  const N = await page.evaluate(() => LEVELS.length); let ok = 0;
  for (let l = 0; l < N; l++) {
    if (part !== null && l % (+process.env.PARTS || 4) !== part) continue;
    await page.evaluate(l => game.start(l), l); await page.waitForTimeout(950); await page.screenshot({ path: `${OUT}/o${l + 1}.png` });
    const { s, bd, L } = await page.evaluate(() => ({ s: game.state.s, bd: { shapes: game.board.shapes, lines: game.board.lines, pins: game.board.pins }, L: LEVELS[game.state.lvl] }));
    let st = [...s].map(Number); const big = new Set(st).size ** st.length > 6e6, found = big && S.search(st, bd, true, 60, 1500), T = !big && S.table(st, bd); let d = big ? found.moves : T.get(st), woken = false; if (d !== L.best) bad.push(`${l + 1}: best ${d}, written ${L.best}`);
    while (d > 0) {
      let hit = null; woken = woken || bd.shapes.some(x => S.isDone(st, x));
      if (big) { const [i, k] = found.way[L.best - d], q = bd.lines[i]; hit = [i, k, S.push(st, k === 1 ? q.cells : [...q.cells].reverse()), S.isDone(st, bd.shapes[q.shape])]; }
      else for (const reopen of [false, true]) bd.lines.forEach((q, i) => { for (const k of [1, -1]) { if (hit || (q.end && q.end !== k) || S.isDone(st, bd.shapes[q.shape]) !== reopen || (q.nap.includes(k) && !woken)) continue; const n = S.push(st, k === 1 ? q.cells : [...q.cells].reverse()); if (T.get(n, woken) === d - 1) hit = [i, k, n, reopen]; } });
      const [a, h] = await page.evaluate(([l, k]) => [game.arrow(l, k), game.dish], hit);
      if (d % 2 && !hit[3]) await page.touchscreen.tap(a.x, a.y);
      else { // carry it there, finger a little below the arrow because the jelly rides above the finger
        await touch('touchStart', h.x, h.y); for (let i = 1; i <= 5; i++) { await touch('touchMove', h.x + (a.x - h.x) * i / 5, h.y + (a.y + 23 - h.y) * i / 5); await page.waitForTimeout(12); } await touch('touchEnd'); } st = hit[2]; d--; await page.waitForTimeout(260);
      if ((await state()).s !== st.join('')) { bad.push(`${l + 1}: screen and solver disagree`); break; }
    }
    await page.waitForTimeout(450); const e = await state(); if (e.over && e.locked.every(Boolean)) ok++; else bad.push(`${l + 1}: not won`);
  }
  console.log('won', ok, 'problems', bad, 'errors', errors); await b.close();
})();
