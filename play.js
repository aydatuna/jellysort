// Plays like a restless person: taps, drags, changes of mind, buttons in the middle of animations, turning the phone. Then checks that the tray is still sound.
// OUT=folder SECS=60 node play.js [seed]
const { chromium } = require('playwright-core'), seed = +(process.argv[2] || 1), SECS = +(process.env.SECS || 60);
let q = seed * 7919 + 13; const R = () => (q = q * 16807 % 2147483647) / 2147483647, pick = a => a[R() * a.length | 0]; for (let i = 0; i < 9; i++) R();
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }), bad = [], errors = [], n = { act: 0, won: 0, lost: 0, checks: 0 };
  const size = pick([[390, 664], [375, 553], [390, 844], [360, 640], [430, 760]]), page = await b.newPage({ viewport: { width: size[0], height: size[1] }, hasTouch: true, isMobile: true });
  page.on('pageerror', e => errors.push(e.message)); await page.goto('file://' + __dirname + '/docs/index.html'); await page.waitForTimeout(500); await page.tap('#go'); await page.waitForTimeout(900);
  const cdp = await page.context().newCDPSession(page), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y }] }), rest = ms => page.waitForTimeout(ms);
  const drag = async (x0, y0, x1, y1, end = 'touchEnd') => { await touch('touchStart', x0, y0); const k = 3 + R() * 6 | 0; for (let i = 1; i <= k; i++) { await touch('touchMove', x0 + (x1 - x0) * i / k + R() * 6, y0 + (y1 - y0) * i / k + R() * 6); await rest(8 + R() * 14); } await touch(end); };
  const press = id => page.evaluate(id => { const e = document.getElementById(id); if (e && !e.disabled && e.offsetParent !== null) e.click(); }, id);
  const log = []; const t0 = Date.now();
  await page.evaluate(n => game.start(n), R() * 50 | 0); await rest(1300);
  while (Date.now() - t0 < SECS * 1000 && !errors.length) {
    const s = await page.evaluate(() => ({ st: game.state, dish: game.dish, W: innerWidth, H: innerHeight, up: document.getElementById('sheet').classList.contains('up'), open: game.board.lines.flatMap((_, l) => [1, -1].filter(d => game.open(l, d)).map(d => game.arrow(l, d))) }));
    if (s.up) { s.st.locked.every(Boolean) ? n.won++ : n.lost++; await rest(300); await press(R() < .75 ? 'b1' : 'b2'); log.push('card'); await rest(500 + R() * 2500); if (R() < .3) await page.evaluate(n => game.start(n), R() * 50 | 0); continue; }
    n.act++; const r = R(), a = s.open.length ? pick(s.open) : { x: s.W / 2, y: s.H / 2 };
    if (seed % 3 && R() < .72) { // most of the time a good player
      const best = await page.evaluate(() => { const B = game.board, st = game.state, now = [...st.s].map(Number); let top = null; B.lines.forEach((L, l) => { for (const d of [1, -1]) if (game.open(l, d)) { const c = (d === 1 ? L.cells : [...L.cells].reverse()).filter(x => !st.locked[B.of[x]]), v = Solver.search(B, Solver.push(now, c), 20, 160).moves; if (!top || v < top.v) top = { v, ...game.arrow(l, d) }; } }); return top; });
      if (best) { log.push('good move'); if (R() < .7) await drag(s.dish.x, s.dish.y, best.x, best.y + 23); else await page.touchscreen.tap(best.x, best.y); await rest(R() < .2 ? 60 : 350 + R() * 500); continue; }
    }
    if (r < .45) { log.push('carry'); await drag(s.dish.x + R() * 30 - 15, s.dish.y, a.x, a.y + 23); }
    else if (r < .62) { log.push('tap arrow'); await page.touchscreen.tap(a.x, a.y); }
    else if (r < .70) { log.push('tap'); await page.touchscreen.tap(R() * s.W, 70 + R() * (s.H - 200)); }
    else if (r < .76) { log.push('drag away'); await drag(s.dish.x, s.dish.y, R() * s.W, R() * s.H, R() < .3 ? 'touchCancel' : 'touchEnd'); }
    else if (r < .80) { log.push('swipe'); await drag(R() * s.W, 100 + R() * 300, R() * s.W, 100 + R() * 300); }
    else if (r < .87) { log.push('undo'); await press('undo'); }
    else if (r < .93) { log.push('swap'); await press('spoon'); if (R() < .8) { await rest(R() * 200); const c = await page.evaluate(() => { const c = Math.random() * game.pieces.cells.length | 0; return { ...game.pos(c) }; }); await page.touchscreen.tap(c.x, c.y); } }
    else if (r < .95) { log.push('again'); await press('again'); if (R() < .5) await press('again'); }
    else if (r < .97) { log.push('book'); await press('list'); await rest(350); await press('close'); }
    else { log.push('turn'); await page.setViewportSize(R() < .5 ? { width: size[0], height: size[1] } : pick([{ width: 390, height: 560 }, { width: 700, height: 390 }, { width: 390, height: 844 }])); }
    await rest(R() < .3 ? 0 : R() * 450);
    if (n.act % 6 === 0) { // let everything come to rest, then look closely
      await rest(1700); n.checks++;
      const w = await page.evaluate(() => { const p = game.pieces, st = game.state, up = document.getElementById('sheet').classList.contains('up'), L = LEVELS[st.lvl], want = [...(L.jelly + L.hand).toLowerCase().replace(/[^slbpg]/g, '')].map(c => 'slbpg'.indexOf(c)).sort().join(''), have = [...st.s].sort().join(''), out = [];
        if (want !== have) out.push('jellies lost ' + want + ' ' + have); if (!st.over) { p.cells.forEach((c, i) => { if (c.off > 1.5 || c.q || c.big !== 1) out.push('piece ' + i + ' ' + JSON.stringify(c)); }); if (p.hand.off > 1.5 || p.hand.big !== 1) out.push('hand ' + JSON.stringify(p.hand)); if (p.queue) out.push('queue'); if (st.moves < 1) out.push('no moves but playing'); st.locked.forEach((k, i) => { if (k !== st.gone[i]) out.push('served ' + i + ' ' + st.locked + ' ' + st.gone); }); }
        if (st.over && !up && !game.meeting) out.push('over without a card'); if (p.press) out.push('still pressing');
        const box = id => document.getElementById(id).getBoundingClientRect(); if (game.board.lines.some((_, l) => [1, -1].some(d => { const a = game.arrow(l, d); return a.x < 4 || a.x > innerWidth - 4; }))) out.push('arrow off screen'); return out; });
      if (w.length) { bad.push(`order ${s.st.lvl + 1} after ${log.slice(-7).join(', ')}: ${w.join(' | ')}`); await page.screenshot({ path: `${process.env.OUT || '/tmp'}/play${seed}_${bad.length}.png` }); if (bad.length > 5) break; }
    }
  }
  console.log('seed', seed, size.join('x'), JSON.stringify(n), 'problems', bad, 'errors', errors); await b.close();
})();
