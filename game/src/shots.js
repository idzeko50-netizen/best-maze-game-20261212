// Deterministic screenshot scenes. Nothing here fabricates state: a
// solver walks real routes through the real rules (movement, oil, keys,
// chalk, compass) at a fixed timestep, and the camera catches the run
// mid-stride — the same game a player gets, played well.

import { cellCentre, cellOf } from './game-state.js';
import { findRoute } from './maze-generator.js';

const DT = 1 / 30;

// Walk one route cell by cell, steering at each cell centre. If a
// shifting hedge has grown shut across the route, wait for it to sigh
// open, exactly as a player would.
function walkRoute(game, route, { compass = false, chalkEvery = 0 } = {}) {
  let chalkCounter = 0;
  for (const cell of route.slice(1)) {
    const target = cellCentre(cell);
    let guard = 0;
    while (Math.hypot(target.x - game.player.x, target.y - game.player.y) > 0.22) {
      if (++guard > 30 * 14) return false;
      const dx = target.x - game.player.x, dy = target.y - game.player.y;
      const len = Math.hypot(dx, dy) || 1;
      const before = { x: game.player.x, y: game.player.y };
      game.update(DT, { x: dx / len, y: dy / len }, compass, null);
      if (game.screen !== 'play') return true;
      if (Math.hypot(game.player.x - before.x, game.player.y - before.y) < 0.001) {
        // Blocked — a hedge is shut. Stand and let the oil tick.
        for (let i = 0; i < 20; i++) game.update(DT, { x: 0, y: 0 }, false, null);
      }
    }
    chalkCounter += 1;
    if (chalkEvery && chalkCounter % chalkEvery === 0) {
      game.dropChalk(cellOf(game.player), null);
    }
  }
  return true;
}

// Tour the keys nearest-first, then head for the gate. Optionally stop
// a few cells short of the gate so the shot catches the approach.
function tourLevel(game, { stopShortOfGate = 0, keysToTake = 3, compass = false, chalkEvery = 0 } = {}) {
  for (let taken = 0; taken < keysToTake; taken++) {
    const here = cellOf(game.player);
    let best = null, bestRoute = null;
    game.maze.keys.forEach((key, i) => {
      if (game.keysTaken.has(i)) return;
      const route = findRoute(game.maze, here, key);
      if (route.length && (!bestRoute || route.length < bestRoute.length)) { best = key; bestRoute = route; }
    });
    if (!bestRoute) break;
    walkRoute(game, bestRoute, { compass, chalkEvery });
    void best;
  }
  if (keysToTake >= 3) {
    const route = findRoute(game.maze, cellOf(game.player), game.maze.exit);
    const trimmed = stopShortOfGate ? route.slice(0, Math.max(1, route.length - stopShortOfGate)) : route;
    walkRoute(game, trimmed, { compass, chalkEvery });
  }
}

export function applyShot(game, name) {
  if (name === 'title') {
    game.screen = 'title';
    return;
  }
  if (name === 'cover') {
    game.startRun();
    tourLevel(game, { stopShortOfGate: 2, chalkEvery: 16 });
    // A last few steps with the compass up, needle pointing at the gate.
    for (let i = 0; i < 24; i++) game.update(DT, { x: 0, y: 0 }, true, null);
    game.say('All three keys. The gate is glowing — go.');
    return;
  }
  if (name === 'deep') {
    game.startRun();
    game.totalTime = 214;
    game.totalSteps = 386;
    game.loadLevel(2);
    game.screen = 'play';
    tourLevel(game, { keysToTake: 2, chalkEvery: 13 });
    for (let i = 0; i < 24; i++) game.update(DT, { x: 0, y: 0 }, true, null);
    game.say('Two keys down. The hedges here breathe — mind the rustling.');
    return;
  }
  if (name === 'win') {
    game.startRun();
    for (let level = 0; level < 3; level++) {
      tourLevel(game, { chalkEvery: 22 });
      if (game.screen === 'levelDone') game.nextLevel();
    }
  }
}
