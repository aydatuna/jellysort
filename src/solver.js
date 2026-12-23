// A board is an array of colours, one per cell; the last entry is the piece in the hand.
// A line is an ordered list of cells. Pushing it from one end moves every piece one cell on and drops the far one into the hand.
// Pinned cells are left out of the lines, so pieces pass over them. An entry can be missing (end) or blocked by a sleeper until any shape is done (nap).
// Shapes are groups of cells. A shape that is all one colour is finished and locks.
const Solver = (() => {
  const push = (s, cells) => { const a = s.slice(); let h = s[s.length - 1]; for (const c of cells) { const t = a[c]; a[c] = h; h = t; } a[a.length - 1] = h; return a; };
  const isDone = (s, shape) => shape.every(c => s[c] === s[shape[0]]);
  const orders = a => a.length ? a.flatMap((x, i) => orders([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])) : [[]];
  // Fewest moves to finish, for every reachable board: walk backwards from all finished boards.
  function table(start, { shapes, lines, pins }) {
    const moves = lines.flatMap(l => [1, -1].filter(d => !l.end || l.end === d).map(d => ({ back: d === 1 ? [...l.cells].reverse() : l.cells, shape: shapes[l.shape], nap: l.nap.includes(d) })));
    const pieces = [...start].sort().join(''), dist = new Map();
    let edge = [];
    for (const order of orders([...new Set(start)])) for (const extra of new Set(start)) {
      const s = Array(start.length).fill(extra); shapes.forEach((cells, i) => cells.forEach(c => s[c] = order[i]));
      const k = s.join(''); if (pins.every(c => s[c] === start[c]) && [...s].sort().join('') === pieces && !dist.has(k)) { dist.set(k, 0); edge.push(s); }
    }
    for (let d = 1; edge.length; d++) {
      const next = [];
      for (const s of edge) for (const m of moves) {
        const a = push(s, m.back); if (isDone(a, m.shape) || (m.nap && !shapes.some(x => isDone(a, x)))) continue;
        const k = a.join(''); if (!dist.has(k)) { dist.set(k, d); next.push(a); }
      }
      edge = next;
    }
    return dist;
  }
  return { push, isDone, table };
})();
if (typeof module !== 'undefined') module.exports = Solver;
