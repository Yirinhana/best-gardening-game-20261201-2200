# Sunspore Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Yirinhana/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Yirinhana/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete gardening game that plays offline in a desktop browser from its own files. Plant four crops across four beds, water them with the can, shoo aphids, and harvest before the 28-day year ends — crops grow faster in their favourite season, and a prime-season harvest sells double, so every sowing is a choice between planting now and waiting for the season to reward you. Rain waters for free; thirst wilts. Reach 600¢ by Day 28 to win the harvest festival.

## How to play

- **1–4** pick a seed (Sunpetal, Moonmelon, Ember Pepper, Frostberry), click a bare plot to plant it. **B** buys another seed of the selected kind.
- **W** takes up the watering can — click a plot to water it. Crops only grow on watered days.
- **H** hand: harvest ripe crops, shoo aphids. **T** trowel: clear a wilted crop.
- **Space** ends the day. The season calendar at the top shows all 28 days; the year ends after Day 28.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Or hand it in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/index.html` + `game/src/` — the game, plain ES modules, no libraries, no network requests. `config.js` holds the tuning, `garden.js` the rules, `render.js` all the drawing, `input.js` keyboard and mouse, `audio.js` synthesised sounds, `shots.js` the four staged screenshot scenes.
- `screenshots/` — four real renders of the game (spring, watering, harvest, autumn).
- `main.ts` — the hand-in program; `vendor/makefun-game.ts` is the kit's copy, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=cpyfvy5k&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
