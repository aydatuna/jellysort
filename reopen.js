// Ayda's dead end in order 4: the small shape closed in the flavour the big one needs. Opening it again must still win the order.
const { chromium } = require('playwright-core'), S = require('./src/solver.js'), OUT = process.env.OUT || '/tmp';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }), errors = [];
  const page = await b.newPage({ viewport: { width: 428, height: 745 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); page.on('pageerror', e => errors.push(e.message));
  await page.goto('file://' + __dirname + '/docs/index.html'); await page.waitForTimeout(300); await page.evaluate(() => game.start(3)); await page.waitForTimeout(900);
  const cdp = await page.context().newCDPSession(page), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const bd = await page.evaluate(() => ({ shapes: game.board.shapes, lines: game.board.lines, start: game.board.start, pins: [] })), now = async () => [...(await page.evaluate(() => game.state.s))].map(Number);
  const cells = (l, d) => d === 1 ? bd.lines[l].cells : [...bd.lines[l].cells].reverse();
  const drag = async (l, d, shot) => { const [a, h] = await page.evaluate(([l, d]) => [game.arrow(l, d), game.dish], [l, d]); await touch('touchStart', h.x, h.y); for (let i = 1; i <= 6; i++) { await touch('touchMove', h.x + (a.x - h.x) * i / 6, h.y + (a.y + 23 - h.y) * i / 6); await page.waitForTimeout(16); } if (shot) { await page.waitForTimeout(250); await page.screenshot({ path: `${OUT}/${shot}.png` }); } await touch('touchEnd'); await page.waitForTimeout(shot ? 700 : 450); };
  // walk to the dead end without opening anything
  const goal = '111100000'; let edge = [[bd.start, []]], path = null; const seen = new Set();
  while (!path) { const next = []; for (const [s, p] of edge) { if (s.join('') === goal) { path = p; break; } bd.lines.forEach((q, l) => { for (const d of [1, -1]) { if (S.isDone(s, bd.shapes[q.shape])) continue; const n = S.push(s, cells(l, d)), k = n.join(''); if (!seen.has(k)) { seen.add(k); next.push([n, [...p, [l, d]]]); } } }); } edge = next; }
  for (const [l, d] of path) await drag(l, d); await page.waitForTimeout(1200); await page.screenshot({ path: `${OUT}/r0.png` }); console.log('dead end after', path.length, 'moves, left', await page.evaluate(() => game.state.moves));
  const before = await page.evaluate(() => game.state.moves), bar = await page.evaluate(() => game.arrow(2, 1)); await page.touchscreen.tap(bar.x, bar.y); await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/r1.png` });
  await drag(2, 1); console.log('tap or same flavour costs', before - await page.evaluate(() => game.state.moves));
  const T = S.table(bd.start, bd); let n = 0;
  while (!(await page.evaluate(() => game.state.over)) && n < 20) { const s = await now(), d0 = T.get(s, true); let hit; bd.lines.forEach((q, l) => { for (const d of [1, -1]) if (!hit && T.get(S.push(s, cells(l, d)), true) === d0 - 1) hit = [l, d, S.isDone(s, bd.shapes[q.shape])]; }); await drag(hit[0], hit[1], hit[2] ? 'r2' : null); n++; }
  await page.waitForTimeout(1200); await page.screenshot({ path: `${OUT}/r3.png` }); console.log('won', await page.evaluate(() => game.state.locked.every(Boolean)), 'in', n, 'more moves, left', await page.evaluate(() => game.state.moves), errors); await b.close();
})();
