// Scripted playtest: real keyboard/mouse input in headless Chrome, state asserted.
import { chromium } from '../../../node_modules/playwright-core/index.mjs';
import { serveGame } from './serve-game.mjs';

const server = await serveGame(0);
const base = `${'http'}://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`,
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1340, height: 600 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
let passed = 0, total = 0;
function check(name, cond, extra = '') {
  total++;
  if (cond) { passed++; console.log(`PASS ${name} ${extra}`); }
  else console.log(`FAIL ${name} ${extra}`);
}
const state = () => page.evaluate(() => {
  const g = window.__DUSTLINE__.game;
  const s = g.sortie;
  return {
    screen: g.screen, paused: g.paused, help: g.help, muted: g.muted,
    coins: g.progress.coins, upgrades: { ...g.progress.upgrades },
    selected: g.selectedMission, buttons: g.buttons.length,
    sortie: s ? {
      dist: s.dist, x: s.x, alt: s.alt, speed: s.speed, throttle: s.throttle,
      phase: s.phase, gatesHit: s.gatesHit, gatesMissed: s.gatesMissed,
      kitAboard: s.kitAboard, dropScore: s.dropScore, dropDistErr: s.dropDistErr,
      gear: s.gear, flaps: s.flaps, camera: s.camera, hull: s.hull, fuel: s.fuel,
      cause: s.cause, landed: s.landed, score: s.score,
      gate: (() => { const gt = s.course.gates.find((q) => q.state === 'open'); return gt ? { dist: gt.dist, x: gt.x, alt: gt.alt } : null; })(),
      drop: s.course.drop, strip: s.course.strip,
    } : null,
  };
});
async function clickCanvas(cx, cy) {
  const box = await (await page.$('#game')).boundingBox();
  await page.mouse.click(box.x + (cx / 1280) * box.width, box.y + (cy / 480) * box.height);
}
const heldKeys = new Set();
async function setKeys(want) {
  for (const k of [...heldKeys]) if (!want.includes(k)) { await page.keyboard.up(k); heldKeys.delete(k); }
  for (const k of want) if (!heldKeys.has(k)) { await page.keyboard.down(k); heldKeys.add(k); }
}

await page.goto(`${base}?seed=7`, { waitUntil: 'load' });
await page.waitForTimeout(600);
let st = await state();
check('chart loads', st.screen === 'chart' && st.buttons >= 15, `buttons=${st.buttons}`);
await page.keyboard.press('1');
await page.waitForTimeout(150);
st = await state();
check('mission select by key', st.selected === 1);
const coinsBefore = st.coins;
await clickCanvas(622 + 104 + 41, 292 + 43 + 10); // Engine BUY button
await page.waitForTimeout(200);
st = await state();
check('upgrade buy', st.upgrades.engine === 1 && st.coins === coinsBefore - 80, `coins ${coinsBefore}->${st.coins}`);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
st = await state();
check('sortie starts', st.screen === 'flight' && st.sortie.speed > 60, `speed=${st.sortie.speed.toFixed(0)}`);

// Throttle / pitch / roll answer real keys.
const thr0 = st.sortie.throttle;
await setKeys(['e']); await page.waitForTimeout(700); await setKeys([]);
st = await state();
check('throttle up', st.sortie.throttle > thr0 + 0.15, `${thr0.toFixed(2)}->${st.sortie.throttle.toFixed(2)}`);
const alt0 = st.sortie.alt;
await setKeys(['w']); await page.waitForTimeout(900); await setKeys([]);
st = await state();
check('pitch climbs', st.sortie.alt > alt0 + 8, `${alt0.toFixed(0)}->${st.sortie.alt.toFixed(0)}`);
const x0 = st.sortie.x;
await setKeys(['d']); await page.waitForTimeout(700); await setKeys([]);
st = await state();
check('roll moves laterally', st.sortie.x > x0 + 6, `${x0.toFixed(0)}->${st.sortie.x.toFixed(0)}`);

// Autopilot with real keys: gates -> kit drop -> strip landing.
let dropped = false, gearSet = false, flapsSet = false;
const deadline = Date.now() + 240000;
while (Date.now() < deadline) {
  st = await state();
  if (st.screen !== 'flight') break;
  const s = st.sortie;
  const want = [];
  let tx = 0, talt = 1100, tthr = 0.66;
  if (s.gate) { tx = s.gate.x; talt = s.gate.alt; }
  else if (s.kitAboard) {
    tx = s.drop.x - 6; talt = 780;
    if (!dropped && s.dist >= s.drop.dist - 215 && Math.abs(s.x - s.drop.x) < 34) {
      await setKeys([]);
      await page.keyboard.press('Space');
      dropped = true;
      await page.waitForTimeout(250);
      continue;
    }
  } else {
    tx = 0; tthr = 0.33;
    talt = Math.max(0, Math.min(760, (s.strip.dist + 260 - s.dist) * 0.38));
    if (!gearSet) { await page.keyboard.press('g'); gearSet = true; }
    if (!flapsSet) { await page.keyboard.press('f'); flapsSet = true; }
  }
  if (s.x < tx - 5) want.push('d'); else if (s.x > tx + 5) want.push('a');
  if (s.alt < talt - 26) want.push('w'); else if (s.alt > talt + 26) want.push('s');
  if (s.throttle < tthr - 0.04) want.push('e'); else if (s.throttle > tthr + 0.04) want.push('q');
  await setKeys(want);
  await page.waitForTimeout(180);
}
await setKeys([]);
st = await state();
check('gate threaded', st.sortie.gatesHit >= 1, `hit=${st.sortie.gatesHit} missed=${st.sortie.gatesMissed}`);
check('kit drop scored', dropped && st.sortie.dropScore !== null, `err=${st.sortie.dropDistErr}m score=${st.sortie.dropScore}`);
check('strip landing win', st.screen === 'victory' && !!st.sortie.landed,
  `screen=${st.screen} landed=${JSON.stringify(st.sortie.landed)} cause=${st.sortie.cause}`);

// Toggles on a fresh sortie, then a crash loss.
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
await page.keyboard.press('c');
await page.waitForTimeout(150);
st = await state();
check('chase camera toggle', st.sortie.camera === 'chase');
await page.keyboard.press('c');
await page.keyboard.press('p');
await page.waitForTimeout(150);
st = await state();
check('pause', st.paused === true);
await page.keyboard.press('p');
await page.keyboard.press('h');
await page.waitForTimeout(150);
st = await state();
check('help overlay', st.help === true);
await page.keyboard.press('h');
await page.keyboard.press('m');
await page.waitForTimeout(150);
st = await state();
check('mute toggle', st.muted === true);
await page.keyboard.press('m');
// Dive into the canyon floor.
await setKeys(['s', 'e']);
const crashDeadline = Date.now() + 90000;
while (Date.now() < crashDeadline) {
  st = await state();
  if (st.screen !== 'flight') break;
  await page.waitForTimeout(400);
}
await setKeys([]);
st = await state();
check('crash loss with cause', st.screen === 'defeat' && !!st.sortie.cause, `cause=${st.sortie.cause}`);
check('zero console errors', errors.length === 0, errors.join(' | '));
console.log(`PLAYTEST ${passed}/${total}`);
await browser.close();
server.close();
process.exit(passed === total ? 0 : 1);
