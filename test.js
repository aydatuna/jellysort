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
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(`${l + 1}`)) continue;
    if (part !== null && l % (+process.env.PARTS || 4) !== part) continue;
    await page.evaluate(l => game.start(l), l); await page.waitForTimeout(1300); await page.screenshot({ path: `${OUT}/o${l + 1}.png` });
    const L = await page.evaluate(() => LEVELS[game.state.lvl]), bd = S.read(L), all = S.ways(bd), found = S.search(bd, bd.start, 60, 1500), done = s => bd.shapes.some(m => S.isDone(s, m, bd.goal));
    let st = bd.start, whole = 0; if (found.moves !== L.best) bad.push(`${l + 1}: best ${found.moves}, written ${L.best}`);
    for (const [i, hit] of found.way.entries()) {
      const m = all.find(w => w.hit + '' === hit + '');
      if (!await page.evaluate(h => game.open(...h), hit)) { bad.push(`${l + 1}: the short way needs a closed line`); break; }
      await page.waitForFunction(() => { const s = game.state; return s.over || s.locked.every((k, i) => !k || s.gone[i]); }); // arrows move when a finished jelly is served
      const now = bd.shapes.filter(m => S.isDone(st, m, bd.goal)).length; if (now > whole) await page.waitForTimeout(450); whole = now;
      const [a, h] = await page.evaluate(([l, k]) => [game.arrow(l, k), game.dish], hit);
      if (i % 2) await page.touchscreen.tap(a.x, a.y);
      else { // carry it there, finger a little below the arrow because the jelly rides above the finger
        await touch('touchStart', h.x, h.y); for (let i = 1; i <= 5; i++) { await touch('touchMove', h.x + (a.x - h.x) * i / 5, h.y + (a.y + 23 - h.y) * i / 5); await page.waitForTimeout(12); } await touch('touchEnd'); }
      st = S.push(st, S.path(bd, st, m.cells)); await page.waitForTimeout(done(st) && bd.ice.length ? 620 : 260);
      if ((await state()).s !== st.join('')) { bad.push(`${l + 1}: screen and solver disagree at push ${i + 1} (${hit}, ${i % 2 ? 'tap' : 'carry'})`); break; }
    }
    await page.waitForTimeout(600); const e = await state(); if (e.over && e.locked.every(Boolean)) ok++; else bad.push(`${l + 1}: not won`);
    const st3 = await page.evaluate(l => (JSON.parse(localStorage.getItem('jellysort-2')).stars || {})[l], l); if (st3 !== 3) bad.push(`${l + 1}: the shortest way earns ${st3} stars`);
  }
  console.log('won', ok, 'problems', bad, 'errors', errors); await b.close();
})();
