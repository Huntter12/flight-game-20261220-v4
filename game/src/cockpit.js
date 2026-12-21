// Cockpit frame, nose, prop blur and wingtips; plus the chase-camera aircraft.
import { W, PANEL_Y, PALETTE as P, clamp } from './config.js';
import { grad, poly, glowDot } from './draw.js';

export function drawCockpit(ctx, game, t) {
  const s = game.sortie;
  const bob = Math.sin(t * 9) * (0.6 + s.throttle) + (s.shake ? Math.sin(t * 70) * 3 * s.shake : 0);
  ctx.save();
  ctx.translate(0, bob);
  // Wingtips sweeping in from both edges, ailerons answering the roll.
  const wing = (side) => {
    const tipX = side < 0 ? 18 : W - 18;
    const rootX = side < 0 ? 452 : W - 452;
    const g = grad(ctx, tipX, 286, rootX, PANEL_Y + 8, [[0, '#8c3a2a'], [0.5, '#c9552f'], [1, '#7a2f22']]);
    poly(ctx, [[tipX, 258], [rootX, PANEL_Y - 14], [rootX, PANEL_Y + 10], [tipX + side * -6, 306]], g);
    ctx.strokeStyle = 'rgba(255,220,170,0.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(tipX, 258); ctx.lineTo(rootX, PANEL_Y - 14); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,20,12,0.7)'; ctx.lineWidth = 2;
    for (let i = 1; i < 5; i++) {
      const fx = tipX + (rootX - tipX) * (i / 5);
      const fy = 258 + (PANEL_Y - 14 - 258) * (i / 5);
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + side * 8, fy + 22); ctx.stroke();
    }
    // Aileron deflection.
    const ail = s.roll * side * 9;
    poly(ctx, [[tipX + side * 26, 284 + ail * 0.3], [tipX + side * 190, 306 + ail], [tipX + side * 190, 318 + ail], [tipX + side * 26, 300]], 'rgba(90,34,24,0.85)');
    // Struts down to the fuselage.
    ctx.strokeStyle = '#3a2015'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tipX + side * 210, 300); ctx.lineTo(W / 2 + side * 66, PANEL_Y + 4); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(tipX + side * 300, 312); ctx.lineTo(W / 2 + side * 60, PANEL_Y + 4); ctx.stroke();
    glowDot(ctx, tipX + side * 8, 270, 19, side < 0 ? 'rgba(255,70,60,0.95)' : 'rgba(90,255,140,0.95)');
  };
  wing(-1); wing(1);
  // Gear legs when the wheels are down.
  if (s.gear) {
    for (const side of [-1, 1]) {
      ctx.strokeStyle = '#2c1a10'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(W / 2 + side * 74, PANEL_Y - 18); ctx.lineTo(W / 2 + side * 104, PANEL_Y + 16); ctx.stroke();
      ctx.fillStyle = '#1c1210';
      ctx.beginPath(); ctx.ellipse(W / 2 + side * 108, PANEL_Y + 20, 17, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9a86a';
      ctx.beginPath(); ctx.arc(W / 2 + side * 108, PANEL_Y + 20, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Propeller blur disc and blades ahead of the cowling.
  const px = W / 2, py = 272;
  const disc = ctx.createRadialGradient(px, py, 8, px, py, 96);
  disc.addColorStop(0, 'rgba(255,240,210,0.05)');
  disc.addColorStop(0.78, 'rgba(70,40,26,0.16)');
  disc.addColorStop(0.97, 'rgba(255,230,190,0.34)');
  disc.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.ellipse(px, py, 50, 108, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,190,0.32)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(px, py, 49, 107, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(70,40,26,0.16)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(px, py, 42, 98, 0, 0, Math.PI * 2); ctx.stroke();
  // Engine cowling: riveted, striped, exhausts flickering.
  const cowl = grad(ctx, px - 92, 262, px + 92, PANEL_Y + 10, [[0, '#7a2f22'], [0.42, '#d96a35'], [0.58, '#e8813f'], [1, '#6e2a20']]);
  poly(ctx, [[px - 38, 246], [px + 38, 246], [px + 104, PANEL_Y + 12], [px - 104, PANEL_Y + 12]], cowl);
  ctx.fillStyle = cowl;
  ctx.beginPath(); ctx.ellipse(px, 248, 40, 13, 0, Math.PI, 0); ctx.fill();
  poly(ctx, [[px - 38, 246], [px + 38, 246], [px + 52, 282], [px - 52, 282]], 'rgba(255,225,180,0.28)');
  ctx.fillStyle = '#f4e3c2';
  poly(ctx, [[px - 66, 296], [px + 66, 296], [px + 76, 312], [px - 76, 312]], '#f4e3c2');
  ctx.fillStyle = '#2a160d';
  ctx.beginPath(); ctx.ellipse(px - 40, 288, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(px + 40, 288, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(60,26,16,0.8)';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.arc(px - 66 + i * 4, 318 + i * 2, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 66 - i * 4, 318 + i * 2, 2, 0, Math.PI * 2); ctx.fill();
  }
  for (const side of [-1, 1]) {
    const flame = 8 + Math.sin(t * 47 + side * 3) * 5 * s.throttle;
    glowDot(ctx, px + side * 80, PANEL_Y - 8, 16 + flame, 'rgba(255,150,60,0.55)');
    ctx.strokeStyle = '#3a2015'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(px + side * 62, PANEL_Y - 22); ctx.lineTo(px + side * 82, PANEL_Y - 6); ctx.stroke();
  }
  // Spinner.
  const spin = ctx.createRadialGradient(px - 5, py - 6, 2, px, py, 22);
  spin.addColorStop(0, '#ffe8c2'); spin.addColorStop(0.6, '#c9552f'); spin.addColorStop(1, '#6e2a20');
  ctx.fillStyle = spin;
  ctx.beginPath(); ctx.ellipse(px, py, 21, 25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawFrame(ctx);
}

function drawFrame(ctx) {
  // Dark cockpit pillars and top arch with rivets and a rear-view mirror.
  const frame = grad(ctx, 0, 0, 90, 0, [[0, '#170d09'], [1, '#3a2115']]);
  poly(ctx, [[0, 0], [96, 0], [58, PANEL_Y + 4], [0, PANEL_Y + 4]], frame);
  const frameR = grad(ctx, W, 0, W - 90, 0, [[0, '#170d09'], [1, '#3a2115']]);
  poly(ctx, [[W, 0], [W - 96, 0], [W - 58, PANEL_Y + 4], [W, PANEL_Y + 4]], frameR);
  ctx.fillStyle = grad(ctx, 0, 0, 0, 34, [[0, '#170d09'], [1, 'rgba(58,33,21,0.92)']]);
  ctx.fillRect(0, 0, W, 26);
  ctx.fillStyle = 'rgba(255,190,120,0.20)';
  ctx.fillRect(0, 26, W, 3);
  ctx.fillStyle = '#8a6a44';
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.arc(70 - i * 2.4, 44 + i * 34, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(W - 70 + i * 2.4, 44 + i * 34, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  // Mirror showing a slice of sunset behind.
  ctx.fillStyle = '#170d09';
  ctx.fillRect(W / 2 - 52, 30, 104, 30);
  ctx.fillStyle = grad(ctx, 0, 32, 0, 58, [[0, '#a03d63'], [1, '#f59a4e']]);
  ctx.fillRect(W / 2 - 47, 34, 94, 22);
  poly(ctx, [[W / 2 - 47, 56], [W / 2 - 18, 42], [W / 2 + 8, 56]], '#6e2f26');
  poly(ctx, [[W / 2 + 2, 56], [W / 2 + 28, 44], [W / 2 + 47, 56]], '#7a3b2a');
  // Compass card hanging below the mirror.
  ctx.fillStyle = '#241612';
  ctx.beginPath(); ctx.arc(W / 2, 74, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = P.amber; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = P.bad;
  ctx.beginPath(); ctx.moveTo(W / 2, 62); ctx.lineTo(W / 2 + 4, 74); ctx.lineTo(W / 2 - 4, 74); ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.cream;
  ctx.beginPath(); ctx.moveTo(W / 2, 86); ctx.lineTo(W / 2 + 4, 74); ctx.lineTo(W / 2 - 4, 74); ctx.closePath(); ctx.fill();
}

export function drawChasePlane(ctx, game, t) {
  const s = game.sortie;
  const bob = Math.sin(t * 7) * 3;
  ctx.save();
  ctx.translate(W / 2 + s.roll * 26, 252 + bob);
  ctx.rotate(s.roll * 0.34);
  // Tail feathers.
  poly(ctx, [[-14, 44], [14, 44], [10, 78], [-10, 78]], '#a84a30');
  poly(ctx, [[-64, 62], [64, 62], [52, 80], [-52, 80]], '#c9552f');
  poly(ctx, [[-6, 30], [6, 30], [16, 66], [-16, 66]], '#8c3a2a');
  // Fuselage tapering to the tail, cream cheatline.
  const fus = grad(ctx, -46, -60, 46, 80, [[0, '#e8813f'], [0.5, '#d96a35'], [1, '#8c3a2a']]);
  poly(ctx, [[-30, -58], [30, -58], [40, 6], [20, 66], [-20, 66], [-40, 6]], fus);
  poly(ctx, [[-38, -6], [38, -6], [34, 10], [-34, 10]], '#f4e3c2');
  // Cabin glass with pilot silhouette.
  ctx.fillStyle = grad(ctx, 0, -56, 0, -16, [[0, '#ffe0ae'], [1, '#7c4a63']]);
  poly(ctx, [[-24, -56], [24, -56], [30, -18], [-30, -18]], ctx.fillStyle);
  ctx.fillStyle = 'rgba(42,22,13,0.9)';
  ctx.beginPath(); ctx.arc(0, -36, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-11, -28, 22, 14);
  // High wing with struts and nav lights.
  const wingG = grad(ctx, -300, -70, 300, -34, [[0, '#8c3a2a'], [0.5, '#e07a3a'], [1, '#8c3a2a']]);
  poly(ctx, [[-308, -52], [-40, -68], [40, -68], [308, -52], [296, -34], [-296, -34]], wingG);
  ctx.fillStyle = '#f4e3c2';
  ctx.fillRect(-308, -54, 44, 7); ctx.fillRect(264, -54, 44, 7);
  ctx.strokeStyle = '#3a2015'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-190, -40); ctx.lineTo(-34, 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(190, -40); ctx.lineTo(34, 26); ctx.stroke();
  glowDot(ctx, -304, -46, 18, 'rgba(255,70,60,0.95)');
  glowDot(ctx, 304, -46, 18, 'rgba(90,255,140,0.95)');
  // Prop blur peeking over the nose.
  ctx.fillStyle = 'rgba(70,40,26,0.20)';
  ctx.beginPath(); ctx.ellipse(0, -66, 66, 12, 0, 0, Math.PI * 2); ctx.fill();
  // Rescue kit crate slung under the belly.
  if (s.kitAboard) {
    ctx.fillStyle = '#c23b2e'; ctx.fillRect(-24, 30, 48, 30);
    ctx.fillStyle = '#fff'; ctx.fillRect(-6, 34, 12, 22); ctx.fillRect(-17, 41, 34, 8);
    ctx.strokeStyle = '#3a2015'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-24, 30); ctx.lineTo(-14, 12); ctx.moveTo(24, 30); ctx.lineTo(14, 12); ctx.stroke();
  }
  if (s.gear) {
    for (const side of [-1, 1]) {
      ctx.strokeStyle = '#2c1a10'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(side * 26, 34); ctx.lineTo(side * 56, 78); ctx.stroke();
      ctx.fillStyle = '#1c1210';
      ctx.beginPath(); ctx.ellipse(side * 60, 86, 17, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9a86a';
      ctx.beginPath(); ctx.arc(side * 60, 86, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  drawFrame(ctx);
}
export { clamp };
