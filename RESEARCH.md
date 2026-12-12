# Research — best maze game (2026-12-12)

Searched GitHub/web for maze-generation and canvas maze-game prior art
before writing code (Idr's repo-first rule):

- `@thewizardbear/maze_generator` — JS module, recursive backtracker /
  Eller's etc., influenced by Jamis Buck's maze work. Work-in-progress,
  module-shaped; vendoring it would add a dependency for ~80 lines of
  generation I need to control precisely (braiding, key/exit placement by
  BFS distance, shifting hedge gates).
- `nylira-maze` (MIT) — growing-tree / backtracker maze data, seeded.
  Returns wall data only; no game, no placement logic.
- `nmanumr/mazes101` — many generators (backtrack, Eller, Kruskal, Prim,
  Wilson) plus SVG/canvas renderers, npm/CDN shaped. Far more surface
  than a 3-level game needs, and the rules forbid network loads, so it
  would have to be vendored minified.
- `maze-gen` — zero-dependency recursive-backtracking generator returning
  per-cell wall objects. Closest fit, but still only generation.

Decision: vendor nothing. Maze generation (recursive backtracker +
braiding + BFS distance field for placing keys, flasks and the exit at
genuinely far cells) is small, and hand-rolling it keeps every counted
line authored, keeps the dossier outline readable, and lets the game
rules (oil, chalk, compass, shifting hedges) share one cell model with
the generator. No other entrant's entry was looked at or reused; all
names, art and sounds are original.
