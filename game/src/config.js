// DUSTLINE global constants: canvas geometry, palette and flight limits.
export const W = 1280;
export const H = 480;
export const PANEL_Y = 330;
export const HORIZON_Y = 202;
export const LIMITS = {
  minSpeed: 38, maxSpeed: 168, stallSpeed: 56, cruiseSpeed: 104,
  maxAlt: 4200, canyonHalfWidth: 92, courseUnit: 1,
};
export const PALETTE = {
  skyTop: '#3b2a63', skyMid: '#a03d63', skyLow: '#e8703a', sun: '#ffd98a',
  mesaFar: '#7a3b5e', mesaMid: '#9c463f', mesaNear: '#b8552f', rockDark: '#6e2f26',
  strata: ['#c96a3b', '#a84a34', '#e08a4c', '#8c3a3a', '#d97742'],
  river: '#2ec4b6', riverDeep: '#178f96', sand: '#e0a35c', dirt: '#c47b3f',
  panel: '#241612', panelEdge: '#4a2c1c', amber: '#ffb347', cream: '#ffe8c2',
  ink: '#2a160d', good: '#7ee08a', warn: '#ffd23f', bad: '#ff5a4e', cyan: '#7ef0e2',
};
export const KEYS_HELP = [
  ['W / Up', 'climb'], ['S / Down', 'descend'], ['A D / Left Right', 'bank and turn'],
  ['E / Q', 'throttle up / down'], ['Space', 'drop rescue kit'], ['F', 'flaps'],
  ['G', 'landing gear'], ['C', 'cockpit / chase camera'], ['T', 'gate assist'],
  ['P', 'pause'], ['H', 'help'], ['M', 'mute'], ['R', 'restart sortie'],
];
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function fmt(n, pad = 0) {
  const s = String(Math.round(n));
  return pad ? s.padStart(pad, '0') : s;
}
