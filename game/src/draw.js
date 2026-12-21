// Small canvas drawing helpers shared by every renderer.
export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [t, c] of stops) g.addColorStop(t, c);
  return g;
}
export function text(ctx, str, x, y, size, color, align = 'left', weight = 700, font = 'Georgia, serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
export function mono(ctx, str, x, y, size, color, align = 'left', weight = 700) {
  text(ctx, str, x, y, size, color, align, weight, 'ui-monospace, Menlo, Consolas, monospace');
}
export function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
export function glowDot(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
export function shadowText(ctx, str, x, y, size, color, align = 'left', weight = 800) {
  ctx.save();
  ctx.shadowColor = 'rgba(20,5,0,0.85)';
  ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  text(ctx, str, x, y, size, color, align, weight);
  ctx.restore();
}
