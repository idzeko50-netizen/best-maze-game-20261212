// The run itself: three labyrinths, one lantern. Player movement with
// wall sliding, oil that drains (a wrong turn costs light), brass keys,
// chalk marks, a compass that drinks oil, and hedges that breathe shut.
//
// Positions are in tile units: cell (x, y) is centred on tile
// (2x+1, 2y+1), corridors are one tile wide, walls fill the rest.

import { LEVELS, PLAYER } from './config.js';
import { generateMaze, NORTH, EAST, SOUTH, WEST } from './maze-generator.js';
import { makeRng } from './random.js';

export const cellCentre = (cell) => ({ x: cell.x * 2 + 1.5, y: cell.y * 2 + 1.5 });
export const cellOf = (pos) => ({ x: Math.floor(pos.x / 2), y: Math.floor(pos.y / 2) });

export class LanterndeepGame {
  constructor(seed = 20261212) {
    this.seed = seed;
    this.screen = 'title';
    this.levelIndex = 0;
    this.totalTime = 0;
    this.totalSteps = 0;
    this.chalkUsed = 0;
    this.loadLevel(0);
  }

  loadLevel(index) {
    this.levelIndex = index;
    this.level = LEVELS[index];
    this.maze = generateMaze(this.level, makeRng(this.seed + index * 7919));
    this.player = { ...cellCentre(this.maze.start), facing: -Math.PI / 2, moving: false, stride: 0 };
    this.lastCell = { ...this.maze.start };
    this.keysHeld = 0;
    this.keysTaken = new Set();
    this.flasksTaken = new Set();
    this.oil = 100;
    this.chalkLeft = this.level.chalk;
    this.chalkMarks = [];
    this.levelTime = 0;
    this.levelSteps = 0;
    this.seenCells = new Set();
    this.walkedCells = new Set();
    this.compassOn = false;
    this.compassAngle = 0;
    this.gateWarnedAt = -9;
    this.bumpAt = -9;
    this.log = [];
    this.say(`${this.level.name} — ${this.level.blurb}`);
    this.inkAroundPlayer();
  }

  say(text) {
    this.log.unshift({ text, at: this.totalTime });
    this.log = this.log.slice(0, 4);
  }

  startRun() {
    this.totalTime = 0;
    this.totalSteps = 0;
    this.chalkUsed = 0;
    this.loadLevel(0);
    this.screen = 'play';
  }

  // --- the tile world -------------------------------------------------
  isWallTile(tx, ty) {
    const { cols, rows, walls } = this.maze;
    if (tx < 0 || ty < 0 || tx >= cols * 2 + 1 || ty >= rows * 2 + 1) return true;
    const xOdd = tx % 2 === 1, yOdd = ty % 2 === 1;
    if (xOdd && yOdd) {
      const cell = { x: (tx - 1) / 2, y: (ty - 1) / 2 };
      return this.hedgeClosedAmount(cell) > 0.55;
    }
    if (!xOdd && !yOdd) return true; // stone pillar at every crossing
    if (!xOdd) { // vertical wall between two cells
      const cy = (ty - 1) / 2, left = tx / 2 - 1;
      if (left < 0 || left >= cols - 1) return true;
      return Boolean(walls[cy * cols + left] & EAST);
    }
    const cx = (tx - 1) / 2, above = ty / 2 - 1;
    if (above < 0 || above >= rows - 1) return true;
    return Boolean(walls[above * cols + cx] & SOUTH);
  }

  hedgeAt(cell) {
    return this.maze.hedges.find((h) => h.x === cell.x && h.y === cell.y) || null;
  }

  // 0 = open passage, 1 = hedge grown shut. A 9-second breath: open,
  // a rustling warning, shut, then it sighs open again. It never closes
  // on the player standing in it.
  hedgeClosedAmount(cell) {
    const hedge = this.hedgeAt(cell);
    if (!hedge) return 0;
    const here = cellOf(this.player);
    if (here.x === cell.x && here.y === cell.y) return 0;
    const t = (this.levelTime + hedge.phase * 1.43) % 9;
    if (t < 4.6) return 0;
    if (t < 5.6) return (t - 4.6) * 0.55;        // rustling shut
    if (t < 8.2) return 1;                        // shut
    return Math.max(0, 1 - (t - 8.2) / 0.8);      // opening
  }

  circleHitsWall(pos) {
    const r = PLAYER.radius * 2; // radius in tiles
    for (let ty = Math.floor(pos.y - r); ty <= Math.floor(pos.y + r); ty++) {
      for (let tx = Math.floor(pos.x - r); tx <= Math.floor(pos.x + r); tx++) {
        if (!this.isWallTile(tx, ty)) continue;
        const nearX = Math.max(tx, Math.min(pos.x, tx + 1));
        const nearY = Math.max(ty, Math.min(pos.y, ty + 1));
        if (Math.hypot(pos.x - nearX, pos.y - nearY) < r) return true;
      }
    }
    return false;
  }

  // Axis-separated movement: one axis can be blocked while the other
  // slides along the hedge, so corners feel forgiving, not sticky.
  movePlayer(dir, dt, audio) {
    const speed = PLAYER.speed * 2; // tiles per second
    const wasMoving = this.player.moving;
    this.player.moving = Boolean(dir.x || dir.y);
    if (!this.player.moving) return false;
    this.player.facing = Math.atan2(dir.y, dir.x);
    let blocked = false;
    for (const axis of ['x', 'y']) {
      if (!dir[axis]) continue;
      const next = { ...this.player, [axis]: this.player[axis] + dir[axis] * speed * dt };
      if (this.circleHitsWall(next)) blocked = true;
      else this.player[axis] = next[axis];
    }
    this.player.stride += dt * speed;
    if (audio && Math.floor(this.player.stride / 1.35) !== Math.floor((this.player.stride - dt * speed) / 1.35)) {
      audio.footstep();
    }
    if (blocked && audio && this.totalTime - this.bumpAt > 0.45) {
      this.bumpAt = this.totalTime;
      audio.bump();
    }
    return wasMoving !== this.player.moving || true;
  }

  inkAroundPlayer() {
    const here = cellOf(this.player);
    this.walkedCells.add(`${here.x},${here.y}`);
    const radius = 2;
    for (let y = here.y - radius; y <= here.y + radius; y++) {
      for (let x = here.x - radius; x <= here.x + radius; x++) {
        if (x < 0 || y < 0 || x >= this.maze.cols || y >= this.maze.rows) continue;
        if (Math.hypot(x - here.x, y - here.y) <= radius + 0.4) this.seenCells.add(`${x},${y}`);
      }
    }
  }

  lightRadiusCells() {
    const t = Math.max(0, Math.min(1, this.oil / 100));
    return PLAYER.lightCellsLow + (PLAYER.lightCells - PLAYER.lightCellsLow) * Math.pow(t, 0.6);
  }

  compassTarget() {
    const here = cellOf(this.player);
    let best = null, bestDist = Infinity;
    this.maze.keys.forEach((key, i) => {
      if (this.keysTaken.has(i)) return;
      const d = Math.hypot(key.x - here.x, key.y - here.y);
      if (d < bestDist) { bestDist = d; best = key; }
    });
    return best || this.maze.exit;
  }

  dropChalk(cell, audio) {
    if (this.screen !== 'play' || this.chalkLeft <= 0) return false;
    if (this.chalkMarks.some((m) => m.x === cell.x && m.y === cell.y)) return false;
    this.chalkMarks.push({ x: cell.x, y: cell.y });
    this.chalkLeft -= 1;
    this.chalkUsed += 1;
    if (audio) audio.chalkMark();
    return true;
  }

  update(dt, dir, compassHeld, audio) {
    if (this.screen !== 'play') return;
    this.totalTime += dt;
    this.levelTime += dt;

    this.movePlayer(dir, dt, audio);

    const here = cellOf(this.player);
    if (here.x !== this.lastCell.x || here.y !== this.lastCell.y) {
      this.levelSteps += 1;
      this.totalSteps += 1;
      this.lastCell = here;
    }
    this.inkAroundPlayer();

    // Oil: the clock you can see shrinking. The compass drinks faster.
    this.compassOn = Boolean(compassHeld) && this.oil > 0;
    this.oil -= this.level.oilDrain * dt;
    if (this.compassOn) {
      this.oil -= PLAYER.compassOilPerSecond * dt;
      const target = cellCentre(this.compassTarget());
      this.compassAngle = Math.atan2(target.y - this.player.y, target.x - this.player.x);
      if (audio && Math.floor(this.levelTime * 2) !== Math.floor((this.levelTime - dt) * 2)) audio.compassTick();
    }
    if (this.oil <= 0) {
      this.oil = 0;
      this.screen = 'lost';
      this.say('The lantern gutters out. The hedge keeps you.');
      if (audio) audio.oilDies();
      return;
    }

    const near = (cell, tiles) => {
      const c = cellCentre(cell);
      return Math.hypot(c.x - this.player.x, c.y - this.player.y) < tiles;
    };

    this.maze.keys.forEach((key, i) => {
      if (this.keysTaken.has(i) || !near(key, 0.95)) return;
      this.keysTaken.add(i);
      this.keysHeld += 1;
      this.say(this.keysHeld >= 3
        ? 'Third key. Somewhere, the gate unseals.'
        : `Brass key ${this.keysHeld} of 3 — it is warm from the dark.`);
      if (audio) (this.keysHeld >= 3 ? audio.gateOpens() : audio.keyChime());
    });

    this.maze.flasks.forEach((flask, i) => {
      if (this.flasksTaken.has(i) || !near(flask, 0.9)) return;
      this.flasksTaken.add(i);
      this.oil = Math.min(100, this.oil + PLAYER.flaskOil);
      this.say('An oil flask, still full. The light stands taller.');
      if (audio) audio.flaskGlug();
    });

    if (near(this.maze.exit, 1.0)) {
      if (this.keysHeld >= 3) {
        if (this.levelIndex >= LEVELS.length - 1) {
          this.screen = 'won';
          this.say('Out. The night air has never tasted so plain and good.');
          if (audio) audio.levelDone();
        } else {
          this.screen = 'levelDone';
          this.say(`${this.level.name} is behind you.`);
          if (audio) audio.levelDone();
        }
      } else if (this.totalTime - this.gateWarnedAt > 2.5) {
        this.gateWarnedAt = this.totalTime;
        this.say(`The gate is sealed — ${3 - this.keysHeld} brass key${3 - this.keysHeld === 1 ? '' : 's'} still in the dark.`);
        if (audio) audio.gateSealed();
      }
    }
  }

  nextLevel() {
    if (this.levelIndex < LEVELS.length - 1) {
      this.loadLevel(this.levelIndex + 1);
      this.screen = 'play';
    }
  }

  mapCoverage() {
    return this.seenCells.size / (this.maze.cols * this.maze.rows);
  }

  score() {
    const timePenalty = Math.floor(this.totalTime) * 4;
    const stepPenalty = this.totalSteps * 2;
    return Math.max(0, 6000 - timePenalty - stepPenalty + Math.round(this.oil) * 6 - this.chalkUsed * 15);
  }

  state() {
    const here = cellOf(this.player);
    return {
      screen: this.screen, level: this.levelIndex + 1, levelName: this.level.name,
      cellX: here.x, cellY: here.y, x: +this.player.x.toFixed(2), y: +this.player.y.toFixed(2),
      keys: this.keysHeld, oil: Math.round(this.oil), chalkLeft: this.chalkLeft,
      marks: this.chalkMarks.length, steps: this.totalSteps,
      time: Math.round(this.totalTime), coverage: +this.mapCoverage().toFixed(3),
      compassOn: this.compassOn, score: this.score(),
    };
  }
}

export { NORTH, EAST, SOUTH, WEST };
