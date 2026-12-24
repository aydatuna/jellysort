// Loses every order on purpose (careless pushes) and checks that "O ana dön" lands on a board that can still be finished in the moves left.
// Also checks that finished moulds which stay closed never leave the rest unsolvable.
const { chromium } = require('playwright-core'), OUT = process.env.OUT || '/tmp', part = +(process.argv[2] || 0);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }), errors = [], bad = [], slow = [];
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  page.on('pageerror', e => errors.push(e.message)); await page.goto('file://' + __dirname + '/docs/index.html'); await page.waitForTimeout(400);
  let losses = 0;
  for (let l = 3 + part; l < 50; l += 4) {
    await page.evaluate(l => game.start(l), l); await page.waitForTimeout(1200);
    const lost = await page.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), B = game.board;
      while (!game.state.over) { const all = B.lines.flatMap((_, i) => [1, -1].filter(k => game.open(i, k)).map(k => [i, k])), p = all[Math.random() * all.length | 0]; push(...p); await wait(B.ice.length ? 620 : 170); }
      return !game.state.locked.every(Boolean);
    });
    if (!lost) continue; losses++;
    await page.waitForFunction(() => document.getElementById('sheet').classList.contains('up')); await page.waitForTimeout(400); if (losses === 1) await page.screenshot({ path: `${OUT}/loss${part}.png` });
    slow.push(await page.evaluate(() => { const t = performance.now(); delete game.board.table; game.movesFrom(game.board.start, 60); return Math.round(performance.now() - t); }));
    await page.click('#b1'); await page.waitForFunction(() => !game.state.over, null, { timeout: 9000 }); await page.waitForTimeout(350); if (losses === 1) await page.screenshot({ path: `${OUT}/back${part}.png` });
    const r = await page.evaluate(() => [game.movesFrom([...game.state.s].map(Number), 60, game.state.thawed), game.state.moves]); if (!(r[0] <= r[1])) bad.push([l + 1, ...r]);
    // a careless player who closes moulds in any order must still be able to finish
    const stuck = await page.evaluate(() => {
      const B = game.board, ways = Solver.ways(B), done = s => B.shapes.map(m => Solver.isDone(s, m, B.goal)); if (!B.alone.some(Boolean)) return 0; let n = 0;
      for (let t = 0; t < 6; t++) { let s = B.start, warm = !B.ice.length; for (let i = 0; i < 60; i++) { const D = done(s), go = ways.filter(w => { const L = B.lines[w.hit[0]]; return (warm || !w.ice) && !(L.shapes.length === 1 && B.alone[L.shapes[0]] && D[L.shapes[0]]); }); if (!go.length) break; go.sort(() => Math.random() - .5); s = Solver.push(s, (go.find(w => done(Solver.push(s, w.cells)).filter(Boolean).length > D.filter(Boolean).length) || go[0]).cells); warm = warm || done(s).some(Boolean); }
        const D = done(s), rest = { ...B, lines: B.lines.filter(L => !(L.shapes.length === 1 && B.alone[L.shapes[0]] && D[L.shapes[0]])) }; if (Solver.search(rest, s, 60, 400, warm).moves === Infinity) n++; }
      return n; });
    if (stuck) bad.push([l + 1, 'stuck', stuck]);
  }
  console.log('losses', losses, 'bad', bad, 'errors', errors, 'slowest look back ms', Math.max(...slow)); await b.close();
})();
