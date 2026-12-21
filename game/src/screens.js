// Chart room (mission map, hangar, logbook, weather), victory, defeat and help.
import { W, H, PALETTE as P, KEYS_HELP, fmt } from './config.js';
import { grad, rr, mono, text, shadowText, poly, glowDot } from './draw.js';
import { MISSIONS, missionById } from './missions.js';
import { UPGRADES } from './upgrades.js';
import { gradeFor } from './state.js';

function panelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(30,17,11,0.92)';
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,110,0.75)'; ctx.lineWidth = 2; ctx.stroke();
  if (title) mono(ctx, title, x + 16, y + 20, 14, P.amber, 'left', 800);
}
function button(ctx, game, x, y, w, h, id, label, primary = false, disabled = false) {
  game.buttons.push({ x, y, w, h, id, disabled });
  const hover = game.hover && game.hover.x >= x && game.hover.x <= x + w && game.hover.y >= y && game.hover.y <= y + h;
  ctx.fillStyle = disabled ? '#4a3626' : primary ? grad(ctx, x, y, x + w, y, [[0, '#c23b2e'], [1, '#ff7a3c']])
    : hover ? '#6e4526' : '#4a2c1c';
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = disabled ? 'rgba(255,220,180,0.3)' : '#ffe8c2';
  ctx.lineWidth = hover && !disabled ? 3 : 1.8; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, primary ? 22 : 16, disabled ? '#b99a78' : '#fff6dc', 'center', 900);
}

function drawMap(ctx, game, t) {
  const x = 30, y = 86, w = 556, h = 238;
  panelBox(ctx, x, y, w, h, 'CANYON CHART — COYOTE LEDGE RESCUE');
  ctx.save();
  rr(ctx, x + 8, y + 34, w - 16, h - 42, 10); ctx.clip();
  ctx.fillStyle = grad(ctx, x, y, x, y + h, [[0, '#8c4a34'], [1, '#6e3426']]);
  ctx.fillRect(x, y, w, h);
  // Contour bands of the canyon walls.
  for (let i = 0; i < 12; i++) {
    ctx.strokeStyle = P.strata[i % P.strata.length];
    ctx.globalAlpha = 0.5; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 20, y + 30 + i * 18);
    ctx.bezierCurveTo(x + 180, y + 6 + i * 19, x + 360, y + 52 + i * 17, x + w + 20, y + 22 + i * 18);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // River route the sorties follow.
  const route = [];
  for (let i = 0; i <= 40; i++) {
    const tt = i / 40;
    route.push([x + 44 + tt * (w - 96), y + h - 44 - tt * (h - 96) + Math.sin(tt * 9.2) * 30]);
  }
  ctx.strokeStyle = P.riverDeep; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); route.forEach(([rx, ry], i) => i ? ctx.lineTo(rx, ry) : ctx.moveTo(rx, ry)); ctx.stroke();
  ctx.strokeStyle = P.river; ctx.lineWidth = 7;
  ctx.beginPath(); route.forEach(([rx, ry], i) => i ? ctx.lineTo(rx, ry) : ctx.moveTo(rx, ry)); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,243,207,0.85)'; ctx.lineWidth = 2.4; ctx.setLineDash([8, 7]);
  ctx.beginPath(); route.forEach(([rx, ry], i) => i ? ctx.lineTo(rx, ry) : ctx.moveTo(rx, ry)); ctx.stroke();
  ctx.setLineDash([]);
  // Town, strip and flare markers.
  text(ctx, 'ADOBE TOWN ▭', x + w - 150, y + 44, 12.5, '#ffe8c2', 'left', 800);
  text(ctx, 'DIRT STRIP', x + w - 150, y + 62, 12.5, '#ffe8c2', 'left', 800);
  glowDot(ctx, x + w - 172, y + 82, 22, 'rgba(255,120,40,0.9)');
  text(ctx, 'FLARE', x + w - 160, y + 84, 12.5, '#ffb37a', 'left', 900);
  text(ctx, 'TRESTLE', x + 54, y + h - 76, 13, '#ffe8c2', 'left', 800);
  // Mission nodes.
  MISSIONS.forEach((m, i) => {
    const [nx, ny] = route[Math.round((i + 0.7) / 8.4 * 40)];
    const selected = game.selectedMission === m.id;
    const best = game.progress.bestGrades[m.id];
    game.buttons.push({ x: nx - 19, y: ny - 19, w: 38, h: 38, id: `mission-${m.id}` });
    if (selected) glowDot(ctx, nx, ny, 34 + Math.sin(t * 5) * 4, 'rgba(255,210,63,0.85)');
    ctx.fillStyle = selected ? '#ffd23f' : '#2a160d';
    ctx.beginPath(); ctx.arc(nx, ny, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffe8c2'; ctx.lineWidth = 2.4; ctx.stroke();
    mono(ctx, String(m.id), nx, ny + 1, 17, selected ? '#2a160d' : '#fff3cf', 'center', 900);
    if (best) mono(ctx, best, nx + 15, ny - 15, 13, P.good, 'center', 900);
  });
  ctx.restore();
}

export function drawChart(ctx, game, t) {
  game.buttons = [];
  ctx.fillStyle = grad(ctx, 0, 0, 0, H, [[0, '#3b2a63'], [0.45, '#8c3a52'], [0.78, '#d96a35'], [1, '#5e2a20']]);
  ctx.fillRect(0, 0, W, H);
  // Distant mesa skyline behind the chart room.
  poly(ctx, [[0, 86], [0, 52], [180, 34], [420, 44], [640, 26], [900, 40], [1120, 30], [1280, 48], [1280, 86]], 'rgba(60,26,40,0.75)');
  shadowText(ctx, 'DUSTLINE', 34, 44, 46, '#fff3cf', 'left', 900);
  mono(ctx, 'CANYON RESCUE RUN — CHART ROOM', 36, 72, 13, '#ffd98a', 'left', 800);
  ctx.fillStyle = 'rgba(24,12,7,0.85)';
  rr(ctx, W - 252, 22, 218, 46, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,120,0.85)'; ctx.lineWidth = 2; ctx.stroke();
  mono(ctx, `◉ ${fmt(game.progress.coins)} RESCUE COINS`, W - 143, 46, 17, '#ffd23f', 'center', 900);
  drawMap(ctx, game, t);
  // Logbook under the map.
  panelBox(ctx, 30, 336, 556, 116, 'LOGBOOK — LAST ENTRIES');
  game.progress.logbook.slice(-3).forEach((line, i) => {
    text(ctx, `• ${line}`, 48, 372 + i * 26, 15.5, '#ffe8c2', 'left', 600);
  });
  const grades = Object.entries(game.progress.bestGrades);
  mono(ctx, grades.length ? `BEST GRADES  ${grades.map(([k, v]) => `M${k}:${v}`).join('  ')}` : 'BEST GRADES  — fly a sortie to open the record —',
    48, 438, 13, P.cyan, 'left', 800);
  // Selected mission card with weather readout.
  const m = missionById(game.selectedMission);
  panelBox(ctx, 606, 86, 644, 158, `MISSION ${m.id} OF 8`);
  text(ctx, m.name, 626, 128, 30, '#fff3cf', 'left', 900);
  text(ctx, m.goal, 626, 156, 17, '#ffd98a', 'left', 700);
  text(ctx, m.twist, 626, 180, 15.5, '#e8c9a8', 'left', 600);
  const chips = [`GATES ${m.gates}`, `WIND ${m.wind} kt`, `FUEL ${m.fuel}`, `PAR ${m.par}s`, `REWARD ◉${m.reward}`];
  chips.forEach((chip, i) => {
    const cx = 626 + i * 122;
    ctx.fillStyle = 'rgba(255,190,110,0.16)';
    rr(ctx, cx, 196, 112, 30, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,130,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    mono(ctx, chip, cx + 56, 212, 13.5, '#ffe8c2', 'center', 800);
  });
  mono(ctx, `WEATHER  ${m.dust > 0.5 ? 'DUST STORM' : m.wind > 10 ? 'GUSTY CROSSWIND' : 'GOLDEN HOUR'} · VIS ${m.dust > 0.5 ? '1.2' : '18'} km · QNH 1013 · SUNSET 18:42`,
    626, 234, 13, P.cyan, 'left', 800);
  button(ctx, game, 1018, 118, 212, 52, 'start', '▶ START SORTIE', true);
  mono(ctx, 'keys 1–8 select · Enter flies', 1124, 186, 12.5, '#c9a86a', 'center', 700);
  // Hangar: six upgrade lines, three tiers each.
  panelBox(ctx, 606, 256, 644, 196, 'HANGAR — UPGRADES (CLICK TO BUY NEXT TIER)');
  UPGRADES.forEach((line, i) => {
    const cx = 622 + (i % 3) * 210, cy = 292 + Math.floor(i / 3) * 76;
    const tier = game.progress.upgrades[line.key];
    const maxed = tier >= 3;
    const cost = maxed ? null : line.costs[tier];
    ctx.fillStyle = 'rgba(255,190,110,0.10)';
    rr(ctx, cx, cy, 196, 66, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,130,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
    mono(ctx, line.icon, cx + 12, cy + 17, 13, P.cyan, 'left', 900);
    text(ctx, line.name, cx + 52, cy + 17, 16, '#fff3cf', 'left', 900);
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < tier ? '#ffd23f' : 'rgba(255,230,190,0.25)';
      rr(ctx, cx + 140 + p * 17, cy + 10, 13, 11, 3); ctx.fill();
    }
    text(ctx, line.desc, cx + 12, cy + 35, 11.5, '#e8c9a8', 'left', 600);
    button(ctx, game, cx + 104, cy + 43, 82, 19, `upgrade-${line.key}`,
      maxed ? 'MAXED' : `BUY ◉${cost}`, false, maxed || game.progress.coins < cost);
  });
  if (game.notice) {
    ctx.fillStyle = 'rgba(24,12,7,0.9)';
    rr(ctx, W / 2 - 300, H - 34, 600, 28, 9); ctx.fill();
    text(ctx, game.notice, W / 2, H - 19, 15, '#ffd98a', 'center', 800);
  }
}

function resultRows(ctx, game, x, y, w, spacing = 42) {
  const s = game.sortie;
  const g = gradeFor(s);
  const rows = [
    ['Gates threaded', `${s.gatesHit}/${s.course.gates.length}`, g.gateFrac],
    ['Rescue kit drop', s.dropDistErr == null ? 'never dropped' : `${s.dropDistErr} m from ring`, g.dropFrac],
    ['Strip landing', s.landed ? `${s.landed.speed} kt · sink ${s.landed.sink} · off-centre ${s.landed.centre}` : 'no landing', g.landFrac],
    ['Hull remaining', `${fmt(Math.max(0, s.hull))} %`, g.hullFrac],
    ['Sortie time', `${fmt(s.time)} s (par ${s.mission.par} s)`, g.timeFrac],
  ];
  rows.forEach(([label, value, frac], i) => {
    const ry = y + i * spacing;
    text(ctx, label, x, ry, 18, '#ffe8c2', 'left', 800);
    mono(ctx, value, x + w, ry, 16, '#fff3cf', 'right', 700);
    ctx.fillStyle = 'rgba(255,230,190,0.18)';
    rr(ctx, x, ry + 12, w, 9, 4); ctx.fill();
    ctx.fillStyle = frac > 0.66 ? P.good : frac > 0.36 ? P.warn : P.bad;
    if (frac > 0.01) { rr(ctx, x, ry + 12, w * Math.min(1, frac), 9, 4); ctx.fill(); }
  });
  return g;
}

export function drawVictory(ctx, game, t) {
  game.buttons = [];
  ctx.fillStyle = 'rgba(20,9,5,0.45)';
  ctx.fillRect(0, 0, W, H);
  panelBox(ctx, 250, 36, 780, 408, '');
  const s = game.sortie;
  const g = gradeFor(s);
  text(ctx, 'RESCUE COMPLETE', 640, 78, 40, '#fff3cf', 'center', 900);
  text(ctx, `${s.mission.name} — kit delivered, strip landing logged`, 640, 110, 17, P.amber, 'center', 700);
  glowDot(ctx, 392, 196, 86, 'rgba(255,210,63,0.5)');
  ctx.fillStyle = 'rgba(255,210,63,0.16)';
  ctx.beginPath(); ctx.arc(392, 196, 62, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.stroke();
  shadowText(ctx, g.letter, 392, 200, 84, '#ffd23f', 'center', 900);
  mono(ctx, `${fmt(g.total)} / 1000`, 392, 278, 19, '#fff3cf', 'center', 900);
  mono(ctx, `+ ◉${fmt(game.result ? game.result.coins : 0)} COINS`, 392, 306, 17, P.good, 'center', 900);
  resultRows(ctx, game, 500, 150, 470);
  button(ctx, game, 392, 372, 220, 50, 'again', 'FLY IT AGAIN', true);
  button(ctx, game, 640, 372, 220, 50, 'chart', 'CHART ROOM');
}

export function drawDefeat(ctx, game, t) {
  game.buttons = [];
  ctx.fillStyle = 'rgba(24,6,4,0.52)';
  ctx.fillRect(0, 0, W, H);
  panelBox(ctx, 270, 52, 740, 376, '');
  const s = game.sortie;
  shadowText(ctx, 'SORTIE LOST', 640, 102, 48, P.bad, 'center', 900);
  text(ctx, s.cause || 'The canyon kept the aeroplane', 640, 142, 22, '#ffe8c2', 'center', 800);
  text(ctx, `${s.mission.name} · gates ${s.gatesHit}/${s.course.gates.length} · kit ${s.dropScore == null ? 'not scored' : `+${s.dropScore}`} · ${fmt(s.time)} s flown`,
    640, 176, 17, P.amber, 'center', 700);
  resultRows(ctx, game, 360, 208, 560, 34);
  button(ctx, game, 412, 372, 220, 48, 'again', 'TRY AGAIN', true);
  button(ctx, game, 660, 372, 220, 48, 'chart', 'CHART ROOM');
}

export function drawHelp(ctx, game) {
  ctx.fillStyle = 'rgba(14,7,4,0.72)';
  ctx.fillRect(0, 0, W, H);
  panelBox(ctx, 340, 42, 600, 396, 'PILOT HANDBOOK — DUSTLINE');
  text(ctx, 'Thread the gates, drop the kit in the ring, land on the strip.', 640, 92, 17, '#ffe8c2', 'center', 800);
  KEYS_HELP.forEach(([key, action], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 386 + col * 300, y = 132 + row * 40;
    ctx.fillStyle = 'rgba(255,190,110,0.16)';
    rr(ctx, x, y - 15, 118, 30, 7); ctx.fill();
    mono(ctx, key, x + 59, y + 1, 13.5, '#ffd98a', 'center', 800);
    text(ctx, action, x + 130, y + 1, 15, '#ffe8c2', 'left', 600);
  });
  text(ctx, 'Stall below the red arc · gear + flaps before the strip · wind pushes the kit',
    640, 404, 15, P.amber, 'center', 700);
}
