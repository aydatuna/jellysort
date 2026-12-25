# JellySort

A sort puzzle prototype that runs in the browser. `docs/index.html` is the whole game in one file.

- `src/game.html`: game, drawing and sound
- `src/levels.js`: the 50 orders, drawn as small letter maps (how to read them: top of `src/solver.js`)
- `src/solver.js`: finds the fewest moves for a level, and the move where a lost game slipped away
- `npm install && npm run build` rebuilds `docs/index.html`
- `test.js` plays all 50 orders through the on-screen controls; `loss.js` loses them on purpose and checks the way back (both need `playwright-core` and a Chrome)
- `docs/onceki/`: the version before finished moulds stayed finished, kept for comparison
