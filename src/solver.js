// A board is an array of colours, one per cell; the last entry is the piece in the hand.
// A line is an ordered list of cells. Pushing it from one end moves every piece one cell on and drops the far one into the hand.
// Pinned cells are left out of the lines, so pieces pass over them. An entry can be missing (end) or blocked by a sleeper (nap)
// until any shape has been finished once. A finished shape can be pushed open again, so no board is ever a dead end.
const Solver = (() => {
  const push = (s, cells) => { const a = s.slice(); let h = s[s.length - 1]; for (const c of cells) { const t = a[c]; a[c] = h; h = t; } a[a.length - 1] = h; return a; };
  const isDone = (s, shape) => shape.every(c => s[c] === s[shape[0]]);
  // Fewest moves to finish from every board, found by walking backwards from all finished ones. Boards are numbers in base "how many colours";
  // the second half of the array is for boards where the sleepers are awake.
  function table(start, { shapes, lines, pins }) {
    const colours = [...new Set(start)], C = colours.length, n = start.length, half = C ** n, dist = new Uint8Array(half * 2).fill(255);
    const pow = start.map((_, i) => C ** i), code = s => { let k = 0; for (let i = 0; i < n; i++) k += s[i] * pow[i]; return k; };
    const from = start.map(c => colours.indexOf(c)), count = s => colours.map((_, c) => s.filter(x => x === c).length).join();
    const back = lines.flatMap(l => [1, -1].filter(d => !l.end || l.end === d).map(d => ({ cells: d === 1 ? [...l.cells].reverse() : l.cells, nap: l.nap.includes(d) })));
    const done = s => { for (const q of shapes) { let i = 1; while (i < q.length && s[q[i]] === s[q[0]]) i++; if (i === q.length) return true; } return false; };
    let edge = [];
    const paint = (i, s) => { // every way to give each shape one colour
      if (i < shapes.length) { for (let c = 0; c < C; c++) { shapes[i].forEach(x => s[x] = c); paint(i + 1, s); } return; }
      for (let c = 0; c < C; c++) { s[n - 1] = c; if (pins.every(x => s[x] === from[x]) && count(s) === count(from)) { const k = code(s) + half; dist[k] = 0; edge.push(k); } }
    };
    paint(0, Array(n).fill(0));
    const a = Array(n), s = Array(n);
    for (let d = 1; edge.length; d++) {
      const next = [], add = k => { if (dist[k] === 255) { dist[k] = d; next.push(k); } };
      for (const k0 of edge) {
        const awake = k0 >= half; let k = awake ? k0 - half : k0; for (let i = 0; i < n; i++) { a[i] = k % C; k = (k - a[i]) / C; }
        const wakes = awake && done(a);
        for (const m of back) {
          for (let i = 0; i < n; i++) s[i] = a[i];
          let h = s[n - 1]; for (const c of m.cells) { const t = s[c]; s[c] = h; h = t; } s[n - 1] = h;
          const p = code(s); if (awake) add(p + half);
          if (!m.nap && (!awake || wakes) && !done(s)) add(p); // the same push made while someone was still asleep
        }
      }
      edge = next;
    }
    return { get: (b, awake) => dist[code(b.map(c => colours.indexOf(c))) + (awake || done(b) ? half : 0)] };
  }
  // Big boards have too many positions to list, so look for a short way by keeping only the most promising boards at every step.
  // The count it finds can always be played; it may be a move or two above the very shortest.
  function search(start, { shapes, lines, pins }, awake, limit = 60, width = 140) {
    const n = start.length, left = {}; start.forEach(c => left[c] = (left[c] || 0) + 1); const colours = Object.keys(left).map(Number);
    const at = Array(n).fill(-1); shapes.forEach((q, i) => q.forEach(c => at[c] = i));
    let goals = []; // which colour each shape could end up in
    const go = (i, goal, wrong) => {
      if (i === shapes.length) { goals.push({ goal, wrong }); return; }
      for (const c of colours) if (left[c] >= shapes[i].length && pins.every(p => at[p] !== i || start[p] === c)) {
        left[c] -= shapes[i].length; go(i + 1, [...goal, c], wrong + shapes[i].filter(x => start[x] !== c).length); left[c] += shapes[i].length;
      }
    };
    go(0, [], 0); goals = goals.sort((a, b) => a.wrong - b.wrong).slice(0, 24).map(g => g.goal);
    const moves = lines.flatMap((l, i) => [1, -1].filter(d => !l.end || l.end === d).map(d => ({ hit: [i, d], cells: d === 1 ? l.cells : [...l.cells].reverse(), nap: l.nap.includes(d) })));
    let edge = [{ s: start, w: awake || shapes.some(q => isDone(start, q)), wrong: goals.map(g => start.reduce((k, c, i) => k + (at[i] >= 0 && g[at[i]] !== c ? 1 : 0), 0)) }];
    if (edge[0].wrong.includes(0)) return { moves: 0, end: start, way: [] };
    const seen = new Set([start.join('')]);
    for (let d = 1; d <= limit && edge.length; d++) {
      const next = [];
      for (const e of edge) for (const m of moves) {
        if (m.nap && !e.w) continue;
        const s = push(e.s, m.cells), key = s.join(''); if (seen.has(key)) continue; seen.add(key);
        const wrong = goals.map((g, i) => { let k = e.wrong[i]; for (const c of m.cells) { const want = g[at[c]]; k += (s[c] !== want) - (e.s[c] !== want); } return k; }), low = Math.min(...wrong);
        if (!low) { const way = [m.hit]; for (let u = e; u.up; u = u.up) way.unshift(u.hit); return { moves: d, end: s, way }; }
        next.push({ s, up: e, hit: m.hit, w: e.w || shapes.some(q => isDone(s, q)), wrong, low: low + (wrong.filter(k => k === low).length > 1 ? -.1 : 0) });
      }
      edge = next.sort((a, b) => a.low - b.low).slice(0, width);
    }
    return { moves: Infinity, end: null, way: null };
  }
  return { push, isDone, table, search };
})();
if (typeof module !== 'undefined') module.exports = Solver;
