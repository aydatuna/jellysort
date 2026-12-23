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
  return { push, isDone, table };
})();
if (typeof module !== 'undefined') module.exports = Solver;
