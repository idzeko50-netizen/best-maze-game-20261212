// The parchment map: it inks itself as you walk. Corridors you have seen
// are drawn in brown ink, walked cells darker, chalk marks as crosses,
// and the gate and keys appear once your lantern has found them.

import { MAP_PANEL, PALETTE } from './config.js';
import { cellOf } from './game-state.js';
import { EAST, SOUTH } from './maze-generator.js';
import { cellHash } from './random.js';

export function drawParchmentMap(ctx, game, now) {
  const { cols, rows, walls } = game.maze;
  const box = { x: MAP_PANEL.x + 26, y: MAP_PANEL.y + 58, width: MAP_PANEL.width - 52, height: 392 };
  const cell = Math.min(box.width / cols, box.height / rows);
  const ox = box.x + (box.width - cell * cols) / 2;
  const oy = box.y + (box.height - cell * rows) / 2;

  // Parchment sheet with burnt-soft edges and fibre speckle.
  ctx.fillStyle = PALETTE.parchment;
  ctx.beginPath();
  ctx.roundRect(box.x - 12, box.y - 12, box.width + 24, box.height + 24, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.parchmentEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(150,116,64,${0.05 + cellHash(i, 7) * 0.08})`;
    ctx.fillRect(box.x + cellHash(i, 1) * box.width, box.y + cellHash(i, 2) * box.height, 2, 2);
  }

  const seen = (x, y) => game.seenCells.has(`${x},${y}`);
  const walked = (x, y) => game.walkedCells.has(`${x},${y}`);

  // Inked corridors: a cell plus stubs toward every open passage, so the
  // map reads as routes, not as a grid of boxes.
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!seen(x, y)) continue;
      const cx = ox + (x + 0.5) * cell, cy = oy + (y + 0.5) * cell;
      ctx.fillStyle = walked(x, y) ? 'rgba(122,84,40,0.85)' : 'rgba(122,84,40,0.45)';
      const w = walls[y * cols + x];
      ctx.fillRect(cx - cell * 0.3, cy - cell * 0.3, cell * 0.6, cell * 0.6);
      if (!(w & EAST) && x + 1 < cols) ctx.fillRect(cx, cy - cell * 0.3, cell, cell * 0.6);
      if (!(w & SOUTH) && y + 1 < rows) ctx.fillRect(cx - cell * 0.3, cy, cell * 0.6, cell);
    }
  }

  // Hedge lines around inked cells, drawn only where a wall stands.
  ctx.strokeStyle = 'rgba(63,84,52,0.9)';
  ctx.lineWidth = Math.max(1.6, cell * 0.14);
  ctx.lineCap = 'round';
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!seen(x, y)) continue;
      const px = ox + x * cell, py = oy + y * cell;
      const w = walls[y * cols + x];
      ctx.beginPath();
      if (w & 1) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (w & 2) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
      if (w & 4) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (w & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      ctx.stroke();
    }
  }

  const markAt = (c) => ({ x: ox + (c.x + 0.5) * cell, y: oy + (c.y + 0.5) * cell });

  for (const mark of game.chalkMarks) {
    const p = markAt(mark);
    ctx.strokeStyle = '#8c2f39';
    ctx.lineWidth = 2.2;
    const s = cell * 0.26;
    ctx.beginPath();
    ctx.moveTo(p.x - s, p.y - s); ctx.lineTo(p.x + s, p.y + s);
    ctx.moveTo(p.x + s, p.y - s); ctx.lineTo(p.x - s, p.y + s);
    ctx.stroke();
  }

  game.maze.keys.forEach((key, i) => {
    if (game.keysTaken.has(i) || !seen(key.x, key.y)) return;
    const p = markAt(key);
    ctx.fillStyle = '#b57e14';
    ctx.beginPath(); ctx.arc(p.x, p.y, cell * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = `700 ${Math.round(cell * 0.42)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('K', p.x, p.y + cell * 0.15);
  });

  if (seen(game.maze.exit.x, game.maze.exit.y)) {
    const p = markAt(game.maze.exit);
    const pulse = 1 + Math.sin(now * 3) * 0.12;
    ctx.fillStyle = PALETTE.exitDeep;
    ctx.beginPath(); ctx.arc(p.x, p.y, cell * 0.42 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9fff1';
    ctx.font = `700 ${Math.round(cell * 0.4)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', p.x, p.y - cell * 0.55);
  }

  const start = markAt(game.maze.start);
  ctx.strokeStyle = 'rgba(90,64,32,0.8)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(start.x, start.y, cell * 0.3, 0, Math.PI * 2); ctx.stroke();

  // You, a red dot with a lantern halo, facing tick included.
  const here = cellOf(game.player);
  const me = {
    x: ox + ((game.player.x - 0.5) / 2) * cell,
    y: oy + ((game.player.y - 0.5) / 2) * cell,
  };
  const halo = ctx.createRadialGradient(me.x, me.y, 2, me.x, me.y, cell * 1.5);
  halo.addColorStop(0, 'rgba(224,169,62,0.55)');
  halo.addColorStop(1, 'rgba(224,169,62,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(me.x - cell * 1.6, me.y - cell * 1.6, cell * 3.2, cell * 3.2);
  ctx.fillStyle = PALETTE.cloak;
  ctx.beginPath(); ctx.arc(me.x, me.y, Math.max(4, cell * 0.3), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff6dd';
  ctx.lineWidth = 2;
  ctx.stroke();
  void here;

  // Legend in the parchment's spare margin: what the ink means.
  const legendY = box.y + box.height - 8;
  ctx.font = '600 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5c4520';
  ctx.fillText('● you    K brass key    EXIT gate    × chalk mark', box.x + box.width / 2, legendY);
  ctx.font = 'italic 400 12px Georgia, serif';
  ctx.fillStyle = 'rgba(92,69,32,0.75)';
  ctx.fillText('blank parchment is ground your lantern has not reached', box.x + box.width / 2, legendY - 20);
}
