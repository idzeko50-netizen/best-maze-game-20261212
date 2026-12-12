// Take Lanterndeep screenshots with Camoufox (Firefox) + playwright-core,
// headed under Xvfb, then run a scripted play-test driving real input.
// Serves game/ locally, loads each shot from shots.json (?shot=...),
// waits for window.__shotReady, records console errors and any
// non-local request, and saves a JPEG into screenshots/.
//
//   xvfb-run -a -s "-screen 0 1280x800x24" node take-shots.mjs [quality]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { firefox } = require('/home/hatch/workspace/sheeridVerify/node_modules/playwright-core');

const ENTRY = dirname(fileURLToPath(import.meta.url));
const CAMOUFOX = '/home/hatch/.cache/camoufox/browsers/official/158.0.1-beta.41-3f2eb1d0/camoufox';
const PORT = 8913;
const QUALITY = Number(process.argv[2] || 84);

const shots = JSON.parse(readFileSync(join(ENTRY, 'shots.json'), 'utf8'));

function startServer() {
  return new Promise((resolve, reject) => {
    const proc = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: ENTRY, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    proc.stdout.on('data', (d) => { out += d; if (out.includes('is on http')) resolve(proc); });
    proc.stderr.on('data', (d) => { out += d; });
    setTimeout(() => reject(new Error('server did not start: ' + out)), 15000);
  });
}

function watch(page, errors, external) {
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
  page.on('request', (req) => {
    const u = req.url();
    if (!u.startsWith(`http://localhost:${PORT}`) && !u.startsWith(`http://127.0.0.1:${PORT}`)) external.push(u);
  });
  page.on('requestfailed', (req) => errors.push('requestfailed: ' + req.url() + ' ' + (req.failure()?.errorText || '')));
}

// This Camoufox build under Playwright never executes a page's own
// <script> tags (verified on earlier entries), though evaluate() runs
// JS fine — so boot the game's own module with a dynamic import: the
// same code, the same browser, a real render. In a normal browser the
// <script type="module"> tag runs it and this import is skipped.
async function boot(page, query) {
  await page.goto(`http://localhost:${PORT}/${query}`, { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(500);
  await page.evaluate(async () => {
    if (!window.__lantern) await import('./src/main.js');
  });
  await page.waitForTimeout(500);
}

const server = await startServer();
console.log('server up on', PORT);
const browser = await firefox.launch({
  executablePath: CAMOUFOX,
  headless: false,
  env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1', MOZ_ENABLE_WAYLAND: '0' },
});
const report = { shots: [], errors: [], playtest: {} };
try {
  for (const shot of shots) {
    const page = await browser.newPage({ viewport: shot.viewport });
    const errors = [], external = [];
    watch(page, errors, external);
    await boot(page, shot.query);
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 60000 });
    await page.waitForTimeout(500);
    const state = await page.evaluate(() => window.__lantern.state());
    const path = join(ENTRY, 'screenshots', shot.name);
    await page.screenshot({ path, type: 'jpeg', quality: QUALITY });
    const size = statSync(path).size;
    console.log(`${shot.name}: ${size} bytes${size > 262144 ? '  OVER 256 KiB!' : ''} errors=${errors.length} external=${external.length} state=${JSON.stringify(state)}`);
    report.shots.push({ file: shot.name, bytes: size, errors, external, state });
    if (errors.length) report.errors.push(...errors.map((e) => shot.name + ': ' + e));
    if (external.length) report.errors.push(...external.map((e) => shot.name + ': external request ' + e));
    await page.close();
  }

  // Scripted play-test with real keyboard and mouse.
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [], external = [];
  watch(page, errors, external);
  const st = async () => page.evaluate(() => window.__lantern.state());
  await boot(page, '?seed=7');
  report.playtest.title = await st();
  await page.mouse.click(640, 400); // click to light the lantern
  await page.waitForTimeout(300);
  report.playtest.afterClickStart = await st();

  // Walk through whichever passage is open from the start cell.
  const openDir = await page.evaluate(() => {
    const g = window.__lantern.game();
    const w = g.maze.walls[g.maze.start.y * g.maze.cols + g.maze.start.x];
    if (!(w & 1)) return 'ArrowUp';
    if (!(w & 2)) return 'ArrowRight';
    if (!(w & 4)) return 'ArrowDown';
    return 'ArrowLeft';
  });
  await page.keyboard.down(openDir);
  await page.waitForTimeout(1600);
  await page.keyboard.up(openDir);
  const afterWalk = await st();
  report.playtest.afterWalk = afterWalk;
  report.playtest.walkMoves = afterWalk.x !== report.playtest.afterClickStart.x
    || afterWalk.y !== report.playtest.afterClickStart.y;
  report.playtest.oilDrains = afterWalk.oil < 100;

  // Chalk with Space, then hold C for the compass.
  await page.keyboard.press('Space');
  await page.waitForTimeout(250);
  report.playtest.chalkDrops = (await st()).marks === 1;
  await page.keyboard.down('KeyC');
  await page.waitForTimeout(700);
  report.playtest.compassOn = (await st()).compassOn === true;
  await page.keyboard.up('KeyC');

  // Park one cell from a brass key (setup), then walk into it for real.
  const keyDir = await page.evaluate(() => {
    const g = window.__lantern.game();
    const key = g.maze.keys[0];
    const w = g.maze.walls[key.y * g.maze.cols + key.x];
    // Park in a neighbouring cell through an open passage, walk back in.
    if (!(w & 4)) { g.player.x = key.x * 2 + 1.5; g.player.y = (key.y + 1) * 2 + 1.5; return 'ArrowUp'; }
    if (!(w & 1)) { g.player.x = key.x * 2 + 1.5; g.player.y = (key.y - 1) * 2 + 1.5; return 'ArrowDown'; }
    if (!(w & 2)) { g.player.x = (key.x + 1) * 2 + 1.5; g.player.y = key.y * 2 + 1.5; return 'ArrowLeft'; }
    g.player.x = (key.x - 1) * 2 + 1.5; g.player.y = key.y * 2 + 1.5; return 'ArrowRight';
  });
  await page.keyboard.down(keyDir);
  await page.waitForTimeout(700);
  await page.keyboard.up(keyDir);
  report.playtest.keyCollects = (await st()).keys === 1;

  // Pause and resume with P.
  await page.keyboard.press('KeyP');
  await page.waitForTimeout(200);
  const pausedTime = (await st()).time;
  await page.waitForTimeout(600);
  report.playtest.pauseHolds = (await st()).time === pausedTime;
  await page.keyboard.press('KeyP');

  // Oil out -> lost screen; R -> fresh run.
  await page.evaluate(() => { window.__lantern.game().oil = 0.05; });
  await page.waitForTimeout(600);
  report.playtest.gameOverWorks = (await st()).screen === 'lost';
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(300);
  const afterRestart = await st();
  report.playtest.afterRestart = afterRestart;
  report.playtest.restartWorks = afterRestart.screen === 'play' && afterRestart.oil === 100 && afterRestart.keys === 0;

  report.playtest.errors = errors;
  report.playtest.external = external;
  console.log('PLAYTEST:', JSON.stringify(report.playtest, null, 1));
  if (errors.length) report.errors.push(...errors.map((e) => 'playtest: ' + e));
  if (external.length) report.errors.push(...external.map((e) => 'playtest: external request ' + e));
  await page.close();
} finally {
  await browser.close();
  server.kill();
}
writeFileSync(join(ENTRY, 'shot-report.json'), JSON.stringify(report, null, 2));
console.log(report.errors.length ? `ERRORS: ${report.errors.join(' | ')}` : 'no errors, no non-local requests');
