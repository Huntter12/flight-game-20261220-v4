// Heads-up display: huge speed/altitude/heading, objective banner, assist arrow.
import { W, PALETTE as P, clamp, fmt } from './config.js';
import { grad, rr, mono, text, shadowText } from './draw.js';
import { nextObjective } from './physics.js';

function hudBox(ctx, x, y, w, label, value, unit, alert) {
  ctx.fillStyle = 'rgba(24,12,7,0.82)';
  rr(ctx, x, y, w, 64, 10); ctx.fill();
  ctx.strokeStyle = alert ? P.bad : 'rgba(255,190,110,0.85)';
  ctx.lineWidth = alert ? 3 : 2; ctx.stroke();
  mono(ctx, label, x + 12, y + 16, 13, P.amber, 'left', 800);
  mono(ctx, value, x + w - (unit ? 42 : 12), y + 40, 34, alert ? P.bad : '#fff6dc', 'right', 800);
  mono(ctx, unit, x + w - 10, y + 44, 14, P.amber, 'right', 800);
}

export function objectiveBearing(s) {
  const obj = nextObjective(s);
  const dx = obj.x - s.x;
  const dd = Math.max(1, obj.dist - s.dist);
  return (352 + Math.atan2(dx * 6, dd) * 180 / Math.PI + 360) % 360;
}

export function drawHud(ctx, game, t, cover = false) {
  const s = game.sortie;
  hudBox(ctx, W - 434, 40, 126, 'SPD', fmt(s.speed), 'KT', s.stalled);
  hudBox(ctx, W - 298, 40, 158, 'ALT', fmt(s.alt), 'FT', s.alt < 320);
  hudBox(ctx, W - 130, 40, 118, 'HDG', `${fmt(s.heading, 3)}°`, '', false);
  const obj = nextObjective(s);
  const distLeft = Math.max(0, Math.round(obj.dist - s.dist));
  if (cover) {
    shadowText(ctx, 'DUSTLINE', 104, 76, 62, '#fff3cf', 'left', 900);
    mono(ctx, 'C A N Y O N   R E S C U E   R U N', 108, 112, 15, '#ffd98a', 'left', 800);
    ctx.fillStyle = grad(ctx, 104, 128, 470, 128, [[0, '#c23b2e'], [1, '#ff7a3c']]);
    rr(ctx, 104, 128, 372, 44, 10); ctx.fill();
    ctx.strokeStyle = '#ffe8c2'; ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, 'DROP THE RESCUE KIT', 290, 151, 27, '#fff6dc', 'center', 900);
  } else {
    ctx.fillStyle = 'rgba(24,12,7,0.82)';
    rr(ctx, 104, 40, 352, 64, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,190,110,0.85)'; ctx.lineWidth = 2; ctx.stroke();
    const gates = s.course.gates;
    const label = obj.kind === 'gate' ? `GATE ${s.gatesHit + s.gatesMissed + 1}/${gates.length}`
      : obj.kind === 'drop' ? (s.kitAboard ? 'DROP THE RESCUE KIT' : 'KIT AWAY')
      : 'LAND ON THE DIRT STRIP';
    text(ctx, label, 122, 63, 21, '#fff3cf', 'left', 900);
    mono(ctx, `${distLeft} m ahead · score ${fmt(s.score)} · ${fmt(s.time)} s`, 122, 88, 14, P.amber, 'left', 700);
    if (s.messageT > 0) {
      ctx.fillStyle = 'rgba(24,12,7,0.78)';
      const w = Math.min(760, 34 + s.message.length * 10.5);
      rr(ctx, W / 2 - w / 2, 116, w, 38, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(255,210,140,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
      text(ctx, s.message, W / 2, 136, 19, '#ffe8c2', 'center', 800);
    }
  }
  // Gate-assist arrow: points toward the objective's lateral/vertical offset.
  if (s.assist && !cover) {
    const dx = clamp((obj.x - s.x) / 60, -1, 1);
    const dy = obj.kind === 'gate' ? clamp((s.alt - obj.alt) / 700, -1, 1) : clamp((s.alt - 900) / 900, -1, 1);
    const ax = W / 2 + dx * 150, ay = 196 + dy * 54;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(Math.atan2(dy, dx === 0 ? 0.001 : dx));
    ctx.fillStyle = Math.hypot(dx, dy) < 0.22 ? P.good : P.cyan;
    ctx.beginPath();
    ctx.moveTo(20, 0); ctx.lineTo(-12, -11); ctx.lineTo(-5, 0); ctx.lineTo(-12, 11);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,8,4,0.8)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(126,240,226,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(W / 2, 196, 13, 0, Math.PI * 2); ctx.stroke();
  }
  if (s.stalled && Math.sin(t * 9) > -0.2) {
    shadowText(ctx, 'STALL — NOSE DOWN, ADD POWER', W / 2, 300, 30, P.bad, 'center', 900);
  }
  if (game.paused) {
    ctx.fillStyle = 'rgba(16,7,4,0.55)'; ctx.fillRect(0, 0, W, 480);
    shadowText(ctx, 'PAUSED', W / 2, 200, 58, '#fff3cf', 'center', 900);
    text(ctx, 'P resume · H help · R restart sortie', W / 2, 248, 21, P.amber, 'center', 800);
  }
}
