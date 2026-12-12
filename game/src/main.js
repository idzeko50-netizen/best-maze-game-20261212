// Boot and the fixed-timestep loop: input in, game state forward,
// world + parchment map + HUD out. Also handles the ?shot= scenes the
// screenshots are taken from, and exposes state for the play-test.

import { LanternAudio } from './audio.js';
import { MAZE_VIEW, PALETTE, STAGE } from './config.js';
import { LanterndeepGame, cellOf } from './game-state.js';
import { Input } from './input.js';
import { drawEndScreen, drawSidePanel, drawTitleScreen, drawTopBar } from './render-hud.js';
import { drawWorld, screenToCell } from './render-world.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261212;

const game = new LanterndeepGame(seed);
const input = new Input(canvas);
const audio = new LanternAudio();
let paused = false;

const shot = params.get('shot');
if (shot) applyShot(game, shot);

// Fit the 1280x800 stage into the window without distorting it.
function fitStage() {
  const scale = Math.min(innerWidth / STAGE.width, innerHeight / STAGE.height);
  canvas.style.width = `${Math.floor(STAGE.width * scale)}px`;
  canvas.style.height = `${Math.floor(STAGE.height * scale)}px`;
}
addEventListener('resize', fitStage);
fitStage();

function handlePress(code) {
  audio.wake();
  if (code === 'KeyM') { audio.muted = !audio.muted; return; }
  if (game.screen === 'title' && (code === 'Enter' || code === 'Space')) { game.startRun(); return; }
  if (game.screen === 'levelDone' && code === 'Enter') { game.nextLevel(); return; }
  if ((game.screen === 'won' || game.screen === 'lost') && (code === 'KeyR' || code === 'Enter')) {
    game.startRun(); return;
  }
  if (game.screen === 'play') {
    if (code === 'KeyP' || code === 'Escape') paused = !paused;
    if (code === 'KeyR') game.startRun();
    if (code === 'Space' && !paused) {
      if (!game.dropChalk(cellOf(game.player), audio)) game.say('No chalk left in the pouch.');
    }
  }
}

function handleClick(click) {
  audio.wake();
  if (game.screen === 'title') { game.startRun(); return; }
  if (game.screen === 'levelDone') { game.nextLevel(); return; }
  if (game.screen === 'won' || game.screen === 'lost') { game.startRun(); return; }
  if (game.screen !== 'play' || paused) return;
  if (click.x >= MAZE_VIEW.x + MAZE_VIEW.width) return; // the map panel is for reading
  const cell = screenToCell(game, click.x, click.y);
  const here = cellOf(game.player);
  if (cell.x < 0 || cell.y < 0 || cell.x >= game.maze.cols || cell.y >= game.maze.rows) return;
  if (Math.hypot(cell.x - here.x, cell.y - here.y) > 3.6) {
    game.say('Too far to chalk — mark where your lantern reaches.');
    return;
  }
  if (game.isWallTile(cell.x * 2 + 1, cell.y * 2 + 1)) return;
  if (!game.dropChalk(cell, audio)) game.say('No chalk left, or that spot is already marked.');
}

let last = performance.now();
let accumulator = 0;
let frames = 0;
const STEP = 1 / 60;

function frame(nowMs) {
  const now = nowMs / 1000;
  accumulator += Math.min(0.1, (nowMs - last) / 1000);
  last = nowMs;

  for (const code of input.takePresses()) handlePress(code);
  for (const click of input.takeClicks()) handleClick(click);

  while (accumulator >= STEP) {
    // Screenshot scenes hold the compass up, as the solver left it.
    const shotCompass = shot === 'cover' || shot === 'deep';
    if (!paused) game.update(STEP, input.walkDirection(), input.compassHeld() || shotCompass, audio);
    accumulator -= STEP;
  }

  ctx.fillStyle = PALETTE.night;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  drawWorld(ctx, game, now);
  drawTopBar(ctx, game);
  drawSidePanel(ctx, game, now);
  if (game.screen === 'title') drawTitleScreen(ctx, game, now);
  if (game.screen === 'won' || game.screen === 'lost' || game.screen === 'levelDone') drawEndScreen(ctx, game);
  if (paused && game.screen === 'play') {
    ctx.fillStyle = 'rgba(5,11,8,0.55)';
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = '700 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — the oil waits with you', STAGE.width / 2, STAGE.height / 2);
  }

  frames += 1;
  if (shot && frames >= 4) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__lantern = {
  state: () => game.state(),
  game: () => game,
};
