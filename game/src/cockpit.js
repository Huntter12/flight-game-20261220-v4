// Cockpit frame, nose, prop blur and wingtips; plus the chase-camera aircraft.
import { W, PANEL_Y, PALETTE as P, clamp } from './config.js';
import { grad, poly, glowDot } from './draw.js';

export function drawCockpit(ctx, game, t) {
  const s = game.sortie;
  const bob = Math.sin(t * 9) * (0.6 + s.throttle) + (s.shake ? Math.sin(t * 70) * 3 * s.shake : 0);
  ctx.save();
  ctx.translate(0, bob);
  // Both wings sweeping into frame: bright top surface, cream tip caps,
  // rib lines, ailerons, twin struts and big nav lights so the aircraft
  // reads instantly even at thumbnail size.
  const wing = (side) => {
    const tipX = side < 0 ? 88 : W - 88;
    const rootX = side < 0 ? 492 : W - 492;
    const leadTipY = 260, leadRootY = 320, trailTipY = 302, trailRootY = PANEL_Y + 10;
    const g = grad(ctx, tipX, leadTipY, rootX, trailRootY,
      [[0, '#d96a35'], [0.45, '#c2542e'], [0.8, '#a03e26'], [1, '#6e2a20']]);
    poly(ctx, [[tipX, leadTipY], [rootX, leadRootY], [rootX, trailRootY], [tipX, trailTipY]], g);
    // Cream tip cap band.
    const capX = tipX + side * 42;
    const capLeadY = leadTipY + (leadRootY - leadTipY) * (42 / Math.abs(rootX - tipX));
    const capTrailY = trailTipY + (trailRootY - trailTipY) * (42 / Math.abs(rootX - tipX));
    poly(ctx, [[tipX, leadTipY], [capX, capLeadY], [capX, capTrailY], [tipX, trailTipY]], '#e8d3ac');
    // Sunlit leading edge + dark outline.
    ctx.strokeStyle = 'rgba(255,232,190,0.95)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tipX, leadTipY); ctx.lineTo(rootX, leadRootY); ctx.stroke();
    ctx.strokeStyle = 'rgba(42,18,10,0.85)'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tipX, leadTipY); ctx.lineTo(rootX, leadRootY); ctx.lineTo(rootX, trailRootY);
    ctx.lineTo(tipX, trailTipY); ctx.closePath(); ctx.stroke();
    // Rib / panel lines raked across the chord.
    ctx.strokeStyle = 'rgba(70,28,16,0.55)'; ctx.lineWidth = 2;
    for (let i = 1; i < 8; i++) {
      const f = i / 8;
      const fx = tipX + (rootX - tipX) * f;
      const fyL = leadTipY + (leadRootY - leadTipY) * f;
      const fyT = trailTipY + (trailRootY - trailTipY) * f;
      ctx.beginPath(); ctx.moveTo(fx, fyL + 3); ctx.lineTo(fx - side * 10, fyT - 3); ctx.stroke();
    }
    // Spanwise spar line.
    ctx.strokeStyle = 'rgba(255,220,170,0.40)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tipX + side * 6, leadTipY + 16); ctx.lineTo(rootX, leadRootY + 10); ctx.stroke();
    // Aileron near the tip, hinge line + deflection with roll.
    const ail = s.roll * side * 10;
    const ax0 = tipX + side * 70, ax1 = tipX + side * 238;
    const ay0 = 288 + ail * 0.3, ay1 = 314 + ail;
    poly(ctx, [[ax0, ay0], [ax1, ay1], [ax1, ay1 + 13], [ax0, ay0 + 14]], 'rgba(110,42,26,0.92)');
    ctx.strokeStyle = 'rgba(255,225,180,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ax0, ay0); ctx.lineTo(ax1, ay1); ctx.stroke();
    // Twin lift struts down to the lower fuselage, cream with dark edge.
    for (const [sx, sy, lw] of [[tipX + side * 175, 300, 6], [tipX + side * 285, 313, 5]]) {
      ctx.strokeStyle = '#2c1a10'; ctx.lineWidth = lw + 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(W / 2 + side * 58, PANEL_Y + 6); ctx.stroke();
      ctx.strokeStyle = '#cfa878'; ctx.lineWidth = lw - 2;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(W / 2 + side * 58, PANEL_Y + 6); ctx.stroke();
    }
    // Nav light: big glow + white-hot core at the very tip.
    glowDot(ctx, tipX + side * 6, 282, 30, side < 0 ? 'rgba(255,70,60,0.95)' : 'rgba(90,255,140,0.95)');
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(tipX + side * 6, 282, 5, 0, Math.PI * 2); ctx.fill();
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
  // Propeller: a translucent blur disc wider than the cowling, with two
  // blurred blade hints sweeping through it and only a faint rim — no
  // hard white arcs. The disc sits low so it never veils the target ring.
  const px = W / 2, py = 298;
  const disc = ctx.createRadialGradient(px, py, 10, px, py, 72);
  disc.addColorStop(0, 'rgba(255,240,210,0.03)');
  disc.addColorStop(0.72, 'rgba(70,40,26,0.10)');
  disc.addColorStop(0.96, 'rgba(255,230,190,0.16)');
  disc.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.ellipse(px, py, 66, 64, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,232,196,0.30)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(px, py, 65, 63, 0, 0, Math.PI * 2); ctx.stroke();
  // Engine cowling, built-looking: top deck tapering to a round front
  // face, panel seams with rivet rows, twin round intakes flanking the
  // spinner, cooling gills, cream cheatline and exhaust stacks.
  const cowl = grad(ctx, px - 118, 266, px + 118, PANEL_Y + 12,
    [[0, '#6e2a20'], [0.30, '#c9552f'], [0.50, '#e8813f'], [0.70, '#c9552f'], [1, '#5e241a']]);
  // Top deck + flaring sides down to the panel.
  poly(ctx, [[px - 50, 276], [px + 50, 276], [px + 118, PANEL_Y + 12], [px - 118, PANEL_Y + 12]], cowl);
  // Sunlit spine highlight down the deck centre.
  poly(ctx, [[px - 16, 276], [px + 16, 276], [px + 30, PANEL_Y + 12], [px - 30, PANEL_Y + 12]],
    'rgba(255,226,182,0.30)');
  // Round front face of the cowling.
  const face = grad(ctx, px - 54, py - 36, px + 54, py + 36,
    [[0, '#8c3a2a'], [0.45, '#d96a35'], [0.62, '#e88a44'], [1, '#6e2a20']]);
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.ellipse(px, py, 58, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(42,18,10,0.8)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(px, py, 58, 30, 0, 0, Math.PI * 2); ctx.stroke();
  // Cowl split line across the front face + deck seams with rivets.
  ctx.strokeStyle = 'rgba(60,26,16,0.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(px, py, 47, 22, 0, 0, Math.PI * 2); ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(px + side * 34, 278); ctx.lineTo(px + side * 84, PANEL_Y + 10); ctx.stroke();
    ctx.fillStyle = 'rgba(255,232,196,0.85)';
    for (let i = 0; i < 6; i++) {
      const f = i / 5;
      ctx.beginPath();
      ctx.arc(px + side * (38 + f * 44), 282 + f * 46, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    // Cooling gill slits on each cheek.
    ctx.strokeStyle = 'rgba(42,18,10,0.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(px + side * (66 + i * 9), 306 + i * 3);
      ctx.lineTo(px + side * (78 + i * 9), 318 + i * 3); ctx.stroke();
    }
  }
  // Cream cheatline band across the lower cowling.
  poly(ctx, [[px - 96, 320], [px + 96, 320], [px + 104, PANEL_Y + 2], [px - 104, PANEL_Y + 2]], '#f4e3c2');
  ctx.strokeStyle = 'rgba(42,18,10,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px - 96, 320); ctx.lineTo(px + 96, 320); ctx.stroke();
  // Twin round air intakes with metal rims, flanking the spinner.
  for (const side of [-1, 1]) {
    const ix = px + side * 38, iy = py + 15;
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath(); ctx.ellipse(ix, iy, 12, 6.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#160c08';
    ctx.beginPath(); ctx.ellipse(ix, iy, 9.5, 4.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,232,196,0.5)';
    ctx.beginPath(); ctx.ellipse(ix - 3, iy - 3, 4, 2, -0.5, 0, Math.PI * 2); ctx.fill();
  }
  // Exhaust stacks curving out of each cheek, flame flicker at the tips.
  for (const side of [-1, 1]) {
    const flame = 7 + Math.sin(t * 47 + side * 3) * 5 * s.throttle;
    glowDot(ctx, px + side * 104, PANEL_Y - 4, 15 + flame, 'rgba(255,150,60,0.55)');
    ctx.strokeStyle = '#241612'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px + side * 74, PANEL_Y - 26);
    ctx.quadraticCurveTo(px + side * 98, PANEL_Y - 18, px + side * 104, PANEL_Y - 4);
    ctx.stroke();
    ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px + side * 74, PANEL_Y - 27);
    ctx.quadraticCurveTo(px + side * 97, PANEL_Y - 19, px + side * 103, PANEL_Y - 6);
    ctx.stroke();
  }
  // Blurred blades in FRONT of the cowling, as a real prop is.
  ctx.save();
  ctx.translate(px, py); ctx.scale(1, 0.97); ctx.rotate(t * 34);
  for (const [a, alpha] of [[0, 0.46], [2.094, 0.46], [4.189, 0.46], [1.047, 0.20], [3.142, 0.20], [5.236, 0.20]]) {
    ctx.save(); ctx.rotate(a);
    poly(ctx, [[-6, -12], [6, -12], [9, -59], [-9, -59]], `rgba(46,26,18,${alpha})`);
    ctx.fillStyle = `rgba(244,227,194,${alpha + 0.25})`;
    ctx.fillRect(-9, -64, 18, 8);
    ctx.restore();
  }
  ctx.restore();
  // Spinner: a pointed cone with a bright crown and dark outline.
  const spin = ctx.createRadialGradient(px - 6, py - 9, 2, px, py, 24);
  spin.addColorStop(0, '#fff3d8'); spin.addColorStop(0.45, '#e8813f'); spin.addColorStop(1, '#6e2a20');
  ctx.fillStyle = spin;
  ctx.beginPath(); ctx.ellipse(px, py, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(42,18,10,0.85)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(px, py, 15, 19, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#2a160d';
  ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.ellipse(px - 6, py - 10, 5, 8, -0.4, 0, Math.PI * 2); ctx.fill();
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
