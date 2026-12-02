# Sunpatch Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/liuyue449-spec/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/liuyue449-spec/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Plant it. Water it. Pick it. Sell it. One year, four seasons.

Sunpatch Garden is a complete 2D gardening game that runs offline in a desktop browser from static files. Walk the gardener through six beds of twenty-four plots, plant four original crops — Ember Carrot, Lantern Tomato, Moon Pumpkin and Starberry — water them with a can you refill at the well, shoo the snails that eat them, and sell the harvest to buy more seed. Each season has its own crops and its own harvest goal; rain waters everything for free, and a new year brings a gift of coins.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

## How to play

- **WASD / arrows** — walk the gardener; **mouse** — click a plot to use the current tool (the gardener walks over first)
- **1 Seeds · 2 Watering can · 3 Harvest basket** — pick a tool; **Q** cycles the seed; **Space** uses the tool on the nearest plot
- **E** — sell the whole harvest; **R** — refill the can at the well; **P** — pause; **M** — mute
- Watered crops grow overnight. A dry plot stalls. Rain waters every plot. Snails eat a crop after two days — click them to shoo them away.
- Each season lasts 7 days: tomatoes love spring, pumpkins love autumn, starberries only grow in summer, carrots grow anywhere. Harvest 8 crops in a season for a +30 coin bonus.

## Screenshots

The four shots under `screenshots/` are deterministic renders of the game's own code (`?shot=morning|harvest|rain|title&seed=20261202`): a spring morning with crops at every stage, a summer harvest with a full basket, a rainy day with a snail on a tomato, and the title screen.

## Layout

- `game/` — the playable game as static files (no build step, no network request)
  - `game/src/config.js` — crops, seasons, prices, the garden's shape
  - `game/src/state.js` — the rules: planting, watering, growth, seasons, snails, selling
  - `game/src/render.js` — everything drawn on one canvas
  - `game/src/input.js` — keyboard and mouse
  - `game/src/audio.js` — procedural WebAudio blips, no audio files
  - `game/src/shots.js` — deterministic screenshot scenes that play the real rules
  - `game/src/selftest.js` — 17 headless rule checks (`?selftest=1`)
  - `game/src/main.js` — the frame loop and wiring
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `serve.ts` — a tiny static server for local play

---

<sub>Entered on [make.fun](https://make.fun/?ref=liuyue449-spec&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
