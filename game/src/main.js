// DUSTLINE entry point: screen flow, input dispatch, economy and the game loop.
import { W, H } from './config.js';
import { createGame, freshSortie, gradeFor } from './state.js';
import { UPGRADES } from './upgrades.js';
import { attachInput, takePressed, takeClick, pointerState, axis } from './input.js';
import { updateSortie, dropKit } from './physics.js';
import { drawScene } from './terrain.js';
import { drawCockpit, drawChasePlane } from './cockpit.js';
import { drawPanel } from './panel.js';
import { drawHud, objectiveBearing } from './hud.js';
import { drawChart, drawVictory, drawDefeat, drawHelp } from './screens.js';
import { ensureAudio, setMuted, updateEngine, sfx } from './audio.js';
import { burst, dustPuff, updateEffects, clearEffects } from './effects.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const game = createGame(seed);
game.cover = false;

function saveProgress() {
  try { localStorage.setItem('dustline-progress', JSON.stringify(game.progress)); } catch (e) { /* private mode */ }
}
function loadProgress() {
  try {
    const raw = localStorage.getItem('dustline-progress');
    if (raw) game.progress = { ...game.progress, ...JSON.parse(raw) };
  } catch (e) { /* fresh pilot */ }
}
if (!params.get('shot')) loadProgress();

export function startSortie() {
  game.sortie = freshSortie(game.selectedMission, game.progress, seed);
  game.screen = 'flight';
  game.paused = false; game.help = false; game.cover = false; game.result = null;
  clearEffects();
  sfx.click();
}
function finishVictory() {
  const s = game.sortie;
  const g = gradeFor(s);
  const coins = Math.round(s.mission.reward * (0.45 + g.total / 1000));
  game.result = { coins, grade: g.letter, total: g.total };
  game.progress.coins += coins;
  const prev = game.progress.bestGrades[s.mission.id];
  if (!prev || g.total > (game.progress.bestTotals?.[s.mission.id] || 0)) {
    game.progress.bestGrades[s.mission.id] = g.letter;
    game.progress.bestTotals = game.progress.bestTotals || {};
    game.progress.bestTotals[s.mission.id] = g.total;
  }
  game.progress.logbook.push(`${s.mission.name} — grade ${g.letter}, kit ${s.dropDistErr} m from the ring.`);
  game.screen = 'victory';
  dustPuff(W / 2, 322, 30);
  sfx.win();
  saveProgress();
}
function finishDefeat() {
  const s = game.sortie;
  game.progress.logbook.push(`${s.mission.name} — lost: ${s.cause}.`);
  game.screen = 'defeat';
  dustPuff(W / 2, 310, 36);
  sfx.lose();
  saveProgress();
}
function buyUpgrade(key) {
  const line = UPGRADES.find((u) => u.key === key);
  const tier = game.progress.upgrades[key];
  if (!line || tier >= 3) return;
  const cost = line.costs[tier];
  if (game.progress.coins < cost) {
    game.notice = `Not enough coins for ${line.name} tier ${tier + 1} (◉${cost})`;
    sfx.miss();
    return;
  }
  game.progress.coins -= cost;
  game.progress.upgrades[key] = tier + 1;
  game.notice = `${line.name} upgraded to tier ${tier + 1} — ${line.desc}`;
  sfx.buy();
  saveProgress();
}
function handleButton(id) {
  if (id.startsWith('mission-')) {
    game.selectedMission = Number(id.slice(8));
    game.notice = '';
    sfx.click();
  } else if (id === 'start' || id === 'again') startSortie();
  else if (id === 'chart') { game.screen = 'chart'; game.cover = false; sfx.click(); }
  else if (id.startsWith('upgrade-')) buyUpgrade(id.slice(8));
}

function handleKeys(keys) {
  for (const k of keys) {
    if (k === 'm') { game.muted = !game.muted; setMuted(game.muted); game.notice = game.muted ? 'Sound muted' : 'Sound on'; }
    if (k === 'h') game.help = !game.help;
    if (game.screen === 'chart') {
      if (k >= '1' && k <= '8') game.selectedMission = Number(k);
      if (k === 'enter') startSortie();
    } else if (game.screen === 'flight') {
      const s = game.sortie;
      if (k === 'p') game.paused = !game.paused;
      if (k === 'r') startSortie();
      if (k === 'c') { s.camera = s.camera === 'cockpit' ? 'chase' : 'cockpit'; sfx.click(); }
      if (k === 't') { s.assist = !s.assist; s.message = `Gate assist ${s.assist ? 'ON' : 'OFF'}`; s.messageT = 2.5; }
      if (k === 'f') { s.flaps = !s.flaps; sfx.click(); }
      if (k === 'g') { s.gear = !s.gear; sfx.click(); }
      if (k === 'space' && !game.paused && dropKit(s)) {
        s.message = 'Kit away — watch the parachute drift';
        s.messageT = 3;
        sfx.drop();
      }
    } else if (game.screen === 'victory' || game.screen === 'defeat') {
      if (k === 'enter' || k === 'r') startSortie();
      if (k === 'escape') game.screen = 'chart';
    }
  }
}

attachInput(canvas, ensureAudio);
const shot = params.get('shot');
if (shot) applyShot(game, shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  const t = game.time;
  handleKeys(takePressed());
  game.hover = pointerState();
  const click = takeClick();
  if (click && game.screen !== 'flight') {
    const hit = [...game.buttons].reverse().find((b) =>
      !b.disabled && click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h);
    if (hit) handleButton(hit.id);
  } else if (click && game.screen === 'flight' && !game.paused) {
    // Mouse steering: click-drag nudges the nose toward the pointer.
    const s = game.sortie;
    s.roll += Math.max(-1, Math.min(1, (click.x - W / 2) / 420)) * 0.35;
    s.pitch += Math.max(-1, Math.min(1, (210 - click.y) / 260)) * 0.3;
  }

  if (game.screen === 'flight' && !game.paused && !game.help && !game.cover) {
    const events = updateSortie(game.sortie, axis(), dt);
    for (const ev of events) {
      if (ev === 'gate') { sfx.gate(); burst(W / 2, 196, '#7ef0e2', 30, 150); }
      if (ev === 'miss') sfx.miss();
      if (ev === 'scrape') { sfx.scrape(); burst(W / 2 + (Math.random() - 0.5) * 300, 300, '#ffb347', 20, 110); }
      if (ev === 'thud') sfx.thud();
      if (ev === 'warn') sfx.warn();
      if (ev === 'landed') finishVictory();
      if (ev === 'crash') finishDefeat();
    }
  }
  const flying = game.screen === 'flight' && !game.paused;
  updateEngine(game.sortie ? game.sortie.throttle : 0, game.sortie ? game.sortie.speed : 0, flying);

  ctx.clearRect(0, 0, W, H);
  if (game.screen === 'chart') {
    drawChart(ctx, game, t);
  } else {
    drawScene(ctx, game, t);
    if (game.sortie.camera === 'chase' && game.screen === 'flight') drawChasePlane(ctx, game, t);
    else if (game.screen === 'flight') drawCockpit(ctx, game, t);
    if (game.screen === 'flight') {
      drawPanel(ctx, game, objectiveBearing(game.sortie));
      drawHud(ctx, game, t, game.cover);
    }
    if (game.screen === 'victory') drawVictory(ctx, game, t);
    if (game.screen === 'defeat') drawDefeat(ctx, game, t);
  }
  updateEffects(ctx, game.paused ? 0 : dt);
  if (game.help) drawHelp(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Hooks for the scripted playtest: read state, drive the same actions as keys.
window.__DUSTLINE__ = {
  game,
  startSortie,
  drop: () => game.sortie && dropKit(game.sortie),
  buy: buyUpgrade,
  select: (id) => { game.selectedMission = id; },
};
