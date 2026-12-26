# JellySort

A sort puzzle prototype that runs in the browser. `docs/index.html` is the whole game in one file.

- `src/game.html`: game, drawing and sound
- `src/levels.js`: the 50 orders, drawn as small letter maps (how to read them: top of `src/solver.js`)
- `src/solver.js`: finds the fewest moves for a level, and the move where a lost game slipped away
- `npm install && npm run build` rebuilds `docs/index.html`
- `test.js` plays all 50 orders through the on-screen controls; `loss.js` loses them on purpose and checks the way back (both need `playwright-core` and a Chrome)
- `node play.js [seed]` plays like a restless person for a minute (taps, drags, changes of mind, turning the phone) and checks that nothing breaks.
- `node art.js` makes the app icon (`docs/simge.png`) and the share picture (`docs/kapak.jpg`) from the game's own art.
- `docs/onceki/`: the version before finished moulds stayed finished, kept for comparison

Stars: `star` in `src/levels.js` is the number of moves left over that earns three stars, half of it earns two, finishing earns one. Going back with "O ana dön" is worth one star.
