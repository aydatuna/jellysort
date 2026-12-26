// Reads an order and finds short ways to finish it.
// An order is drawn as a map: one letter per cell, the letter says which fruit that cell wants (s strawberry, l lemon, b blueberry, p pear, g grapes),
// '.' is empty, '/' starts the next row, '|' starts the next row after a gap. Touching cells with the same letter are one mould.
// `jelly` has the same shape and says what lies there at the start; a capital letter is frozen: no line through it moves until the first mould is finished.
// `sugar` also has the same shape: an x marks a jelly covered in powdered sugar, whose fruit stays hidden until it comes into the hand. It changes nothing for the solver.
// Every run of two or more touching cells in a row or column is a line: r0, r1.. and c0, c1.. (a second run in the same row is r0b, then r0c).
// `lines` changes them: '-c1' takes one away, 'r0>' can only be pushed forwards, 'r0<' only backwards.
const Solver = (() => {
  const FRUIT = 'slbpg';
  function read(L) {
    const blocks = L.map.split('|').map(b => b.split('/')), fill = L.jelly.split('|').map(b => b.split('/')), coat = (L.sugar || '').split('|').map(b => b.split('/')), note = {};
    for (const w of (L.lines || '').split(' ').filter(Boolean)) w[0] === '-' ? note[w.slice(1)] = 0 : note[w.slice(0, -1)] = w.slice(-1) === '>' ? 1 : -1;
    const b = { at: [], goal: [], start: [], ice: [], sugar: [], lines: [], shapes: [] }, wide = Math.max(...blocks.flat().map(r => r.length)), marks = [];
    let row = 0, low = 0;
    blocks.forEach((rows, k) => {
      const id = {}, first = b.at.length, own = [];
      rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') return; const n = b.at.length, j = fill[k][y][x]; id[[x, y]] = n; b.at.push([x, y]); b.goal.push(FRUIT.indexOf(c)); b.start.push(FRUIT.indexOf(j.toLowerCase())); if (j !== j.toLowerCase()) b.ice.push(n); if (((coat[k] || [])[y] || '')[x] === 'x') b.sugar.push(n); }));
      const W = Math.max(...rows.map(r => r.length)), H = rows.length;
      const runs = (name, list, dx, dy) => { let cur = [], nth = 0; for (const p of [...list, null]) { const c = p && id[p]; if (c !== undefined && p) { cur.push(c); continue; }
        if (cur.length > 1) { const full = name + ['', 'b', 'c', 'd'][nth++], end = note[full]; if (end !== 0) own.push({ name: full, full: cur, end: end || 0, dx, dy }); } cur = []; } };
      rows.forEach((_, y) => runs('r' + (row + y), Array.from({ length: W }, (_, x) => [x, y]), 1, 0));
      for (let x = 0; x < W; x++) runs('c' + x + (k ? "'".repeat(k) : ''), Array.from({ length: H }, (_, y) => [x, y]), 0, 1);
      // moulds: touching cells that want the same fruit
      const seen = new Set(); for (let c = first; c < b.at.length; c++) { if (seen.has(c)) continue; const m = [c]; seen.add(c); for (const a of m) { const [x, y] = b.at[a]; for (const q of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const n = id[q]; if (n !== undefined && !seen.has(n) && b.goal[n] === b.goal[c]) { seen.add(n); m.push(n); } } } b.shapes.push(m.sort((p, q) => p - q)); }
      // place the block under the last one, as close as the arrows allow
      const ends = own.flatMap(l => [0, 1].map(e => { const [x, y] = b.at[l.full[e ? l.full.length - 1 : 0]], s = e ? .76 : -.76; return [x + l.dx * s, y + l.dy * s]; })), mid = (wide - W) / 2; let best = [0, 0, 0];
      if (k) { best = null; for (const sx of [0, .5, -.5, 1, -1]) for (let y = low + 1.18; y < low + 3; y += .02) {
        const x = mid + sx, near = marks.some(m => ends.some(e => Math.hypot(e[0] + x - m[0], e[1] + y - m[1]) < .88)) || marks.some(m => b.at.slice(first).some(a => Math.abs(a[0] + x - m[0]) < .8 && Math.abs(a[1] + y - m[1]) < .78)) || ends.some(e => b.at.slice(0, first).some(a => Math.abs(e[0] + x - a[0]) < .8 && Math.abs(e[1] + y - a[1]) < .78));
        if (!near) { const cost = y + Math.abs(sx) * .25; if (!best || cost < best[2] - .001) best = [x, y, cost]; break; } } }
      else best = [mid, 0, 0];
      for (let c = first; c < b.at.length; c++) { b.at[c][0] += best[0]; b.at[c][1] += best[1]; } ends.forEach(e => marks.push([e[0] + best[0], e[1] + best[1]]));
      b.lines.push(...own); row += H; low = best[1] + H - 1;
    });
    const left = Math.min(...b.at.map(a => a[0])); b.at.forEach(a => { a[0] = Math.round((a[0] - left) * 100) / 100; a[1] = Math.round(a[1] * 100) / 100; });
    b.lines.forEach(l => { l.cells = l.full; l.ice = l.full.some(c => b.ice.includes(c)); l.shapes = b.shapes.flatMap((m, i) => l.full.some(c => m.includes(c)) ? [i] : []); });
    b.of = b.goal.map((_, c) => b.shapes.findIndex(m => m.includes(c)));
    b.start.push(FRUIT.indexOf(L.hand)); b.marks = marks; return b;
  }
  // The last entry of a board is the piece in the hand. Pushing a line moves every piece one cell on and drops the far one into the hand.
  const push = (s, cells) => { const a = s.slice(); let h = s[s.length - 1]; for (const c of cells) { const t = a[c]; a[c] = h; h = t; } a[a.length - 1] = h; return a; };
  const isDone = (s, shape, goal) => shape.every(c => s[c] === goal[c]);
  // A finished mould is finished for good: whatever is pushed through its line jumps over it.
  const path = (b, s, cells) => cells.filter(c => !isDone(s, b.shapes[b.of[c]], b.goal));
  const ways = b => b.lines.flatMap((l, i) => [1, -1].filter(d => !l.end || l.end === d).map(d => ({ hit: [i, d], ice: l.ice, cells: d === 1 ? l.cells : [...l.cells].reverse() })));
  // Looks for a short way to finish the order, keeping only the most promising boards at every step. What it finds can always be played.
  function search(b, start, limit = 60, width = 140) {
    const moves = ways(b), wrong = s => b.goal.reduce((k, g, c) => k + (s[c] !== g), 0); let edge = [{ s: start, wrong: wrong(start) }]; if (!edge[0].wrong) return { moves: 0, way: [] };
    const seen = new Set([start.join('')]);
    for (let d = 1; d <= limit && edge.length; d++) {
      const next = [];
      for (const e of edge) {
        const done = b.shapes.map(m => isDone(e.s, m, b.goal)), warm = !b.ice.length || done.some(Boolean);
        for (const m of moves) {
          if (m.ice && !warm) continue;
          const cells = m.cells.filter(c => !done[b.of[c]]); if (!cells.length) continue;
          const s = push(e.s, cells), key = s.join(''); if (seen.has(key)) continue; seen.add(key); const w = wrong(s);
          if (!w) { const way = [m.hit]; for (let u = e; u.up; u = u.up) way.unshift(u.hit); return { moves: d, way }; }
          next.push({ s, up: e, hit: m.hit, wrong: w });
        }
      }
      edge = next.sort((a, c) => a.wrong - c.wrong).slice(0, width);
    }
    return { moves: Infinity, way: null };
  }
  return { FRUIT, read, push, isDone, path, ways, search };
})();
if (typeof module !== 'undefined') module.exports = Solver;
