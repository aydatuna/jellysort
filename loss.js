// Loses every order on purpose (careless pushes) and checks that "O ana dön" lands on a board that can still be finished in the moves left.
const { chromium } = require('playwright-core'), OUT = process.env.OUT || '/tmp', part = +(process.argv[2] || 0);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }), errors = [], bad = [], says = new Set(), offers = [], slow = [];
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  page.on('pageerror', e => errors.push(e.message)); await page.goto('file://' + __dirname + '/docs/index.html'); await page.waitForTimeout(400);
  let losses = 0, dead = 0;
  for (let l = 3 + part; l < 50; l += 4) for (let tries = 0; tries < +(process.env.TRIES || 1); tries++) {
    await page.evaluate(([l, t]) => { game.start(l); if (t % 2) game.fails = 5; }, [l, tries + l]); await page.waitForTimeout(100);
    // a careless player: always takes a push that finishes a shape, otherwise a random one
    const lost = await page.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), B = game.board;
      while (!game.state.over) {
        const s = [...game.state.s].map(Number), all = [];
        B.lines.forEach((q, i) => { for (const k of [1, -1]) if (!game.state.locked[q.shape] && (!q.end || q.end === k) && !(q.nap.includes(k) && !game.state.locked.some(Boolean))) { const n = Solver.push(s, k === 1 ? q.cells : [...q.cells].reverse()); all.push([i, k, Solver.isDone(n, B.shapes[q.shape])]); } });
        const p = all.find(a => a[2]) || all[Math.random() * all.length | 0]; push(p[0], p[1]); await wait(170);
      }
      return !game.state.locked.every(Boolean);
    });
    if (!lost) continue; losses++;
    await page.waitForTimeout(1300); slow.push(await page.evaluate(() => { const t = performance.now(), b = game.board; delete b.planner; const was = b.start; planner(b).moves(was, false); return Math.round(performance.now() - t); })); const text = await page.textContent('#sp'); if (/Az kal/.test(text)) { dead++; if (dead < 3) await page.screenshot({ path: `${OUT}/loss${part}${dead}.png` }); }
    const asked = await page.isVisible('#ask'); if (asked) { offers.push(l + 1); await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/ask${l + 1}.png` }); await page.click('#ask'); await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/pic${l + 1}.png` }); }
    await page.click('#b1'); await page.waitForFunction(() => !game.state.over, null, { timeout: 9000 }); await page.waitForTimeout(350);
    const r = await page.evaluate(() => [game.board.planner.moves([...game.state.s].map(Number), game.woken), game.state.moves, document.getElementById('said').textContent]);
    if (/Az kal/.test(text)) { says.add('   > ' + r[2]); if (dead < 3) await page.screenshot({ path: `${OUT}/back${part}${dead}.png` }); }
    if (!(r[0] <= r[1])) bad.push([l + 1, ...r]);
    // following the picture must be possible within the moves left
    const kept = await page.evaluate(() => { const b = game.board; if (!b.table) return game.wishes.length === 0 || b.planner.moves([...game.state.s].map(Number), game.woken) <= game.state.moves; let edge = [[[...game.state.s].map(Number), game.woken]]; const seen = new Set();
      for (let left = game.state.moves; left >= 0; left--) { const next = []; for (const [a, was] of edge) { const w = was || b.shapes.some(x => Solver.isDone(a, x)); if (b.shapes.every(c => Solver.isDone(a, c)) && game.wishes.every(([i, c]) => a[b.shapes[i][0]] === c)) return true;
        for (const q of b.lines) for (const d of [1, -1]) { if ((q.end && q.end !== d) || (q.nap.includes(d) && !w)) continue; const n = Solver.push(a, d === 1 ? q.cells : [...q.cells].reverse()), j = n.join('') + w; if (b.table.get(n, w) < left && !seen.has(j)) { seen.add(j); next.push([n, w]); } } } edge = next; } return false; });
    if (!kept) bad.push([l + 1, 'picture cannot be followed']);
  }
  console.log('losses', losses, 'wrong shape closed', dead, 'bad rewinds', bad, 'errors', errors, 'slowest look back ms', Math.max(...slow), 'button on', offers.join(' '), '\n' + [...says].join('\n')); await b.close();
})();
