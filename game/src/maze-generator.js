// Growing a labyrinth: recursive backtracker for the bones, braiding to
// knock loops into it, then a BFS distance field so the exit, the three
// brass keys and the oil flasks sit at cells that are honestly far to walk.
//
// A cell is one number of wall bits: 1 north, 2 east, 4 south, 8 west.

export const NORTH = 1, EAST = 2, SOUTH = 4, WEST = 8;
export const DIRS = [
  { bit: NORTH, opposite: SOUTH, dx: 0, dy: -1, name: 'north' },
  { bit: EAST, opposite: WEST, dx: 1, dy: 0, name: 'east' },
  { bit: SOUTH, opposite: NORTH, dx: 0, dy: 1, name: 'south' },
  { bit: WEST, opposite: EAST, dx: -1, dy: 0, name: 'west' },
];

export function generateMaze(level, rng) {
  const { cols, rows } = level;
  const walls = new Array(cols * rows).fill(15);
  const seen = new Array(cols * rows).fill(false);
  const at = (x, y) => y * cols + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows;

  // Recursive backtracker, iterative: carve into unvisited neighbours,
  // retrace when stuck. The result is a perfect maze — one route between
  // any two cells, dead ends and all.
  const stack = [[0, rows - 1]];
  seen[at(0, rows - 1)] = true;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = DIRS.filter((d) => inside(x + d.dx, y + d.dy) && !seen[at(x + d.dx, y + d.dy)]);
    if (!options.length) { stack.pop(); continue; }
    const d = rng.pick(options);
    walls[at(x, y)] &= ~d.bit;
    walls[at(x + d.dx, y + d.dy)] &= ~d.opposite;
    seen[at(x + d.dx, y + d.dy)] = true;
    stack.push([x + d.dx, y + d.dy]);
  }

  // Braiding: knock out some dead-end walls so later levels loop back on
  // themselves — a wrong turn can circle instead of simply ending.
  const deadEnds = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const w = walls[at(x, y)];
    const open = DIRS.filter((d) => !(w & d.bit)).length;
    if (open === 1) deadEnds.push([x, y]);
  }
  rng.shuffle(deadEnds);
  for (const [x, y] of deadEnds) {
    if (!rng.chance(level.braid)) continue;
    const closed = DIRS.filter((d) => (walls[at(x, y)] & d.bit) && inside(x + d.dx, y + d.dy));
    if (!closed.length) continue;
    const d = rng.pick(closed);
    walls[at(x, y)] &= ~d.bit;
    walls[at(x + d.dx, y + d.dy)] &= ~d.opposite;
  }

  const start = { x: 0, y: rows - 1 };
  const dist = distanceField(walls, cols, rows, start);

  // The exit gate stands at the farthest walk from the start.
  let exit = start, farthest = -1;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (dist[at(x, y)] > farthest) { farthest = dist[at(x, y)]; exit = { x, y }; }
  }

  // Keys go to far dead ends (or far cells), spread apart from each other
  // and from the gate, so collecting them is a tour, not a stroll.
  const spread = (count, minFromStart, avoid) => {
    const candidates = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (dist[at(x, y)] < minFromStart) continue;
      if (avoid.some((a) => a.x === x && a.y === y)) continue;
      const open = DIRS.filter((d) => !(walls[at(x, y)] & d.bit)).length;
      candidates.push({ x, y, score: dist[at(x, y)] + (open === 1 ? 14 : 0) + rng.range(0, 9) });
    }
    candidates.sort((a, b) => b.score - a.score);
    const chosen = [];
    for (const c of candidates) {
      if (chosen.length >= count) break;
      if (chosen.some((k) => Math.abs(k.x - c.x) + Math.abs(k.y - c.y) < Math.max(4, cols / 4))) continue;
      chosen.push({ x: c.x, y: c.y });
    }
    // Relax the spacing if the maze is too small to satisfy it.
    for (const c of candidates) {
      if (chosen.length >= count) break;
      if (!chosen.some((k) => k.x === c.x && k.y === c.y)) chosen.push({ x: c.x, y: c.y });
    }
    return chosen;
  };

  const keys = spread(3, Math.floor(farthest * 0.38), [exit, start]);
  const flasks = spread(level.flasks, Math.floor(farthest * 0.3), [exit, start, ...keys]);

  // Shifting hedges (level 3): floor cells on through-routes that breathe
  // shut for a few seconds at a time. Never on the start, keys or gate.
  const hedges = [];
  if (level.shiftingHedges > 0) {
    const spots = spread(level.shiftingHedges * 3, 6, [exit, start, ...keys, ...flasks]);
    for (const s of spots) {
      if (hedges.length >= level.shiftingHedges) break;
      const open = DIRS.filter((d) => !(walls[at(s.x, s.y)] & d.bit)).length;
      if (open < 2) continue;
      hedges.push({ x: s.x, y: s.y, phase: rng.range(0, Math.PI * 2) });
    }
  }

  return { cols, rows, walls, start, exit, keys, flasks, hedges, farthest };
}

// Breadth-first walk distances from one cell, through open passages.
export function distanceField(walls, cols, rows, from) {
  const dist = new Array(cols * rows).fill(-1);
  const queue = [from];
  dist[from.y * cols + from.x] = 0;
  while (queue.length) {
    const c = queue.shift();
    const w = walls[c.y * cols + c.x];
    for (const d of DIRS) {
      if (w & d.bit) continue;
      const nx = c.x + d.dx, ny = c.y + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (dist[ny * cols + nx] !== -1) continue;
      dist[ny * cols + nx] = dist[c.y * cols + c.x] + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

// The shortest route between two cells, as a list of cells to walk through.
export function findRoute(maze, from, to) {
  const { walls, cols, rows } = maze;
  const prev = new Map();
  const queue = [from];
  const key = (c) => c.y * cols + c.x;
  prev.set(key(from), null);
  while (queue.length) {
    const c = queue.shift();
    if (c.x === to.x && c.y === to.y) break;
    const w = walls[key(c)];
    for (const d of DIRS) {
      if (w & d.bit) continue;
      const n = { x: c.x + d.dx, y: c.y + d.dy };
      if (n.x < 0 || n.y < 0 || n.x >= cols || n.y >= rows) continue;
      if (prev.has(key(n))) continue;
      prev.set(key(n), c);
      queue.push(n);
    }
  }
  if (!prev.has(key(to))) return [];
  const route = [];
  let c = to;
  while (c) { route.unshift(c); c = prev.get(key(c)); }
  return route;
}
