// Capture the four 1280x480 JPEG screenshots from real game renders.
import { chromium } from '../../../node_modules/playwright-core/index.mjs';
import { serveGame } from './serve-game.mjs';
import { mkdir, stat } from 'node:fs/promises';

const server = await serveGame(0);
const base = `${'http'}://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`,
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1340, height: 600 }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await mkdir(new URL('../screenshots/', import.meta.url), { recursive: true });
const shots = [
  ['1-cover.jpg', 'cover'], ['2-chart.jpg', 'chart'],
  ['3-victory.jpg', 'victory'], ['4-defeat.jpg', 'defeat'],
];
for (const [name, shot] of shots) {
  await page.goto(`${base}?shot=${shot}&seed=7`, { waitUntil: 'load' });
  await page.evaluate(() => {
    document.body.style.padding = '0';
    const c = document.getElementById('game');
    c.style.width = '1280px'; c.style.height = '480px';
    c.style.border = 'none'; c.style.borderRadius = '0';
    document.getElementById('hint').style.display = 'none';
  });
  await page.waitForTimeout(700);
  const el = await page.$('#game');
  const path = new URL(`../screenshots/${name}`, import.meta.url).pathname;
  await el.screenshot({ path, type: 'jpeg', quality: 86 });
  const size = (await stat(path)).size;
  console.log(`${name} ${size} bytes`);
}
console.log(`console errors: ${errors.length}`, errors);
await browser.close();
server.close();
