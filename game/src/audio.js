// Procedural WebAudio: engine drone, wind, gate chimes, drop whistle and thuds.
let ctx = null, engineOsc = null, engineGain = null, windGain = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 62;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  engineGain = ctx.createGain(); engineGain.gain.value = 0;
  engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
  engineOsc.start();
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer; noise.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass'; band.frequency.value = 700; band.Q.value = 0.6;
  windGain = ctx.createGain(); windGain.gain.value = 0;
  noise.connect(band).connect(windGain).connect(ctx.destination);
  noise.start();
}
export function setMuted(m) {
  muted = m;
  if (engineGain) engineGain.gain.value = 0;
  if (windGain) windGain.gain.value = 0;
}
export function updateEngine(throttle, speed, flying) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(48 + throttle * 74, t, 0.1);
  engineGain.gain.setTargetAtTime(flying ? 0.018 + throttle * 0.035 : 0, t, 0.15);
  windGain.gain.setTargetAtTime(flying ? Math.min(0.05, speed / 4200) : 0, t, 0.2);
}
function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + dur);
}
export const sfx = {
  gate: () => { tone(880, 0.16, 'sine', 0.14); setTimeout(() => tone(1318, 0.22, 'sine', 0.12), 70); },
  miss: () => tone(220, 0.25, 'triangle', 0.1, 160),
  drop: () => tone(1400, 0.7, 'sine', 0.07, 420),
  thud: () => tone(90, 0.35, 'sine', 0.22, 45),
  scrape: () => tone(180, 0.2, 'sawtooth', 0.08, 90),
  click: () => tone(660, 0.06, 'triangle', 0.08),
  buy: () => { tone(740, 0.1, 'triangle', 0.12); setTimeout(() => tone(1108, 0.16, 'triangle', 0.12), 80); },
  warn: () => tone(1046, 0.12, 'square', 0.05),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.13), i * 130)),
  lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.13), i * 170)),
};
