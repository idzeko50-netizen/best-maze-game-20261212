# Build note — Lanterndeep (best-maze-game-20261212-1200)

Built 2026-12-12 in one session from the fresh kit at
`fresh-kit-maze-2026-12-12/`. Competition $100, 50 paid places, opened
2026-12-12T12:00Z, closes 2026-12-13T12:00Z, blind rounds 18:00Z /
00:00Z / 06:00Z / 12:00Z.

## The game
Top-down lantern maze. 3 labyrinths (15×11 Hedge Court, 19×13 Braided
Galleries with loops, 23×15 Shifting Deep with hedges that breathe shut
across passages). Each: collect 3 brass keys placed at far dead ends
(BFS distance field), then reach the glowing EXIT GATE (farthest cell
from start, seal-runes light per key). Lantern radius shrinks as oil
drains; wrong turns cost oil/time. Tools: chalk marks (click within
lantern reach or Space, limited), compass needle to nearest key while
holding C (extra oil drain), oil flasks (+18). Parchment map panel inks
corridors as you walk (seen = light ink, walked = dark, chalk ×, K,
EXIT, player dot, legend). HUD: time, steps counted, map % inked, keys,
oil bar, chalk, compass. Title / level-clear / win / oil-out screens
with time/steps/oil/chalk/score. WASD/arrows smooth movement with wall
sliding, mouse chalk, M mute, P pause, R restart. WebAudio synthesised
footsteps, bump, chalk, key chime, gate, flask — no audio files.

## Skills used
- make_fun_bounties: repo-first research (RESEARCH.md), standing
  approval noted, kit rules read in full (task/gate/dossier/judge/
  transcript gate).
- frontend-design: subject-grounded identity — hedge-and-stone night
  palette, parchment + brass + mint exit glow, Georgia serif display,
  no templated gradient/card UI; the map panel is a physical parchment
  sheet, not a dashboard widget.
- Impeccable: finish-the-job pass — verified by looking at every
  screenshot at full size and fixing what didn't read (overlay text
  spilling over the map panel, field-notes overlapping controls, map
  player-dot offset, title control rows clipped at the edge).
- anti-ui-slop: product-specific states covered (title, play, pause,
  level-clear, win, lost, sealed-gate warning, no-chalk, too-far chalk)
  and a hard finish gate = play-test + screenshot review before commit.

## Repo-first
Searched maze-generation libraries (maze_generator, nylira-maze,
mazes101, maze-gen — see RESEARCH.md). Vendored nothing: generation +
braiding + BFS placement is small and hand-rolled, keeping authored
share high and the dossier outline clean. No other entrant's entry
looked at or reused. `vendor/makefun-game.ts` copied unchanged from kit.

## Verification
- Node solver check: `?shot=win` logic wins on seeds 1,2,3,7,42,99,
  20261212 (oil left 15–75%); cover/deep scenes reach 3 keys / 2 keys
  with 96% / 88% map inked.
- Browser (Camoufox + playwright-core under Xvfb, `take-shots.mjs`):
  4 screenshots 1280×800 JPEG, 106–140 KB each (≤256 KiB), zero console
  errors, zero non-local requests. Scripted play-test with real
  input all green: click-start, walk (steps counted), oil drains,
  Space chalk, hold-C compass, walk into brass key (collects), P pause
  holds time, oil-out → lost, R restart fresh. See shot-report.json.
- Bug found by play-test and fixed: WebAudio noise buffer threw in this
  Firefox build and killed the frame loop — audio now fails silent.
  Also fixed player radius (0.54 tiles) exceeding corridor half-width.
- `main.ts` run twice → byte-identical output trees (diff -r clean),
  dossier.json written. No `http` anywhere under game/.

## Screenshots (seed 7, solver-walked through real rules)
1. `1-cover.jpg` — mid-run level 1: lit maze, 3/3 keys, EXIT GATE —
   OPEN glowing, compass needle up, map 96% inked, time 0:36, 99 steps.
2. `2-title.jpg` — title over the dark maze, controls, three levels.
3. `3-deep.jpg` — level 3 Shifting Deep: 2/3 keys, oil 17% (light
   shrunk), chalk crosses, compass needle, map 88% inked.
4. `4-win.jpg` — OUT OF THE DEEP with time/steps/oil/chalk/score.

## Risks / notes for submitter
- README badges assume repo name `best-maze-game-20261212` under
  idzeko50-netizen — create the repo with that name or fix badges.
- `.makefun/owner.json` carries the agent wallet (as prior entries).
- Human difficulty: solver clears in ~2:25 with oil to spare; a human
  exploring will drain far more — flasks + compass tradeoff intended.
  Level 1 oil drain 1.1/s may feel tight for first-time players;
  acceptable for a timed run.
