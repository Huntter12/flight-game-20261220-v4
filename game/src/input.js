// Keyboard, mouse and touch input, translated into pilot intents each frame.
export const held = new Set();
export const pressed = new Set();
let pointer = { x: 0, y: 0, down: false, clicked: null };

export function attachInput(canvas, onFirstGesture) {
  const norm = (e) => (e.key === ' ' ? 'space' : e.key.toLowerCase());
  window.addEventListener('keydown', (e) => {
    const k = norm(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'space'].includes(k)) e.preventDefault();
    if (!held.has(k)) pressed.add(k);
    held.add(k);
    if (onFirstGesture) onFirstGesture();
  });
  window.addEventListener('keyup', (e) => held.delete(norm(e)));
  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (cx - r.left) * (canvas.width / r.width), y: (cy - r.top) * (canvas.height / r.height) };
  };
  canvas.addEventListener('mousemove', (e) => { const p = toLocal(e); pointer.x = p.x; pointer.y = p.y; });
  canvas.addEventListener('mousedown', (e) => {
    const p = toLocal(e); pointer = { ...p, down: true, clicked: p };
    if (onFirstGesture) onFirstGesture();
  });
  window.addEventListener('mouseup', () => { pointer.down = false; });
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const p = toLocal(e); pointer = { ...p, down: true, clicked: p };
    if (onFirstGesture) onFirstGesture();
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const p = toLocal(e); pointer.x = p.x; pointer.y = p.y;
  }, { passive: false });
  canvas.addEventListener('touchend', () => { pointer.down = false; });
}
export function takePressed() {
  const out = new Set(pressed);
  pressed.clear();
  return out;
}
export function takeClick() {
  const c = pointer.clicked;
  pointer.clicked = null;
  return c;
}
export function pointerState() { return pointer; }
export function axis() {
  let pitch = 0, roll = 0, throttle = 0;
  if (held.has('w') || held.has('arrowup')) pitch += 1;
  if (held.has('s') || held.has('arrowdown')) pitch -= 1;
  if (held.has('a') || held.has('arrowleft')) roll -= 1;
  if (held.has('d') || held.has('arrowright')) roll += 1;
  if (held.has('e') || held.has('shift')) throttle += 1;
  if (held.has('q') || held.has('control')) throttle -= 1;
  return { pitch, roll, throttle };
}
