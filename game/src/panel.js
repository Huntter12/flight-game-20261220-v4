// Lit instrument panel across the lower third: five numeral gauges, bars, lamps.
import { W, H, PANEL_Y, PALETTE as P, clamp, fmt } from './config.js';
import { grad, rr, mono, text, glowDot } from './draw.js';

function gaugeShell(ctx, x, y, r, label) {
  glowDot(ctx, x, y, r + 16, 'rgba(255,170,80,0.16)');
  const bezel = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.2, x, y, r + 7);
  bezel.addColorStop(0, '#6e4a2c'); bezel.addColorStop(0.75, '#3a2415'); bezel.addColorStop(1, '#1c100a');
  ctx.fillStyle = bezel;
  ctx.beginPath(); ctx.arc(x, y, r + 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = grad(ctx, x, y - r, x, y + r, [[0, '#2e1d12'], [1, '#170d08']]);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,130,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  mono(ctx, label, x, y + r - 8, 10, P.amber, 'center', 800);
}

function readout(ctx, x, y, str) {
  ctx.fillStyle = 'rgba(10,5,3,0.92)';
  rr(ctx, x - 31, y + 22, 62, 21, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,110,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
  mono(ctx, str, x, y + 33, 15.5, '#fff3cf', 'center', 800);
}
function needle(ctx, x, y, r, angle, color = '#ffd98a') {
  ctx.strokeStyle = color; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(angle) * r * 0.18, y - Math.sin(angle) * r * 0.18);
  ctx.lineTo(x + Math.cos(angle) * r * 0.82, y + Math.sin(angle) * r * 0.82);
  ctx.stroke();
  ctx.fillStyle = '#0f0906';
  ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = P.amber; ctx.lineWidth = 1.6; ctx.stroke();
}

function dialTicks(ctx, x, y, r, labels, a0, a1, dangerFrom = null) {
  labels.forEach((lab, i) => {
    const a = a0 + (a1 - a0) * (i / (labels.length - 1));
    const danger = dangerFrom !== null && i >= dangerFrom;
    ctx.strokeStyle = danger ? P.bad : P.cream;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
    ctx.lineTo(x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94);
    ctx.stroke();
    mono(ctx, lab, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, 13, danger ? P.bad : P.cream, 'center', 800);
  });
}

function attitude(ctx, s, x, y, r) {
  gaugeShell(ctx, x, y, r, 'ATTITUDE');
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r - 3, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-s.roll * 0.55);
  const pitchPx = s.pitch * 26;
  ctx.fillStyle = grad(ctx, 0, -r, 0, pitchPx, [[0, '#5a7fa8'], [1, '#c96a4a']]);
  ctx.fillRect(-r, -r, r * 2, r + pitchPx);
  ctx.fillStyle = grad(ctx, 0, pitchPx, 0, r, [[0, '#a85a34'], [1, '#5e3220']]);
  ctx.fillRect(-r, pitchPx, r * 2, r - pitchPx);
  ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-r, pitchPx); ctx.lineTo(r, pitchPx); ctx.stroke();
  ctx.lineWidth = 1.6;
  for (const off of [-24, -12, 12, 24]) {
    ctx.beginPath(); ctx.moveTo(-16, pitchPx + off); ctx.lineTo(16, pitchPx + off); ctx.stroke();
  }
  ctx.restore();
  // Fixed aircraft symbol.
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 30, y); ctx.lineTo(x - 10, y); ctx.lineTo(x - 10, y + 7);
  ctx.moveTo(x + 30, y); ctx.lineTo(x + 10, y); ctx.lineTo(x + 10, y + 7);
  ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill();
}

function airspeed(ctx, s, x, y, r) {
  gaugeShell(ctx, x, y, r, 'KNOTS');
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  dialTicks(ctx, x, y, r, ['0', '40', '80', '120', '160', '200'], a0, a1, 5);
  // Green arc and stall band.
  ctx.strokeStyle = P.good; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x, y, r * 0.9, a0 + (a1 - a0) * 0.3, a0 + (a1 - a0) * 0.72); ctx.stroke();
  ctx.strokeStyle = P.bad;
  ctx.beginPath(); ctx.arc(x, y, r * 0.9, a0, a0 + (a1 - a0) * (s.stats.stallSpeed / 200)); ctx.stroke();
  needle(ctx, x, y, r, a0 + (a1 - a0) * clamp(s.speed / 200, 0, 1));
  readout(ctx, x, y, fmt(s.speed));
}

function altimeter(ctx, s, x, y, r) {
  gaugeShell(ctx, x, y, r, 'ALT FT');
  dialTicks(ctx, x, y, r, ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], -Math.PI / 2, Math.PI * 1.5);
  needle(ctx, x, y, r, -Math.PI / 2 + (s.alt % 1000) / 1000 * Math.PI * 2);
  const a = -Math.PI / 2 + (s.alt / 10000) * Math.PI * 2;
  ctx.strokeStyle = P.amber; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); ctx.stroke();
  readout(ctx, x, y, fmt(s.alt));
}

function hsi(ctx, s, x, y, r, bearing) {
  gaugeShell(ctx, x, y, r, 'HEADING');
  const points = ['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'];
  points.forEach((lab, i) => {
    const a = -Math.PI / 2 + (i * 30 - s.heading) * Math.PI / 180;
    const cardinal = lab.length === 1;
    mono(ctx, lab, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, cardinal ? 17 : 12,
      lab === 'N' ? P.bad : P.cream, 'center', 800);
    ctx.strokeStyle = P.cream; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86);
    ctx.lineTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95);
    ctx.stroke();
  });
  // Course arrow toward the objective and the fixed aircraft.
  const ca = -Math.PI / 2 + (bearing - s.heading) * Math.PI / 180;
  ctx.strokeStyle = P.cyan; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(ca) * r * 0.42, y - Math.sin(ca) * r * 0.42);
  ctx.lineTo(x + Math.cos(ca) * r * 0.58, y + Math.sin(ca) * r * 0.58);
  ctx.stroke();
  polyArrow(ctx, x + Math.cos(ca) * r * 0.66, y + Math.sin(ca) * r * 0.66, ca, P.cyan);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.moveTo(x, y - 13); ctx.lineTo(x + 10, y + 11); ctx.lineTo(x, y + 5); ctx.lineTo(x - 10, y + 11);
  ctx.closePath(); ctx.fill();
  readout(ctx, x, y, `${fmt(s.heading, 3)}°`);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.moveTo(x - 6, y - r + 2); ctx.lineTo(x + 6, y - r + 2); ctx.lineTo(x, y - r + 12); ctx.closePath(); ctx.fill();
}
function polyArrow(ctx, x, y, a, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8);
  ctx.lineTo(x + Math.cos(a + 2.5) * 8, y + Math.sin(a + 2.5) * 8);
  ctx.lineTo(x + Math.cos(a - 2.5) * 8, y + Math.sin(a - 2.5) * 8);
  ctx.closePath(); ctx.fill();
}

function vsi(ctx, s, x, y, r) {
  gaugeShell(ctx, x, y, r, 'CLIMB');
  const a0 = Math.PI * 0.8, a1 = Math.PI * 2.2;
  dialTicks(ctx, x, y, r, ['-2', '-1', '0', '1', '2'], a0, a1);
  const frac = clamp((s.vspeed / 2000 + 1) / 2, 0, 1);
  needle(ctx, x, y, r, a0 + (a1 - a0) * frac, s.vspeed < -700 ? P.bad : '#ffd98a');
  readout(ctx, x, y, `${s.vspeed >= 0 ? '+' : ''}${fmt(s.vspeed)}`);
}

function bar(ctx, x, y, w, label, frac, color, value) {
  mono(ctx, label, x, y, 13, P.cream, 'left', 800);
  mono(ctx, value, x + w, y, 13, '#fff3cf', 'right', 800);
  ctx.fillStyle = '#120905';
  rr(ctx, x, y + 9, w, 13, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,130,0.4)'; ctx.lineWidth = 1.2; ctx.stroke();
  const fw = clamp(frac, 0, 1) * (w - 4);
  if (fw > 2) {
    ctx.fillStyle = grad(ctx, x, y + 9, x + w, y + 9, [[0, color], [1, '#ffe8c2']]);
    rr(ctx, x + 2, y + 11, fw, 9, 4); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  for (let i = 1; i < 5; i++) ctx.fillRect(x + (w / 5) * i, y + 10, 2, 11);
}

function lamp(ctx, x, y, label, on, color) {
  ctx.fillStyle = on ? color : '#2c1a10';
  rr(ctx, x, y, 64, 24, 5); ctx.fill();
  ctx.strokeStyle = on ? '#fff3cf' : 'rgba(255,200,130,0.35)';
  ctx.lineWidth = on ? 2 : 1.2; ctx.stroke();
  if (on) glowDot(ctx, x + 32, y + 12, 30, color + '55');
  mono(ctx, label, x + 32, y + 13, 13, on ? '#241207' : '#9a7a58', 'center', 800);
}

export function drawPanel(ctx, game, bearing) {
  const s = game.sortie;
  ctx.fillStyle = grad(ctx, 0, PANEL_Y, 0, H, [[0, '#3d2416'], [0.12, P.panel], [1, '#120905']]);
  ctx.fillRect(0, PANEL_Y, W, H - PANEL_Y);
  ctx.fillStyle = 'rgba(255,190,120,0.5)';
  ctx.fillRect(0, PANEL_Y, W, 3);
  ctx.fillStyle = '#8a6a44';
  for (let x = 24; x < W; x += 64) {
    ctx.beginPath(); ctx.arc(x, PANEL_Y + 12, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, H - 10, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  // Placard and warning lamps on the left.
  text(ctx, 'DUSTLINE', 86, PANEL_Y + 30, 21, P.amber, 'center', 800);
  mono(ctx, 'CANYON RESCUE', 86, PANEL_Y + 50, 10, '#c9a86a', 'center', 700);
  lamp(ctx, 22, PANEL_Y + 66, 'STALL', s.stalled, P.bad);
  lamp(ctx, 94, PANEL_Y + 66, 'FUEL', s.fuel < 18, P.warn);
  lamp(ctx, 22, PANEL_Y + 98, 'GEAR', s.gear, P.good);
  lamp(ctx, 94, PANEL_Y + 98, 'KIT', s.kitAboard, P.cyan);
  const y = PANEL_Y + 76, r = 57;
  attitude(ctx, s, 252, y, r);
  airspeed(ctx, s, 392, y, r);
  altimeter(ctx, s, 532, y, r);
  hsi(ctx, s, 672, y, r, bearing);
  vsi(ctx, s, 812, y, r);
  // Bars and throttle quadrant on the right.
  const bx = 918, bw = 322;
  bar(ctx, bx, PANEL_Y + 26, bw, 'FUEL', s.fuel / s.stats.fuelCapacity,
    s.fuel < 18 ? P.bad : '#ffb347', `${fmt(s.fuel)} gal`);
  bar(ctx, bx, PANEL_Y + 62, bw, 'HULL', s.hull / s.stats.maxHull,
    s.hull / s.stats.maxHull < 0.35 ? P.bad : P.good, `${fmt(Math.max(0, s.hull))} %`);
  bar(ctx, bx, PANEL_Y + 98, bw, 'THROTTLE', s.throttle, '#ff7a3c', `${fmt(s.throttle * 100)} %`);
  lamp(ctx, bx, PANEL_Y + 128 - 14, 'FLAPS', s.flaps, P.warn);
  lamp(ctx, bx + 74, PANEL_Y + 114, 'WIND', Math.abs(s.windNow) > 9, P.warn);
  lamp(ctx, bx + 148, PANEL_Y + 114, 'ASSIST', s.assist, P.cyan);
  mono(ctx, `WIND ${fmt(Math.abs(s.windNow))} kt ${s.windNow >= 0 ? '→' : '←'}`, bx + bw, PANEL_Y + 127, 14, P.cream, 'right', 800);
}
