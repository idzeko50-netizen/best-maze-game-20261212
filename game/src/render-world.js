// Drawing the labyrinth itself: hedge-and-stone walls, slab floors, the
// brass keys, the sealed gate, and the lantern light that decides how
// much of it you are allowed to see at once.

import { MAZE_VIEW, PALETTE } from './config.js';
import { cellCentre, cellOf } from './game-state.js';
import { cellHash } from './random.js';

// Where the maze sits on screen this frame. The camera follows the
// lantern, clamped so the hedge never scrolls past its own edge; small
// mazes simply centre.
export function viewTransform(game) {
  const tilesX = game.maze.cols * 2 + 1;
  const tilesY = game.maze.rows * 2 + 1;
  const tile = Math.min(28, Math.floor(MAZE_VIEW.height / tilesY), Math.floor(MAZE_VIEW.width / Math.min(tilesX, 34)));
  const worldW = tilesX * tile, worldH = tilesY * tile;
  const clampCam = (focus, world, view) =>
    world <= view ? (world - view) / 2 : Math.max(0, Math.min(world - view, focus - view / 2));
  return {
    tile,
    camX: clampCam(game.player.x * tile, worldW, MAZE_VIEW.width),
    camY: clampCam(game.player.y * tile, worldH, MAZE_VIEW.height),
  };
}

export function screenToCell(game, sx, sy) {
  const v = viewTransform(game);
  const tx = (sx - MAZE_VIEW.x + v.camX) / v.tile;
  const ty = (sy - MAZE_VIEW.y + v.camY) / v.tile;
  return { x: Math.floor(tx / 2), y: Math.floor(ty / 2), tileX: tx, tileY: ty };
}

function drawFloorTile(ctx, px, py, size, tx, ty, seen) {
  ctx.fillStyle = seen ? PALETTE.stoneFloor : PALETTE.stoneFloorDim;
  ctx.fillRect(px, py, size + 1, size + 1);
  ctx.strokeStyle = 'rgba(90,72,44,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
  const h = cellHash(tx, ty, 3);
  ctx.fillStyle = 'rgba(90,72,44,0.28)';
  ctx.beginPath();
  ctx.arc(px + size * (0.25 + h * 0.5), py + size * (0.3 + cellHash(tx, ty, 4) * 0.45), 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawHedgeTile(ctx, px, py, size, tx, ty, lit) {
  ctx.fillStyle = lit ? PALETTE.hedge : PALETTE.hedgeDark;
  ctx.fillRect(px, py, size + 1, size + 1);
  // Stone cap along the top edge, leaf tufts below it: walls read as
  // hedge over old wall, not as flat blocks.
  ctx.fillStyle = lit ? '#3d5a4a' : '#274536';
  ctx.fillRect(px, py, size + 1, Math.max(3, size * 0.16));
  for (let i = 0; i < 4; i++) {
    const hx = px + size * (0.14 + cellHash(tx, ty, 10 + i) * 0.72);
    const hy = py + size * (0.3 + cellHash(tx, ty, 20 + i) * 0.6);
    ctx.fillStyle = i % 2 ? PALETTE.hedgeLit : '#265c3e';
    ctx.beginPath();
    ctx.arc(hx, hy, size * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawKey(ctx, cx, cy, s, glow) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.6);
  if (glow) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 1.9);
    g.addColorStop(0, 'rgba(255,217,122,0.55)');
    g.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-s * 2, -s * 2, s * 4, s * 4);
  }
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = Math.max(2.4, s * 0.22);
  ctx.beginPath(); ctx.arc(-s * 0.45, 0, s * 0.42, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.05, 0); ctx.lineTo(s * 0.95, 0);
  ctx.moveTo(s * 0.62, 0); ctx.lineTo(s * 0.62, s * 0.42);
  ctx.moveTo(s * 0.95, 0); ctx.lineTo(s * 0.95, s * 0.55);
  ctx.stroke();
  ctx.restore();
}

function drawFlask(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#b85c2e';
  ctx.beginPath();
  ctx.moveTo(-s * 0.16, -s * 0.7); ctx.lineTo(s * 0.16, -s * 0.7);
  ctx.lineTo(s * 0.42, s * 0.1);
  ctx.quadraticCurveTo(s * 0.5, s * 0.75, 0, s * 0.78);
  ctx.quadraticCurveTo(-s * 0.5, s * 0.75, -s * 0.42, s * 0.1);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8a34e';
  ctx.fillRect(-s * 0.3, s * 0.18, s * 0.6, s * 0.34);
  ctx.fillStyle = '#5c3a1e';
  ctx.fillRect(-s * 0.18, -s * 0.92, s * 0.36, s * 0.24);
  ctx.restore();
}

function drawExitGate(ctx, game, cx, cy, cellPx, now) {
  const open = game.keysHeld >= 3;
  const pulse = 0.75 + Math.sin(now * 2.6) * 0.25;
  ctx.save();
  ctx.translate(cx, cy);
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, cellPx * (open ? 2.1 : 1.45));
  g.addColorStop(0, open ? `rgba(95,232,192,${0.5 * pulse})` : `rgba(95,232,192,${0.3 * pulse})`);
  g.addColorStop(1, 'rgba(95,232,192,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-cellPx * 2.2, -cellPx * 2.2, cellPx * 4.4, cellPx * 4.4);
  // Stone arch with two pillars and a glowing doorway.
  ctx.fillStyle = '#2c4a3c';
  ctx.fillRect(-cellPx * 0.52, -cellPx * 0.62, cellPx * 0.2, cellPx * 1.24);
  ctx.fillRect(cellPx * 0.32, -cellPx * 0.62, cellPx * 0.2, cellPx * 1.24);
  ctx.beginPath();
  ctx.arc(0, -cellPx * 0.42, cellPx * 0.52, Math.PI, 0);
  ctx.lineTo(cellPx * 0.52, -cellPx * 0.2);
  ctx.lineTo(-cellPx * 0.52, -cellPx * 0.2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = open ? '#a9f5dc' : PALETTE.exitDeep;
  ctx.beginPath();
  ctx.moveTo(-cellPx * 0.3, cellPx * 0.62);
  ctx.lineTo(-cellPx * 0.3, -cellPx * 0.3);
  ctx.quadraticCurveTo(0, -cellPx * 0.78, cellPx * 0.3, -cellPx * 0.3);
  ctx.lineTo(cellPx * 0.3, cellPx * 0.62);
  ctx.closePath(); ctx.fill();
  if (!open) {
    // Three seal-runes across the doorway, one lit per key carried.
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < game.keysHeld ? PALETTE.brassBright : 'rgba(240,230,204,0.35)';
      ctx.beginPath();
      ctx.arc((i - 1) * cellPx * 0.24, -cellPx * 0.05, cellPx * 0.075, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(16,32,26,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-cellPx * 0.3, cellPx * 0.28); ctx.lineTo(cellPx * 0.3, cellPx * 0.05);
    ctx.moveTo(-cellPx * 0.3, cellPx * 0.05); ctx.lineTo(cellPx * 0.3, cellPx * 0.28);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer(ctx, game, cx, cy, cellPx, now) {
  const p = game.player;
  const bob = p.moving ? Math.sin(p.stride * 2.4) * cellPx * 0.035 : Math.sin(now * 2) * cellPx * 0.015;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, cellPx * 0.34, cellPx * 0.3, cellPx * 0.11, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak: a deep red bell, hem swaying against the walk.
  ctx.fillStyle = PALETTE.cloak;
  ctx.beginPath();
  ctx.moveTo(0, -cellPx * 0.42);
  ctx.quadraticCurveTo(cellPx * 0.38, -cellPx * 0.1, cellPx * 0.34, cellPx * 0.38);
  ctx.quadraticCurveTo(0, cellPx * 0.48, -cellPx * 0.34, cellPx * 0.38);
  ctx.quadraticCurveTo(-cellPx * 0.38, -cellPx * 0.1, 0, -cellPx * 0.42);
  ctx.fill();
  ctx.fillStyle = PALETTE.cloakDark;
  ctx.beginPath();
  ctx.moveTo(0, -cellPx * 0.42);
  ctx.quadraticCurveTo(cellPx * 0.2, 0, cellPx * 0.16, cellPx * 0.4);
  ctx.quadraticCurveTo(0, cellPx * 0.46, -cellPx * 0.05, cellPx * 0.4);
  ctx.quadraticCurveTo(-cellPx * 0.12, 0, 0, -cellPx * 0.42);
  ctx.fill();
  // Hood and face, turned toward the walk.
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath(); ctx.arc(Math.cos(p.facing) * cellPx * 0.05, -cellPx * 0.3, cellPx * 0.17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.cloakDark;
  ctx.lineWidth = cellPx * 0.11;
  ctx.beginPath(); ctx.arc(0, -cellPx * 0.3, cellPx * 0.2, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
  // The lantern, held out toward the facing, flame flickering.
  const lx = Math.cos(p.facing) * cellPx * 0.44;
  const ly = Math.sin(p.facing) * cellPx * 0.3 + cellPx * 0.08;
  ctx.strokeStyle = '#3a2c18';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, cellPx * 0.02); ctx.lineTo(lx, ly - cellPx * 0.16); ctx.stroke();
  const flicker = 0.85 + Math.sin(now * 11) * 0.08 + Math.sin(now * 23.7) * 0.07;
  ctx.fillStyle = `rgba(255,${Math.round(190 * flicker)},90,0.95)`;
  ctx.fillRect(lx - cellPx * 0.11, ly - cellPx * 0.14, cellPx * 0.22, cellPx * 0.3);
  ctx.strokeStyle = '#2c2113';
  ctx.lineWidth = 2;
  ctx.strokeRect(lx - cellPx * 0.11, ly - cellPx * 0.14, cellPx * 0.22, cellPx * 0.3);
  ctx.restore();
}

export function drawWorld(ctx, game, now) {
  const v = viewTransform(game);
  const { tile } = v;
  const cellPx = tile * 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(MAZE_VIEW.x, MAZE_VIEW.y, MAZE_VIEW.width, MAZE_VIEW.height);
  ctx.clip();
  ctx.fillStyle = '#071009';
  ctx.fillRect(MAZE_VIEW.x, MAZE_VIEW.y, MAZE_VIEW.width, MAZE_VIEW.height);

  const toScreen = (tx, ty) => ({
    x: MAZE_VIEW.x + tx * tile - v.camX,
    y: MAZE_VIEW.y + ty * tile - v.camY,
  });
  const here = cellOf(game.player);
  const lightTiles = game.lightRadiusCells() * 2;

  const tx0 = Math.max(0, Math.floor(v.camX / tile));
  const ty0 = Math.max(0, Math.floor(v.camY / tile));
  const tx1 = Math.min(game.maze.cols * 2, tx0 + Math.ceil(MAZE_VIEW.width / tile) + 1);
  const ty1 = Math.min(game.maze.rows * 2, ty0 + Math.ceil(MAZE_VIEW.height / tile) + 1);

  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const { x: px, y: py } = toScreen(tx, ty);
      const cell = { x: Math.floor(tx / 2), y: Math.floor(ty / 2) };
      const seen = game.seenCells.has(`${cell.x},${cell.y}`);
      const distTiles = Math.hypot(tx + 0.5 - game.player.x, ty + 0.5 - game.player.y);
      if (game.isWallTile(tx, ty)) {
        drawHedgeTile(ctx, px, py, tile, tx, ty, distTiles < lightTiles);
      } else {
        drawFloorTile(ctx, px, py, tile, tx, ty, seen);
      }
    }
  }

  // Shifting hedges mid-breath: leaves creeping over the passage.
  for (const hedge of game.maze.hedges) {
    const amount = game.hedgeClosedAmount(hedge);
    if (amount <= 0) continue;
    const c = cellCentre(hedge);
    const { x: px, y: py } = toScreen(c.x - 0.5, c.y - 0.5);
    ctx.save();
    ctx.globalAlpha = Math.min(1, amount + 0.25);
    drawHedgeTile(ctx, px, py, tile, hedge.x * 2 + 1, hedge.y * 2 + 1, true);
    ctx.restore();
    if (amount < 0.55) {
      ctx.fillStyle = PALETTE.brassBright;
      ctx.font = `700 ${Math.round(cellPx * 0.3)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText('!', px + tile / 2, py - 4);
    }
  }

  // Chalk marks: a white arrow-cross where you have already been wrong.
  for (const mark of game.chalkMarks) {
    const c = cellCentre(mark);
    const { x: px, y: py } = toScreen(c.x, c.y);
    ctx.strokeStyle = PALETTE.chalk;
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    const s = cellPx * 0.2;
    ctx.beginPath();
    ctx.moveTo(px - s, py - s); ctx.lineTo(px + s, py + s);
    ctx.moveTo(px + s, py - s); ctx.lineTo(px - s, py + s);
    ctx.stroke();
  }

  game.maze.flasks.forEach((flask, i) => {
    if (game.flasksTaken.has(i)) return;
    const c = cellCentre(flask);
    const { x: px, y: py } = toScreen(c.x, c.y);
    drawFlask(ctx, px, py, cellPx * 0.34);
  });

  // The start arch, so backtracking has a landmark.
  const startC = cellCentre(game.maze.start);
  const startS = toScreen(startC.x, startC.y);
  ctx.strokeStyle = 'rgba(240,230,204,0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.arc(startS.x, startS.y, cellPx * 0.36, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);

  const exitC = cellCentre(game.maze.exit);
  const exitS = toScreen(exitC.x, exitC.y);
  drawExitGate(ctx, game, exitS.x, exitS.y, cellPx, now);

  game.maze.keys.forEach((key, i) => {
    if (game.keysTaken.has(i)) return;
    const c = cellCentre(key);
    const { x: px, y: py } = toScreen(c.x, c.y);
    const bobY = Math.sin(now * 2.2 + i * 2.1) * cellPx * 0.05;
    drawKey(ctx, px, py + bobY, cellPx * 0.3, true);
  });

  const playerS = toScreen(game.player.x, game.player.y);
  drawPlayer(ctx, game, playerS.x, playerS.y, cellPx, now);

  // Darkness: a radial falloff from the lantern. Remembered corridors
  // stay faintly readable; the unexplored hedge is nearly black.
  const lightPx = lightTiles * tile;
  const dark = ctx.createRadialGradient(playerS.x, playerS.y, lightPx * 0.32, playerS.x, playerS.y, lightPx * 1.55);
  dark.addColorStop(0, 'rgba(4,10,8,0)');
  dark.addColorStop(0.55, 'rgba(4,10,8,0.34)');
  dark.addColorStop(1, 'rgba(3,8,6,0.86)');
  ctx.fillStyle = dark;
  ctx.fillRect(MAZE_VIEW.x, MAZE_VIEW.y, MAZE_VIEW.width, MAZE_VIEW.height);

  // Warm lantern wash over the lit circle.
  const warm = ctx.createRadialGradient(playerS.x, playerS.y, 6, playerS.x, playerS.y, lightPx * 0.95);
  warm.addColorStop(0, 'rgba(255,196,96,0.20)');
  warm.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(MAZE_VIEW.x, MAZE_VIEW.y, MAZE_VIEW.width, MAZE_VIEW.height);

  // Beacons through the dark: the gate always glows faintly so the way
  // out is worth finding, and a carried compass draws its needle here.
  if (exitS.x > MAZE_VIEW.x - 60 && exitS.x < MAZE_VIEW.x + MAZE_VIEW.width + 60) {
    const beacon = ctx.createRadialGradient(exitS.x, exitS.y, 2, exitS.x, exitS.y, cellPx * 1.5);
    beacon.addColorStop(0, 'rgba(95,232,192,0.4)');
    beacon.addColorStop(1, 'rgba(95,232,192,0)');
    ctx.fillStyle = beacon;
    ctx.fillRect(exitS.x - cellPx * 1.6, exitS.y - cellPx * 1.6, cellPx * 3.2, cellPx * 3.2);
    ctx.fillStyle = '#c9f7e6';
    ctx.font = `700 13px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(game.keysHeld >= 3 ? 'EXIT GATE — OPEN' : `EXIT GATE — ${game.keysHeld}/3 KEYS`,
      exitS.x, exitS.y - cellPx * 0.78);
  }
  game.maze.keys.forEach((key, i) => {
    if (game.keysTaken.has(i)) return;
    const c = cellCentre(key);
    const { x: px, y: py } = toScreen(c.x, c.y);
    if (Math.hypot(key.x - here.x, key.y - here.y) > game.lightRadiusCells()) return;
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = '700 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('BRASS KEY', px, py - cellPx * 0.42);
  });

  if (game.compassOn) {
    const a = game.compassAngle;
    ctx.save();
    ctx.translate(playerS.x, playerS.y);
    ctx.rotate(a);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.beginPath();
    ctx.moveTo(cellPx * 0.85, 0); ctx.lineTo(cellPx * 0.55, -cellPx * 0.13); ctx.lineTo(cellPx * 0.55, cellPx * 0.13);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}
