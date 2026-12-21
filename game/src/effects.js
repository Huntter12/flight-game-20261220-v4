// Lightweight particles: gate bursts, dust kicked off the strip, scrape sparks.
const particles = [];
export function burst(x, y, color, n = 26, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
    const v = speed * (0.35 + Math.random() * 0.85);
    particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
      life: 0.9 + Math.random() * 0.5, age: 0, color, r: 2 + Math.random() * 3.4,
    });
  }
}
export function dustPuff(x, y, n = 18) {
  for (let i = 0; i < n; i++) {
    particles.push({
      x: x + (Math.random() - 0.5) * 160, y: y + Math.random() * 10,
      vx: (Math.random() - 0.5) * 190, vy: -20 - Math.random() * 55,
      life: 1.3 + Math.random(), age: 0, color: 'rgba(238,196,150,0.8)', r: 5 + Math.random() * 11,
    });
  }
}
export function updateEffects(ctx, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    if (p.age >= p.life) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 130 * dt; p.vx *= (1 - dt * 1.4);
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
export function clearEffects() { particles.length = 0; }
