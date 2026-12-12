# best-maze-game-20261212

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/idzeko50-netizen/best-maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/idzeko50-netizen/best-maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**Lanterndeep** — a maze game walked by lantern light. Three hedge-and-stone labyrinths, each with three brass keys hidden at its far dead ends and one exit gate that only unseals for all of them. You see only as far as your lantern reaches; the parchment map beside the maze inks itself as you walk. The oil is always draining and the light shrinks with it, so every wrong turn is paid for in light — chalk your turns, spend oil on the compass needle, and grab oil flasks before the dark closes in. Later mazes braid into loops, and in the Shifting Deep the hedges themselves breathe shut across your route.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests, no files outside `game/`.

## How to play

- **W A S D / arrows** — walk (smooth movement, you slide along hedges)
- **Click / Space** — drop a chalk mark where your lantern reaches (limited)
- **Hold C** — compass needle to the nearest brass key (drinks oil faster)
- **M** — mute · **P** — pause · **R** — restart · **Enter** — start / descend

Every run is timed and your steps are counted. Find 3 brass keys, reach the glowing EXIT GATE, and clear all three labyrinths before the lantern dies.

## Files

- `game/src/config.js` — stage layout, the three labyrinths, palette
- `game/src/random.js` — seeded RNG (the same seed grows the same maze)
- `game/src/maze-generator.js` — recursive backtracker, braiding, BFS placement of keys/gate/flasks, route finding
- `game/src/game-state.js` — movement with wall sliding, oil, keys, chalk, compass, shifting hedges, win/lose
- `game/src/render-world.js` — hedge-and-stone maze, lantern darkness, gate, keys, player
- `game/src/render-map.js` — the parchment map that inks as you walk
- `game/src/render-hud.js` — top bar, objective/compass/log panel, title and end screens
- `game/src/audio.js` — synthesised WebAudio sounds (no audio files)
- `game/src/input.js` — keyboard + mouse
- `game/src/shots.js` — the four deterministic screenshot scenes
- `game/src/main.js` — boot and the fixed-timestep loop

---

<sub>Entered on [make.fun](https://make.fun/?ref=ad0wkz82&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
