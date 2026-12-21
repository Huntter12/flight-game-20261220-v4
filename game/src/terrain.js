// Sunset canyon scenery: layered mesas, river, town, trestle train, target ring.
import { W, H, PANEL_Y, HORIZON_Y, PALETTE as P, clamp } from './config.js';
import { grad, poly, glowDot, text } from './draw.js';
import { hashNoise } from './rng.js';

export function horizonOf(s) {
  return HORIZON_Y - s.pitch * 34 - clamp((s.alt - 1150) / 55, -26, 30);
}
export function project(s, dist, x, altFt = 0) {
  const rel = dist - s.dist;
  const c = 540 / (540 + Math.max(-260, rel));
  const hz = horizonOf(s);
  return {
    rel, c,
    x: W / 2 + (x - s.x) * 10.5 * c,
    y: hz + c * 124 - altFt * 0.105 * c - clamp((s.alt - 1150) / 90, -14, 18) * c,
  };
}

function mesa(ctx, x, y, w, h, color, seed, strataAlpha) {
  const top = y - h;
  const pts = [[x, y], [x + w * 0.08, top + h * 0.22], [x + w * 0.2, top], [x + w * 0.78, top],
    [x + w * 0.9, top + h * 0.18], [x + w, y]];
  poly(ctx, pts, color);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
  ctx.closePath(); ctx.clip();
  for (let i = 0; i < 7; i++) {
    const yy = top + (h / 7) * i + hashNoise(seed + i) * 5;
    ctx.fillStyle = P.strata[i % P.strata.length];
    ctx.globalAlpha = strataAlpha * (0.5 + hashNoise(seed * 3 + i) * 0.5);
    ctx.fillRect(x, yy, w, 3 + hashNoise(seed + i * 7) * 6);
  }
  ctx.globalAlpha = 1;
  const shade = grad(ctx, x, top, x + w, y, [[0, 'rgba(255,190,120,0.20)'], [0.55, 'rgba(0,0,0,0)'], [1, 'rgba(40,8,20,0.38)']]);
  ctx.fillStyle = shade; ctx.fillRect(x, top, w, h);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,205,140,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + w * 0.2, top); ctx.lineTo(x + w * 0.78, top); ctx.stroke();
}

function sky(ctx, s, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, PANEL_Y, [
    [0, P.skyTop], [0.34, '#7c3560'], [0.58, P.skyMid], [0.8, P.skyLow], [1, '#f59a4e'],
  ]);
  ctx.fillRect(0, 0, W, PANEL_Y + 4);
  glowDot(ctx, 516, 84, 190, 'rgba(255,190,90,0.55)');
  const sun = ctx.createRadialGradient(516, 84, 4, 516, 84, 42);
  sun.addColorStop(0, '#fff3cf'); sun.addColorStop(0.7, P.sun); sun.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = sun;
  ctx.beginPath(); ctx.arc(516, 88, 31, 0, Math.PI * 2); ctx.fill();
  // Stratus bands catching the last light.
  for (let i = 0; i < 9; i++) {
    const y = 26 + i * 19 + hashNoise(i * 3.1) * 8;
    const x = ((hashNoise(i * 7.7) * 900 - s.dist * 0.012 * (i + 1)) % 1400 + 1400) % 1400 - 120;
    const w = 190 + hashNoise(i * 5.3) * 330;
    ctx.fillStyle = i % 2 ? 'rgba(255,150,110,0.30)' : 'rgba(120,60,110,0.34)';
    ctx.beginPath(); ctx.ellipse(x + w / 2, y, w / 2, 5 + hashNoise(i) * 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,215,160,0.35)';
    ctx.beginPath(); ctx.ellipse(x + w / 2, y - 3, w / 2.4, 2.4, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Birds riding the evening thermal.
  ctx.strokeStyle = 'rgba(42,18,32,0.85)'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const bx = 820 + i * 44 + Math.sin(t * 0.7 + i) * 9;
    const by = 62 + (i % 3) * 17 + Math.cos(t + i * 2) * 4;
    const flap = Math.sin(t * 6 + i * 1.7) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 8, by + flap); ctx.quadraticCurveTo(bx, by - 4, bx + 1, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 10, by + flap);
    ctx.stroke();
  }
}

function canyonWalls(ctx, s, hz) {
  const shift = clamp(-s.x * 1.5, -70, 70);
  // Far mesa skyline.
  mesa(ctx, -60 + shift * 0.2, hz + 16, 430, 96, P.mesaFar, 11, 0.25);
  mesa(ctx, 300 + shift * 0.2, hz + 12, 360, 74, '#8a4160', 23, 0.22);
  mesa(ctx, 640 + shift * 0.2, hz + 14, 380, 88, P.mesaFar, 37, 0.25);
  mesa(ctx, 980 + shift * 0.2, hz + 16, 380, 104, '#74395c', 41, 0.25);
  ctx.fillStyle = 'rgba(245,150,90,0.20)';
  ctx.fillRect(0, hz - 46, W, 62);
  // Mid buttes framing the notch the river runs through.
  mesa(ctx, -40 + shift * 0.55, hz + 92, 470, 168, P.mesaMid, 53, 0.5);
  mesa(ctx, 880 + shift * 0.55, hz + 96, 460, 178, '#94403c', 67, 0.5);
  mesa(ctx, 330 + shift * 0.4, hz + 54, 210, 92, '#a34a3e', 71, 0.4);
  mesa(ctx, 760 + shift * 0.4, hz + 52, 200, 86, '#9c463f', 83, 0.4);
  // Near walls sweeping past the wingtips.
  const wallGradL = grad(ctx, 0, hz, 460, PANEL_Y, [[0, '#c05a33'], [0.6, P.mesaNear], [1, P.rockDark]]);
  poly(ctx, [[-20, PANEL_Y + 6], [-20, hz - 66], [150 + shift, hz - 30], [330 + shift, hz + 26], [452 + shift, hz + 96], [392 + shift, PANEL_Y + 6]], wallGradL);
  const wallGradR = grad(ctx, W, hz, 820, PANEL_Y, [[0, '#b34f31'], [0.6, '#a84a30'], [1, '#5e2a22']]);
  poly(ctx, [[W + 20, PANEL_Y + 6], [W + 20, hz - 72], [1130 + shift, hz - 34], [950 + shift, hz + 24], [828 + shift, hz + 96], [888 + shift, PANEL_Y + 6]], wallGradR);
  // Strata bands raked across the near walls.
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 10; i++) {
    ctx.strokeStyle = P.strata[i % P.strata.length];
    ctx.lineWidth = 3 + (i % 3) * 3;
    const y = hz - 44 + i * 19;
    ctx.beginPath(); ctx.moveTo(-10, y + 34); ctx.lineTo(300 + shift, y - 6); ctx.lineTo(452 + shift, y + 52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W + 10, y + 30); ctx.lineTo(980 + shift, y - 8); ctx.lineTo(828 + shift, y + 52); ctx.stroke();
  }
  ctx.restore();
}

function floorAndRiver(ctx, s, hz) {
  const shift = clamp(-s.x * 2.2, -110, 110);
  const floor = grad(ctx, 0, hz, 0, PANEL_Y, [[0, '#b96a38'], [0.55, '#9c522c'], [1, '#6e3520']]);
  poly(ctx, [[452 + shift, hz + 96], [520 + shift * 0.3, hz + 8], [760 + shift * 0.3, hz + 8], [828 + shift, hz + 96], [888 + shift, PANEL_Y + 6], [392 + shift, PANEL_Y + 6]], floor);
  // Talus slopes and boulders.
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const depth = hashNoise(i * 9.4 + Math.floor(s.dist / 900));
    const bx = W / 2 + side * (150 + depth * 290) + shift * depth;
    const by = hz + 34 + depth * 108;
    const br = 3 + depth * 13;
    ctx.fillStyle = i % 3 ? 'rgba(110,52,34,0.8)' : 'rgba(224,150,92,0.8)';
    ctx.beginPath(); ctx.ellipse(bx, by, br, br * 0.55, side * 0.4, 0, Math.PI * 2); ctx.fill();
  }
  // Turquoise river snaking toward the viewer, rapids scrolling with distance.
  const sway = Math.sin(s.dist * 0.0016) * 26;
  ctx.lineCap = 'round';
  const riverPath = (width, color) => {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 96 + shift * 0.3, hz + 12);
    ctx.bezierCurveTo(W / 2 - 150 + sway, hz + 52, W / 2 + 40 - sway, hz + 76, W / 2 - 120 + shift, PANEL_Y + 8);
    ctx.stroke();
  };
  riverPath(22, 'rgba(240,200,140,0.55)');
  riverPath(15, P.riverDeep);
  riverPath(9, P.river);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const tt = ((i / 12) + (s.dist % 700) / 700) % 1;
    const rx = W / 2 - 96 + Math.sin(tt * 9 + sway * 0.05) * (26 + tt * 60) - tt * 24 + shift * tt;
    const ry = hz + 14 + tt * 122;
    ctx.beginPath(); ctx.moveTo(rx - 7 - tt * 9, ry); ctx.lineTo(rx + 7 + tt * 9, ry - 2); ctx.stroke();
  }
  // Saguaro and scrub on the benches.
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1;
    const depth = hashNoise(i * 4.9 + 2);
    const cxp = W / 2 + side * (235 + depth * 210) + shift * depth;
    const cyp = hz + 58 + depth * 76;
    const ch = 9 + depth * 17;
    ctx.strokeStyle = '#2f6b4f'; ctx.lineWidth = 3 + depth * 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cxp, cyp); ctx.lineTo(cxp, cyp - ch); ctx.stroke();
    ctx.lineWidth = 2 + depth * 2;
    ctx.beginPath(); ctx.moveTo(cxp, cyp - ch * 0.55); ctx.lineTo(cxp + side * ch * 0.34, cyp - ch * 0.55);
    ctx.lineTo(cxp + side * ch * 0.34, cyp - ch * 0.82); ctx.stroke();
  }
}

function town(ctx, s, hz, t) {
  const shift = clamp(-s.x * 1.1, -55, 55);
  const baseX = 952 + shift, baseY = hz + 92;
  // Water tower.
  ctx.strokeStyle = '#5e3423'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(baseX + 196, baseY); ctx.lineTo(baseX + 206, baseY - 58);
  ctx.moveTo(baseX + 232, baseY); ctx.lineTo(baseX + 222, baseY - 58);
  ctx.stroke();
  ctx.fillStyle = '#a85f36';
  ctx.beginPath(); ctx.ellipse(baseX + 214, baseY - 66, 27, 15, 0, 0, Math.PI * 2); ctx.fill();
  poly(ctx, [[baseX + 188, baseY - 70], [baseX + 214, baseY - 90], [baseX + 240, baseY - 70]], '#6e2f26');
  // Adobe houses with lit windows and a church.
  const houses = [[0, 0, 54, 30], [60, 6, 44, 24], [112, -2, 58, 34], [26, -26, 40, 22], [82, -30, 46, 26], [140, 8, 42, 22], [-34, 10, 38, 20]];
  houses.forEach(([hx, hy, hw, hh], i) => {
    ctx.fillStyle = ['#d99a5f', '#c9834c', '#e5ac6d'][i % 3];
    ctx.fillRect(baseX + hx, baseY + hy - hh, hw, hh);
    ctx.fillStyle = 'rgba(90,40,24,0.55)';
    ctx.fillRect(baseX + hx, baseY + hy - hh, hw, 5);
    for (let wy = 0; wy < 2; wy++) for (let wx = 0; wx < 3; wx++) {
      const lit = hashNoise(i * 31 + wx * 7 + wy * 13) > 0.3;
      ctx.fillStyle = lit ? '#ffd98a' : '#5e3423';
      ctx.fillRect(baseX + hx + 7 + wx * (hw / 3.2), baseY + hy - hh + 10 + wy * 12, 6, 8);
    }
  });
  ctx.fillStyle = '#e8b878'; ctx.fillRect(baseX + 158, baseY - 52, 26, 52);
  poly(ctx, [[baseX + 154, baseY - 52], [baseX + 171, baseY - 76], [baseX + 188, baseY - 52]], '#7a3b2a');
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(baseX + 166, baseY - 44, 9, 15);
  glowDot(ctx, baseX + 90, baseY - 16, 92, 'rgba(255,190,100,0.20)');
}

function train(ctx, s, hz) {
  const shift = clamp(-s.x * 1.1, -55, 55);
  const y = hz + 44;
  // Trestle bridge across the left notch.
  ctx.strokeStyle = '#4a2a1c'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(38 + shift, y); ctx.lineTo(468 + shift, y - 14); ctx.stroke();
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const x = 70 + shift + i * 48;
    const topY = y - i * 1.6;
    ctx.beginPath(); ctx.moveTo(x, topY); ctx.lineTo(x - 12, topY + 58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, topY); ctx.lineTo(x + 14, topY + 58); ctx.stroke();
  }
  const travel = ((s.trainT * 1.5) % 1.3) - 0.15;
  const headX = 20 + shift + travel * 520;
  const cars = ['#37474f', '#8c3a3a', '#2f6b4f', '#b87333', '#5e4a8a', '#8c3a3a'];
  cars.forEach((color, i) => {
    const cxp = headX - i * 52;
    const cyp = y - 26 - (cxp - shift) * 0.03;
    if (cxp < -70 || cxp > 500) return;
    ctx.fillStyle = color;
    ctx.fillRect(cxp, cyp, 46, 20);
    ctx.fillStyle = 'rgba(255,230,190,0.85)';
    for (let wx = 0; wx < 4; wx++) ctx.fillRect(cxp + 6 + wx * 11, cyp + 5, 6, 6);
    ctx.fillStyle = '#241612';
    ctx.beginPath(); ctx.arc(cxp + 10, cyp + 22, 5, 0, Math.PI * 2); ctx.arc(cxp + 36, cyp + 22, 5, 0, Math.PI * 2); ctx.fill();
  });
  // Locomotive smoke.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = `rgba(240,225,215,${0.34 - i * 0.045})`;
    ctx.beginPath();
    ctx.ellipse(headX + 40 - i * 15, y - 42 - i * 9, 9 + i * 5, 6 + i * 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function spire(ctx, x, baseY, h, w, seed) {
  const g = grad(ctx, x - w, baseY - h, x + w, baseY, [[0, '#d97742'], [0.5, '#a84a30'], [1, '#5e2a22']]);
  poly(ctx, [[x - w, baseY], [x - w * 0.42, baseY - h * 0.72], [x - w * 0.16, baseY - h],
    [x + w * 0.3, baseY - h * 0.94], [x + w * 0.55, baseY - h * 0.6], [x + w, baseY]], g);
  ctx.save();
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = P.strata[(i + seed) % P.strata.length];
    ctx.lineWidth = 3;
    const yy = baseY - h * (0.16 + i * 0.14);
    ctx.beginPath(); ctx.moveTo(x - w * (1 - i * 0.11), yy); ctx.lineTo(x + w * (1 - i * 0.1), yy - 4); ctx.stroke();
  }
  ctx.restore();
}

function objectives(ctx, s, hz, t) {
  // Dirt strip beyond the drop ring, converging dead ahead.
  const strip = s.course.strip;
  const near = project(s, strip.dist, 0), far = project(s, strip.dist + strip.length, 0);
  if (far.rel > -400) {
    const nw = 38 * 10.5 * near.c, fw = 38 * 10.5 * far.c;
    poly(ctx, [[near.x - nw, near.y], [far.x - fw, far.y], [far.x + fw, far.y], [near.x + nw, near.y]],
      grad(ctx, 0, far.y, 0, near.y, [[0, '#8a5a34'], [1, '#6e4526']]));
    ctx.strokeStyle = 'rgba(90,45,20,0.85)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(near.x - nw, near.y); ctx.lineTo(far.x - fw, far.y); ctx.lineTo(far.x + fw, far.y); ctx.lineTo(near.x + nw, near.y); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,220,0.9)';
    ctx.lineWidth = Math.max(1, 3 * far.c);
    ctx.beginPath(); ctx.moveTo(near.x - nw, near.y); ctx.lineTo(far.x - fw, far.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(near.x + nw, near.y); ctx.lineTo(far.x + fw, far.y); ctx.stroke();
    // Threshold bars and centreline dashes.
    ctx.fillStyle = '#fff6dc';
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(near.x + i * nw * 0.36 - 3 * near.c, near.y - 4 * near.c, 6 * near.c, 16 * near.c);
    }
    for (let i = 1; i < 8; i++) {
      const p = project(s, strip.dist + i * 105, 0);
      ctx.fillRect(p.x - 2.5 * p.c, p.y - 3 * p.c, 5 * p.c, 22 * p.c);
    }
    // Windsock and strip lamps.
    const sock = project(s, strip.dist + 60, 40);
    ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sock.x, sock.y); ctx.lineTo(sock.x, sock.y - 34 * sock.c); ctx.stroke();
    poly(ctx, [[sock.x, sock.y - 34 * sock.c], [sock.x + (16 + s.windNow) * sock.c * 2, sock.y - 29 * sock.c],
      [sock.x, sock.y - 24 * sock.c]], '#ff7a3c');
    for (let i = 0; i < 6; i++) {
      const l = project(s, strip.dist + i * 170, -34);
      const r = project(s, strip.dist + i * 170, 34);
      glowDot(ctx, l.x, l.y, 10 * l.c + 2, 'rgba(255,210,120,0.8)');
      glowDot(ctx, r.x, r.y, 10 * r.c + 2, 'rgba(255,210,120,0.8)');
    }
  }
  // Glowing rescue target ring with the hiker's orange flare smoke column.
  const drop = project(s, s.course.drop.dist, s.course.drop.x);
  if (drop.rel > -300 && s.dropScore == null) {
    const rx = 330 * drop.c, ry = 82 * drop.c;
    glowDot(ctx, drop.x, drop.y, rx * 1.25, 'rgba(255,170,60,0.30)');
    for (const [scale, color, lw] of [[1, '#ffd23f', 6], [0.66, '#ff9a3c', 5], [0.34, '#fff3cf', 4]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.5, lw * drop.c + 1);
      ctx.beginPath(); ctx.ellipse(drop.x, drop.y, rx * scale, ry * scale, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.ellipse(drop.x, drop.y, 7 * drop.c + 2, 3 * drop.c + 1, 0, 0, Math.PI * 2); ctx.fill();
    // Flare smoke column rising off the ledge beside the ring.
    const fx = drop.x + rx * 0.92, fy = drop.y - ry * 0.4;
    for (let i = 0; i < 15; i++) {
      const rise = i * 11 * (0.5 + drop.c);
      const drift = Math.sin(t * 1.6 + i * 0.8) * 7 + s.windNow * i * 0.55;
      ctx.fillStyle = `rgba(255,${122 + i * 5},44,${0.62 - i * 0.036})`;
      ctx.beginPath();
      ctx.ellipse(fx + drift, fy - rise, (7 + i * 2.6) * (0.4 + drop.c), (6 + i * 2) * (0.4 + drop.c), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    glowDot(ctx, fx, fy, 30 * drop.c + 8, 'rgba(255,120,40,0.85)');
    // The stranded hiker, tiny and waving beside the flare.
    const hx = drop.x + rx * 0.62, hy = drop.y - ry * 0.55, hs = 16 * drop.c + 4;
    ctx.strokeStyle = '#2a160d'; ctx.lineWidth = Math.max(1.5, hs * 0.16); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx, hy - hs * 0.55); ctx.lineTo(hx, hy);
    ctx.moveTo(hx, hy - hs * 0.45); ctx.lineTo(hx + hs * 0.5, hy - hs * (0.85 + Math.sin(t * 7) * 0.18));
    ctx.moveTo(hx, hy); ctx.lineTo(hx - hs * 0.3, hy + hs * 0.5);
    ctx.moveTo(hx, hy); ctx.lineTo(hx + hs * 0.3, hy + hs * 0.5);
    ctx.stroke();
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath(); ctx.arc(hx, hy - hs * 0.72, hs * 0.2, 0, Math.PI * 2); ctx.fill();
  }
  // Next gate: a lit ring hung between two rock spires.
  const gate = s.course.gates.find((g) => g.state === 'open');
  if (gate) {
    const gp = project(s, gate.dist, gate.x, gate.alt - 1150);
    const base = project(s, gate.dist, gate.x);
    if (gp.rel > -200 && gp.rel < 5200) {
      const spireOff = (gate.radius + 30) * 10.5 * gp.c;
      spire(ctx, gp.x - spireOff, base.y + 8, 190 * gp.c + 30, 44 * gp.c + 8, 2);
      spire(ctx, gp.x + spireOff, base.y + 8, 205 * gp.c + 30, 48 * gp.c + 8, 4);
      const pulse = 1 + Math.sin(t * 4) * 0.045;
      const gr = gate.radius * 4.6 * gp.c * pulse;
      glowDot(ctx, gp.x, gp.y, gr * 1.5, 'rgba(126,240,226,0.28)');
      ctx.strokeStyle = P.cyan; ctx.lineWidth = Math.max(2, 7 * gp.c);
      ctx.beginPath(); ctx.arc(gp.x, gp.y, gr, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1, 2.5 * gp.c);
      ctx.beginPath(); ctx.arc(gp.x, gp.y, gr * 0.86, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t * 0.7;
        glowDot(ctx, gp.x + Math.cos(a) * gr, gp.y + Math.sin(a) * gr, 9 * gp.c + 2, 'rgba(255,230,160,0.9)');
      }
    }
  }
  // Kit in flight, parachute open.
  if (s.kit && !s.kit.landed) {
    const kp = project(s, s.kit.dist, s.kit.x, s.kit.alt - 1150);
    const ks = 15 * kp.c + 4;
    ctx.fillStyle = '#ff7a3c';
    ctx.beginPath(); ctx.arc(kp.x, kp.y - ks, ks * 1.15, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(kp.x - ks * 1.1, kp.y - ks); ctx.lineTo(kp.x, kp.y);
    ctx.moveTo(kp.x + ks * 1.1, kp.y - ks); ctx.lineTo(kp.x, kp.y);
    ctx.stroke();
    ctx.fillStyle = '#c23b2e'; ctx.fillRect(kp.x - ks * 0.45, kp.y, ks * 0.9, ks * 0.8);
    ctx.fillStyle = '#fff'; ctx.fillRect(kp.x - ks * 0.12, kp.y + ks * 0.12, ks * 0.24, ks * 0.56);
    ctx.fillRect(kp.x - ks * 0.32, kp.y + ks * 0.28, ks * 0.64, ks * 0.24);
  }
}

function dustDevils(ctx, s, hz, t) {
  for (let i = 0; i < 3; i++) {
    const baseX = 330 + i * 300 + Math.sin(t * 0.4 + i * 2.4) * 36 - s.x * 1.2;
    const baseY = hz + 96 - i * 12;
    for (let j = 0; j < 9; j++) {
      ctx.fillStyle = `rgba(238,190,140,${0.20 - j * 0.018})`;
      ctx.beginPath();
      ctx.ellipse(baseX + Math.sin(t * 3 + j) * (4 + j * 1.6), baseY - j * 13, 8 + j * 4.5, 7 + j * 2.4, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawScene(ctx, game, t) {
  const s = game.sortie;
  ctx.save();
  ctx.translate(W / 2, 240);
  ctx.rotate(-s.roll * 0.055);
  ctx.translate(-W / 2, -240);
  const hz = horizonOf(s);
  sky(ctx, s, t);
  canyonWalls(ctx, s, hz);
  floorAndRiver(ctx, s, hz);
  train(ctx, s, hz);
  town(ctx, s, hz, t);
  objectives(ctx, s, hz, t);
  // Foreground spires framing the notch, scrolling past as the sortie advances.
  for (const side of [-1, 1]) {
    const phase = ((s.dist % 2600) / 2600 + (side > 0 ? 0.5 : 0)) % 1;
    const sx = W / 2 + side * (305 - phase * 85) - s.x * 1.4;
    const sh = 155 + phase * 105;
    spire(ctx, sx, PANEL_Y + 8, sh, 42 + phase * 24, side > 0 ? 3 : 1);
  }
  dustDevils(ctx, s, hz, t);
  ctx.restore();
  // Blowing dust veil for storm sorties.
  const dust = s.mission.dust;
  if (dust > 0.03) {
    ctx.fillStyle = `rgba(222,170,110,${dust * 0.20})`;
    ctx.fillRect(0, 0, W, PANEL_Y);
    ctx.strokeStyle = `rgba(255,220,170,${dust * 0.4})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const y = hashNoise(i * 3.3) * PANEL_Y;
      const x = ((hashNoise(i * 8.1) * 1500 - t * (260 + i * 17)) % 1500 + 1500) % 1500 - 110;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 64 + i * 3, y - 4); ctx.stroke();
    }
  }
  // Warm vignette to seat the cockpit frame.
  const v = ctx.createRadialGradient(W / 2, 230, 340, W / 2, 240, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(30,8,4,0.42)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}
