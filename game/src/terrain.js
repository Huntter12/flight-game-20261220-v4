// Sunset canyon scenery: layered mesas, river, town, trestle train, target ring.
import { W, H, PANEL_Y, HORIZON_Y, PALETTE as P, clamp, lerp } from './config.js';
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
  // Wavy strata bands following the rock, not flat stripes.
  for (let i = 0; i < 11; i++) {
    const yy = top + (h / 11) * i + hashNoise(seed + i) * 4;
    ctx.strokeStyle = P.strata[i % P.strata.length];
    ctx.globalAlpha = strataAlpha * (0.55 + hashNoise(seed * 3 + i) * 0.6);
    ctx.lineWidth = 2.5 + hashNoise(seed + i * 7) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 4, yy + hashNoise(seed + i * 11) * 6);
    for (let k = 1; k <= 4; k++) {
      ctx.lineTo(x + (w / 4) * k, yy + (hashNoise(seed + i * 13 + k * 7) - 0.5) * 9);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Vertical rock texture strokes and shadow gullies.
  for (let i = 0; i < 26; i++) {
    const rx = x + hashNoise(seed * 17 + i * 3.7) * w;
    const ry = top + hashNoise(seed * 19 + i * 5.1) * h * 0.85;
    const rl = 8 + hashNoise(seed + i * 2.3) * h * 0.22;
    ctx.strokeStyle = i % 3 ? 'rgba(50,16,18,0.28)' : 'rgba(255,205,150,0.30)';
    ctx.lineWidth = 1.6 + hashNoise(seed + i) * 2;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + (hashNoise(seed + i * 9) - 0.5) * 8, ry + rl); ctx.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const gx = x + w * (0.3 + i * 0.24) + hashNoise(seed + i * 31) * 20;
    poly(ctx, [[gx, top + 4], [gx + w * 0.09, top + 4], [gx + w * 0.16, y], [gx - w * 0.02, y]],
      'rgba(40,10,20,0.20)');
  }
  // Sunlit left face, shadowed right face.
  const shade = grad(ctx, x, top, x + w, y, [[0, 'rgba(255,196,128,0.34)'], [0.42, 'rgba(255,170,110,0.05)'], [0.72, 'rgba(40,8,20,0.18)'], [1, 'rgba(34,6,18,0.48)']]);
  ctx.fillStyle = shade; ctx.fillRect(x, top, w, h);
  // Talus slope darkening the base.
  const talus = grad(ctx, 0, y - h * 0.3, 0, y, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(46,18,16,0.42)']]);
  ctx.fillStyle = talus; ctx.fillRect(x, y - h * 0.3, w, h * 0.3);
  ctx.restore();
  // Rim light along the caprock edge.
  ctx.strokeStyle = 'rgba(255,214,152,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.08, top + h * 0.22); ctx.lineTo(x + w * 0.2, top);
  ctx.lineTo(x + w * 0.78, top); ctx.lineTo(x + w * 0.9, top + h * 0.18); ctx.stroke();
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
  // Layered sunset clouds filling the upper-middle sky, kept clear of the
  // title (left), HUD boxes (right) and the mirror (top centre): dark
  // purple bellies, pink-lit tops, gold rims facing the sun.
  const cloud = (cx, cy, scale, seed) => {
    for (let i = 0; i < 7; i++) {
      const px2 = cx + (i - 3) * 34 * scale + (hashNoise(seed + i * 3) - 0.5) * 16;
      const py2 = cy + (hashNoise(seed + i * 7) - 0.5) * 12 - Math.abs(i - 3) * -2;
      const pr = (26 - Math.abs(i - 3) * 4 + hashNoise(seed + i) * 8) * scale;
      ctx.fillStyle = 'rgba(96,44,84,0.55)';
      ctx.beginPath(); ctx.ellipse(px2, py2 + pr * 0.34, pr * 1.25, pr * 0.52, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(232,120,110,0.62)';
      ctx.beginPath(); ctx.ellipse(px2, py2, pr * 1.25, pr * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,205,150,0.65)';
      ctx.beginPath(); ctx.ellipse(px2 - pr * 0.25, py2 - pr * 0.3, pr * 0.8, pr * 0.3, -0.15, 0, Math.PI * 2); ctx.fill();
    }
  };
  cloud(505, 138, 0.95, 101);
  cloud(742, 122, 1.1, 202);
  cloud(632, 162, 0.8, 303);
  cloud(872, 158, 0.72, 404);
  // Dust motes drifting in the last light.
  ctx.fillStyle = 'rgba(255,220,170,0.5)';
  for (let i = 0; i < 22; i++) {
    const mx = 420 + hashNoise(i * 6.3) * 460 + Math.sin(t * 0.8 + i) * 6;
    const my = 66 + hashNoise(i * 4.1) * 104;
    ctx.beginPath(); ctx.arc(mx, my, 1.3 + hashNoise(i * 9) * 1.4, 0, Math.PI * 2); ctx.fill();
  }
  // Birds riding the evening thermal, centre-right of the sun.
  ctx.strokeStyle = 'rgba(42,18,32,0.9)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const bx = 688 + i * 21 + Math.sin(t * 0.7 + i) * 7;
    const by = 74 + Math.abs(i - 3.5) * 7 + Math.cos(t + i * 2) * 3;
    const flap = Math.sin(t * 6 + i * 1.7) * 4.5;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap); ctx.quadraticCurveTo(bx - 2, by - 5, bx + 1, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 11, by + flap);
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
  // Depth haze veiling the far skyline.
  ctx.fillStyle = grad(ctx, 0, hz - 92, 0, hz + 30,
    [[0, 'rgba(245,160,105,0)'], [0.75, 'rgba(245,150,90,0.26)'], [1, 'rgba(245,150,90,0.10)']]);
  ctx.fillRect(0, hz - 92, W, 122);
  // Mid buttes framing the notch the river runs through.
  mesa(ctx, -40 + shift * 0.55, hz + 92, 470, 168, P.mesaMid, 53, 0.55);
  mesa(ctx, 880 + shift * 0.55, hz + 96, 460, 178, '#94403c', 67, 0.55);
  mesa(ctx, 330 + shift * 0.4, hz + 54, 210, 92, '#a34a3e', 71, 0.45);
  mesa(ctx, 760 + shift * 0.4, hz + 52, 200, 86, '#9c463f', 83, 0.45);
  // A second, thinner haze sheet between mid and near rock.
  ctx.fillStyle = grad(ctx, 0, hz - 40, 0, hz + 84,
    [[0, 'rgba(250,170,110,0)'], [1, 'rgba(250,170,110,0.16)']]);
  ctx.fillRect(0, hz - 40, W, 124);
  // Near walls sweeping past the wingtips.
  const wallGradL = grad(ctx, 0, hz, 460, PANEL_Y, [[0, '#c05a33'], [0.6, P.mesaNear], [1, P.rockDark]]);
  poly(ctx, [[-20, PANEL_Y + 6], [-20, hz - 66], [150 + shift, hz - 30], [330 + shift, hz + 26], [452 + shift, hz + 96], [392 + shift, PANEL_Y + 6]], wallGradL);
  const wallGradR = grad(ctx, W, hz, 820, PANEL_Y, [[0, '#b34f31'], [0.6, '#a84a30'], [1, '#5e2a22']]);
  poly(ctx, [[W + 20, PANEL_Y + 6], [W + 20, hz - 72], [1130 + shift, hz - 34], [950 + shift, hz + 24], [828 + shift, hz + 96], [888 + shift, PANEL_Y + 6]], wallGradR);
  // Strata bands raked across the near walls, wavy like real rock layers.
  ctx.save();
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 12; i++) {
    ctx.strokeStyle = P.strata[i % P.strata.length];
    ctx.lineWidth = 2.5 + (i % 3) * 3;
    const y = hz - 52 + i * 16;
    const wob = (hashNoise(i * 7.9) - 0.5) * 10;
    ctx.beginPath();
    ctx.moveTo(-10, y + 34); ctx.quadraticCurveTo(150 + shift, y + 8 + wob, 300 + shift, y - 6);
    ctx.quadraticCurveTo(380 + shift, y + 20 - wob, 452 + shift, y + 52); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(W + 10, y + 30); ctx.quadraticCurveTo(1130 + shift, y + 6 - wob, 980 + shift, y - 8);
    ctx.quadraticCurveTo(900 + shift, y + 20 + wob, 828 + shift, y + 52); ctx.stroke();
  }
  ctx.restore();
  // Rock texture: vertical fracture strokes + shadow gullies on near walls.
  for (let i = 0; i < 44; i++) {
    const side = i % 2 ? 1 : -1;
    const fx = side < 0
      ? 30 + hashNoise(i * 3.3) * 380 + shift * hashNoise(i * 5.7)
      : W - 30 - hashNoise(i * 3.3) * 380 + shift * hashNoise(i * 5.7);
    const fy = hz - 30 + hashNoise(i * 8.9) * 130;
    const fl = 12 + hashNoise(i * 6.1) * 42;
    ctx.strokeStyle = i % 3 ? 'rgba(46,14,16,0.30)' : 'rgba(255,208,152,0.32)';
    ctx.lineWidth = 1.6 + hashNoise(i * 2.2) * 2.2;
    ctx.beginPath(); ctx.moveTo(fx, fy);
    ctx.lineTo(fx + side * (4 + hashNoise(i * 4.4) * 10), fy + fl); ctx.stroke();
  }
  for (const side of [-1, 1]) {
    const gx = side < 0 ? 210 + shift : W - 210 + shift;
    poly(ctx, [[gx, hz - 44], [gx + side * 54, hz - 30], [gx + side * 96, PANEL_Y + 6], [gx + side * 8, PANEL_Y + 6]],
      'rgba(40,10,20,0.18)');
    // Rim light on the near wall crest.
    ctx.strokeStyle = 'rgba(255,214,152,0.65)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    if (side < 0) { ctx.moveTo(-10, hz - 62); ctx.lineTo(150 + shift, hz - 30); ctx.lineTo(330 + shift, hz + 26); }
    else { ctx.moveTo(W + 10, hz - 68); ctx.lineTo(1130 + shift, hz - 34); ctx.lineTo(950 + shift, hz + 24); }
    ctx.stroke();
  }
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
  // Turquoise river winding down the LEFT side of the canyon floor, well
  // clear of the nose, ring and runway: a tapered ribbon with sandy banks,
  // deep centre and rapids sparkle scrolling with distance.
  const sway = Math.sin(s.dist * 0.0016) * 14;
  const riverPts = [];
  for (let i = 0; i <= 20; i++) {
    const tt = i / 20;
    riverPts.push({
      x: 498 - tt * 190 + Math.sin(tt * 5.2 + sway * 0.04) * (10 + tt * 38) + shift * tt * 0.7,
      y: hz + 10 + tt * (PANEL_Y + 10 - hz),
      w: 4.5 + tt * tt * 23,
    });
  }
  const ribbon = (scale, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    riverPts.forEach((p, i) => { const px2 = p.x - p.w * scale; i ? ctx.lineTo(px2, p.y) : ctx.moveTo(px2, p.y); });
    [...riverPts].reverse().forEach((p) => ctx.lineTo(p.x + p.w * scale, p.y));
    ctx.closePath(); ctx.fill();
  };
  ribbon(1.55, 'rgba(240,200,140,0.50)'); // sandy bank
  ribbon(1.0, P.riverDeep);
  ribbon(0.58, P.river);
  // Sun glints + rapids dashes along the current.
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const tt = ((i / 12) + (s.dist % 700) / 700) % 1;
    const p = riverPts[Math.min(20, Math.floor(tt * 21))];
    ctx.beginPath();
    ctx.moveTo(p.x - p.w * 0.55, p.y); ctx.lineTo(p.x + p.w * 0.4, p.y - 2); ctx.stroke();
  }
  // Cottonwood dots along the banks.
  for (let i = 0; i < 9; i++) {
    const p = riverPts[3 + i * 2];
    const side = i % 2 ? 1 : -1;
    ctx.fillStyle = 'rgba(47,107,79,0.9)';
    ctx.beginPath();
    ctx.ellipse(p.x + side * (p.w + 7), p.y - 3, 5 + p.w * 0.35, 4 + p.w * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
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
  const baseX = 938 + shift, baseY = hz + 80;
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
  const houses = [[0, 0, 62, 35], [68, 7, 50, 28], [128, -2, 66, 39], [30, -30, 46, 26], [94, -34, 53, 30], [160, 9, 48, 26], [-40, 12, 44, 24]];
  houses.forEach(([hx, hy, hw, hh], i) => {
    ctx.fillStyle = ['#d99a5f', '#c9834c', '#e5ac6d'][i % 3];
    ctx.fillRect(baseX + hx, baseY + hy - hh, hw, hh);
    ctx.fillStyle = 'rgba(90,40,24,0.55)';
    ctx.fillRect(baseX + hx, baseY + hy - hh, hw, 6);
    ctx.strokeStyle = 'rgba(70,34,20,0.65)'; ctx.lineWidth = 1.6;
    ctx.strokeRect(baseX + hx, baseY + hy - hh, hw, hh);
    for (let wy = 0; wy < 2; wy++) for (let wx = 0; wx < 3; wx++) {
      const lit = hashNoise(i * 31 + wx * 7 + wy * 13) > 0.3;
      ctx.fillStyle = lit ? '#ffd98a' : '#5e3423';
      ctx.fillRect(baseX + hx + 8 + wx * (hw / 3.2), baseY + hy - hh + 11 + wy * 13, 7, 9);
    }
  });
  ctx.fillStyle = '#e8b878'; ctx.fillRect(baseX + 158, baseY - 52, 26, 52);
  poly(ctx, [[baseX + 154, baseY - 52], [baseX + 171, baseY - 76], [baseX + 188, baseY - 52]], '#7a3b2a');
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(baseX + 166, baseY - 44, 9, 15);
  glowDot(ctx, baseX + 90, baseY - 16, 92, 'rgba(255,190,100,0.20)');
}

function train(ctx, s, hz) {
  const shift = clamp(-s.x * 1.1, -55, 55);
  const y = hz + 34;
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
    const cyp = y - 29 - (cxp - shift) * 0.03;
    if (cxp < -70 || cxp > 500) return;
    ctx.fillStyle = color;
    ctx.fillRect(cxp, cyp, 50, 23);
    ctx.fillStyle = 'rgba(255,230,190,0.85)';
    for (let wx = 0; wx < 4; wx++) ctx.fillRect(cxp + 6 + wx * 12, cyp + 6, 7, 7);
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
  // Dirt strip converging dead ahead. On final approach the strip is
  // framed large (near edge sweeping to the panel, threshold under the
  // target ring) so ring-above-threshold reads at a glance; the framing
  // fades in only inside the approach window and out again when close,
  // where true projection takes over for the landing.
  const strip = s.course.strip;
  const near = project(s, strip.dist, 0), far = project(s, strip.dist + strip.length, 0);
  if (far.rel > -400) {
    const frame = clamp((3500 - near.rel) / 900, 0, 1) * clamp((near.rel - 420) / 1500, 0, 1);
    const cxN = lerp(near.x, W / 2, frame * 0.75), cxF = lerp(far.x, W / 2, frame * 0.75);
    const yN = lerp(near.y, PANEL_Y + 12, frame * 0.96);
    const yF = lerp(far.y, PANEL_Y - 90, frame);
    const wN = lerp(38 * 10.5 * near.c, 224, frame);
    const wF = lerp(38 * 10.5 * far.c, 82, frame);
    const at = (f) => ({ // point along the strip, f=0 threshold(far) .. 1 near
      x: lerp(cxF, cxN, f), y: lerp(yF, yN, f), w: lerp(wF, wN, f),
    });
    // Pale graded dirt, clearly lighter than the canyon floor around it.
    poly(ctx, [[cxN - wN, yN], [cxF - wF, yF], [cxF + wF, yF], [cxN + wN, yN]],
      grad(ctx, 0, yF, 0, yN, [[0, '#d9a05f'], [0.55, '#c98a4a'], [1, '#a96f38']]));
    // Dark outline, then bright cream edge lines converging.
    ctx.strokeStyle = 'rgba(58,30,16,0.9)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cxN - wN, yN); ctx.lineTo(cxF - wF, yF); ctx.lineTo(cxF + wF, yF); ctx.lineTo(cxN + wN, yN);
    ctx.stroke();
    ctx.strokeStyle = '#fff3d8'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(cxN - wN + 5, yN); ctx.lineTo(cxF - wF + 3, yF); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cxN + wN - 5, yN); ctx.lineTo(cxF + wF - 3, yF); ctx.stroke();
    // Twin tyre tracks worn into the dirt.
    ctx.strokeStyle = 'rgba(90,50,24,0.55)'; ctx.lineWidth = 4;
    for (const off of [-0.34, 0.34]) {
      ctx.beginPath();
      ctx.moveTo(cxN + off * wN, yN); ctx.lineTo(cxF + off * wF, yF); ctx.stroke();
    }
    // Threshold stripes across the far edge, under the ring.
    ctx.fillStyle = '#fff8e6';
    for (let i = -2; i <= 2; i++) {
      const bx = cxF + i * wF * 0.38;
      poly(ctx, [[bx - wF * 0.09, yF + 15], [bx - wF * 0.07, yF + 2],
        [bx + wF * 0.07, yF + 2], [bx + wF * 0.09, yF + 15]], '#fff8e6');
    }
    // Centreline dashes growing toward the viewer.
    for (let i = 0; i < 6; i++) {
      const f0 = 0.16 + i * 0.15, f1 = f0 + 0.075;
      const a = at(f0), b = at(f1);
      poly(ctx, [[a.x - 2.5 - f0 * 5, a.y], [a.x + 2.5 + f0 * 5, a.y],
        [b.x + 2.5 + f1 * 5, b.y], [b.x - 2.5 - f1 * 5, b.y]], '#fff8e6');
    }
    // Edge marker lights marching down both sides.
    for (let i = 0; i < 7; i++) {
      const p = at(i / 6);
      const r = 4 + (i / 6) * 9;
      glowDot(ctx, p.x - p.w - 7, p.y, r, 'rgba(255,196,90,0.95)');
      glowDot(ctx, p.x + p.w + 7, p.y, r, 'rgba(255,196,90,0.95)');
      ctx.fillStyle = '#fff3d8';
      ctx.beginPath(); ctx.arc(p.x - p.w - 7, p.y, 2 + (i / 6) * 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x + p.w + 7, p.y, 2 + (i / 6) * 2, 0, Math.PI * 2); ctx.fill();
    }
    // Windsock beside the threshold.
    const sockX = cxF + wF + 40, sockY = yF + 20;
    ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(sockX, sockY); ctx.lineTo(sockX, sockY - 30); ctx.stroke();
    poly(ctx, [[sockX, sockY - 30], [sockX + 20 + s.windNow * 0.8, sockY - 25],
      [sockX, sockY - 19]], '#ff7a3c');
  }
  // Glowing rescue target ring centred ahead ABOVE the strip threshold,
  // on its own dark ledge disc so it never merges with the nose or dirt.
  const drop = project(s, s.course.drop.dist, s.course.drop.x);
  if (drop.rel > -300 && s.dropScore == null) {
    const lift = 60 * clamp((1750 - drop.rel) / 700, 0, 1) * clamp((drop.rel - 120) / 500, 0, 1);
    const ringX = lerp(drop.x, W / 2, lift / 60 * 0.8 || 0);
    const ringY = drop.y - lift;
    const rx = Math.min(300 * drop.c, 104), ry = Math.min(66 * drop.c, 21);
    // Ledge disc + soft shadow separating ring from floor and threshold.
    ctx.fillStyle = 'rgba(52,22,16,0.38)';
    ctx.beginPath(); ctx.ellipse(ringX, ringY + ry * 0.62, rx * 1.1, ry * 1.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(214,146,84,0.36)';
    ctx.beginPath(); ctx.ellipse(ringX, ringY + ry * 0.3, rx * 1.05, ry * 0.98, 0, 0, Math.PI * 2); ctx.fill();
    glowDot(ctx, ringX, ringY, rx * 1.3, 'rgba(255,170,60,0.34)');
    // Dark under-strokes first: the rings read as painted markers, not scribbles.
    for (const [scale, color, lw] of [[1, '#ffd23f', 7], [0.64, '#ff9a3c', 6], [0.32, '#fff3cf', 5]]) {
      ctx.strokeStyle = 'rgba(58,28,12,0.85)';
      ctx.lineWidth = Math.max(3, lw * drop.c + 3.5);
      ctx.beginPath(); ctx.ellipse(ringX, ringY, rx * scale, ry * scale, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2, lw * drop.c + 1.5);
      ctx.beginPath(); ctx.ellipse(ringX, ringY, rx * scale, ry * scale, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // Cardinal ticks + centre bullseye.
    ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      ctx.beginPath();
      ctx.moveTo(ringX + dx * rx * 1.02, ringY + dy * ry * 1.02);
      ctx.lineTo(ringX + dx * rx * 1.18, ringY + dy * ry * 1.35);
      ctx.stroke();
    }
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath(); ctx.ellipse(ringX, ringY, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.ellipse(ringX, ringY, 4, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    // Marker flags at the ring's flanks.
    for (const side of [-1, 1]) {
      const fx2 = ringX + side * rx * 1.12, fy2 = ringY + ry * 0.5;
      ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(fx2, fy2); ctx.lineTo(fx2, fy2 - 24); ctx.stroke();
      poly(ctx, [[fx2, fy2 - 24], [fx2 + side * 17, fy2 - 19], [fx2, fy2 - 13]], '#ff5a4e');
    }
    // Flare smoke column rising off the ledge beside the ring.
    const fx = ringX + rx * 1.22, fy = ringY - ry * 0.2;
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
    const hx = ringX + rx * 0.78, hy = ringY - ry * 0.75, hs = 16 * drop.c + 5;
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
