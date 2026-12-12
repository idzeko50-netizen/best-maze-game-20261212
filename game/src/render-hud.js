// Everything around the maze: the top bar (time, steps, keys, oil), the
// side panel with objective, compass dial, log and controls, and the
// title / level-complete / win / lost screens.

import { HUD_HEIGHT, LEVELS, MAP_PANEL, PALETTE, STAGE } from './config.js';
import { drawParchmentMap } from './render-map.js';
import { drawKey } from './render-world.js';

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function label(ctx, text, x, y, { size = 12, colour = PALETTE.textDim, align = 'left', weight = 700 } = {}) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

export function drawTopBar(ctx, game) {
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, STAGE.width, HUD_HEIGHT);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(0, HUD_HEIGHT - 2, STAGE.width, 2);

  label(ctx, 'LANTERNDEEP', 22, 30, { size: 21, colour: PALETTE.brassBright });
  label(ctx, `Level ${game.levelIndex + 1} of 3 · ${game.level.name}`, 22, 52, { size: 13, weight: 400 });

  const stat = (x, name, value) => {
    label(ctx, name, x, 24, { size: 11 });
    label(ctx, value, x, 50, { size: 20, colour: PALETTE.text });
  };
  stat(330, 'TIME', formatTime(game.totalTime));
  stat(420, 'STEPS', String(game.totalSteps));
  stat(512, 'MAP INKED', `${Math.round(game.mapCoverage() * 100)}%`);

  label(ctx, 'BRASS KEYS', 632, 24, { size: 11 });
  for (let i = 0; i < 3; i++) {
    ctx.save();
    if (i >= game.keysHeld) ctx.globalAlpha = 0.22;
    drawKey(ctx, 652 + i * 42, 42, 13, i < game.keysHeld);
    ctx.restore();
  }

  label(ctx, 'LANTERN OIL', 792, 24, { size: 11 });
  ctx.fillStyle = 'rgba(240,230,204,0.16)';
  ctx.beginPath(); ctx.roundRect(792, 32, 150, 14, 7); ctx.fill();
  const oilColour = game.oil < 22 ? PALETTE.danger : game.oil < 45 ? '#e08a3e' : PALETTE.brass;
  ctx.fillStyle = oilColour;
  if (game.oil > 1) {
    ctx.beginPath(); ctx.roundRect(792, 32, Math.max(12, 150 * game.oil / 100), 14, 7); ctx.fill();
  }
  label(ctx, `${Math.round(game.oil)}%`, 950, 45, { size: 14, colour: PALETTE.text });
  label(ctx, `CHALK × ${game.chalkLeft}`, 1020, 45, { size: 14, colour: PALETTE.text });
  label(ctx, game.compassOn ? 'COMPASS ●' : 'COMPASS ○ hold C', 1130, 45,
    { size: 13, colour: game.compassOn ? PALETTE.brassBright : PALETTE.textDim });
}

function drawCompassDial(ctx, game, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#16281f';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    ctx.strokeStyle = 'rgba(240,230,204,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
    ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  label(ctx, 'N', 0, -r * 0.52, { size: 11, align: 'center' });
  if (game.compassOn) {
    ctx.rotate(game.compassAngle);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.beginPath();
    ctx.moveTo(r * 0.82, 0); ctx.lineTo(-r * 0.2, -r * 0.2); ctx.lineTo(-r * 0.2, r * 0.2);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(240,230,204,0.35)';
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawSidePanel(ctx, game, now) {
  ctx.fillStyle = '#0e1d16';
  ctx.fillRect(MAP_PANEL.x, MAP_PANEL.y, MAP_PANEL.width, MAP_PANEL.height);
  ctx.fillStyle = 'rgba(224,169,62,0.55)';
  ctx.fillRect(MAP_PANEL.x, MAP_PANEL.y, 2, MAP_PANEL.height);

  label(ctx, 'PARCHMENT MAP — inks as you walk', MAP_PANEL.x + 26, MAP_PANEL.y + 34,
    { size: 15, colour: PALETTE.brassBright });
  drawParchmentMap(ctx, game, now);

  const below = MAP_PANEL.y + 478;
  const objective = game.keysHeld >= 3
    ? 'The gate is open. Follow the mint glow out.'
    : `Find ${3 - game.keysHeld} more brass key${3 - game.keysHeld === 1 ? '' : 's'}, then reach the EXIT GATE.`;
  label(ctx, 'OBJECTIVE', MAP_PANEL.x + 26, below, { size: 11 });
  ctx.fillStyle = PALETTE.text;
  ctx.font = '400 16px Georgia, serif';
  ctx.textAlign = 'left';
  wrapText(ctx, objective, MAP_PANEL.x + 26, below + 24, 236, 21);

  drawCompassDial(ctx, game, MAP_PANEL.x + 318, below + 34, 38);
  label(ctx, game.compassOn ? 'nearest key →' : 'hold C: compass', MAP_PANEL.x + 318, below + 92,
    { size: 11, align: 'center' });
  label(ctx, '(drinks oil)', MAP_PANEL.x + 318, below + 108, { size: 11, align: 'center', weight: 400 });

  label(ctx, 'FIELD NOTES', MAP_PANEL.x + 26, below + 96, { size: 11 });
  game.log.slice(0, 2).forEach((entry, i) => {
    ctx.fillStyle = i === 0 ? PALETTE.text : 'rgba(183,169,127,0.75)';
    ctx.font = `${i === 0 ? 600 : 400} 13.5px Georgia, serif`;
    ctx.textAlign = 'left';
    wrapText(ctx, `· ${entry.text}`, MAP_PANEL.x + 26, below + 118 + i * 34, 332, 17, 2);
  });

  const controlsY = STAGE.height - 58;
  ctx.fillStyle = 'rgba(240,230,204,0.08)';
  ctx.fillRect(MAP_PANEL.x + 18, controlsY - 18, MAP_PANEL.width - 36, 48);
  label(ctx, 'WASD / arrows — walk      Click / Space — chalk mark', MAP_PANEL.x + 30, controlsY + 2, { size: 12.5, weight: 400 });
  label(ctx, 'Hold C — compass      M — mute      P — pause      R — restart', MAP_PANEL.x + 30, controlsY + 22, { size: 12.5, weight: 400 });
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      if (lines >= maxLines) return;
      line = word;
    } else line = trial;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

function dimStage(ctx, alpha = 0.62) {
  ctx.fillStyle = `rgba(5,11,8,${alpha})`;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
}

// Overlay screens centre on the maze view, leaving the parchment panel
// readable beside them.
const OVERLAY_CX = 448;
function centred(ctx, text, y, size, colour = PALETTE.text, weight = 700) {
  label(ctx, text, OVERLAY_CX, y, { size, colour, align: 'center', weight });
}

export function drawTitleScreen(ctx, game, now) {
  dimStage(ctx, 0.55);
  const cx = OVERLAY_CX;
  const glow = ctx.createRadialGradient(cx, 300, 10, cx, 300, 420);
  glow.addColorStop(0, `rgba(255,196,96,${0.16 + Math.sin(now * 2) * 0.03})`);
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);

  centred(ctx, 'LANTERNDEEP', 238, 84, PALETTE.brassBright);
  centred(ctx, 'a maze walked by lantern light', 282, 24, PALETTE.text, 400);
  centred(ctx, 'Three labyrinths. Three brass keys in each. One gate that only opens for all of them.', 336, 18, PALETTE.textDim, 400);
  centred(ctx, 'Your parchment map inks itself as you walk — but the oil is always draining,', 366, 18, PALETTE.textDim, 400);
  centred(ctx, 'so every wrong turn is paid for in light.', 392, 18, PALETTE.textDim, 400);

  const rows = [
    ['W A S D / arrows', 'walk the corridors'],
    ['Click or Space', 'drop a chalk mark (limited)'],
    ['Hold C', 'compass needle to the nearest key — drinks oil'],
    ['Oil flasks', 'refill the lantern'],
  ];
  rows.forEach(([key, what], i) => {
    label(ctx, key, cx - 196, 452 + i * 34, { size: 17, colour: PALETTE.brassBright, align: 'right' });
    label(ctx, what, cx - 168, 452 + i * 34, { size: 17, weight: 400 });
  });

  const pulse = 0.72 + Math.sin(now * 3.2) * 0.28;
  ctx.save();
  ctx.globalAlpha = pulse;
  centred(ctx, 'Press ENTER or click to light the lantern', 640, 26, PALETTE.exitGlow);
  ctx.restore();
  centred(ctx, LEVELS.map((l, i) => `${i + 1}. ${l.name}`).join('    ·    '), 700, 15, PALETTE.textDim, 400);
  void game;
}

export function drawEndScreen(ctx, game) {
  dimStage(ctx, 0.66);
  if (game.screen === 'won') {
    centred(ctx, 'OUT OF THE DEEP', 250, 64, PALETTE.exitGlow);
    centred(ctx, 'All three gates behind you, lantern still burning.', 296, 20, PALETTE.text, 400);
  } else if (game.screen === 'lost') {
    centred(ctx, 'THE LIGHT WENT OUT', 250, 58, PALETTE.danger);
    centred(ctx, `The hedge keeps its keys. You reached ${game.level.name}.`, 296, 20, PALETTE.text, 400);
  } else {
    centred(ctx, `${game.level.name.toUpperCase()} — CLEAR`, 250, 52, PALETTE.brassBright);
    centred(ctx, `Next: ${LEVELS[game.levelIndex + 1].name}. ${LEVELS[game.levelIndex + 1].blurb}`, 296, 19, PALETTE.text, 400);
  }
  const stats = [
    ['TIME', formatTime(game.totalTime)],
    ['STEPS COUNTED', String(game.totalSteps)],
    ['OIL LEFT', `${Math.round(game.oil)}%`],
    ['CHALK USED', String(game.chalkUsed)],
    ['SCORE', String(game.score())],
  ];
  stats.forEach(([name, value], i) => {
    const x = OVERLAY_CX - 320 + i * 160;
    label(ctx, name, x, 392, { size: 12, align: 'center' });
    label(ctx, value, x, 432, { size: 34, colour: PALETTE.text, align: 'center' });
  });
  centred(ctx,
    game.screen === 'levelDone' ? 'Press ENTER to descend' : 'Press R or ENTER to walk it again',
    540, 24, PALETTE.exitGlow);
}
