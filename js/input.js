// Näppäimet, hiiri ja hiiren lukitus.
export const input = { x: 0, z: 0, run: false, jump: 0, giant: false, tap: false, fire: false, hook: false, yaw: 0, pitch: 0, sens: 1, locked: false, free: false };
const down = new Set();
const KEYS = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Space: 1, ShiftLeft: 1, ShiftRight: 1, KeyE: 1 };
let mouseHook = false, edge = 0;

function refresh() {
  const on = (...k) => k.some(c => down.has(c)) ? 1 : 0;
  input.x = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft');
  input.z = on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp');
  input.run = !!on('ShiftLeft', 'ShiftRight');
  input.hook = mouseHook || !!on('KeyE');
}
export function releaseAll() { down.clear(); mouseHook = false; input.fire = input.giant = input.tap = false; input.jump = 0; edge = 0; refresh(); }

export function initInput(canvas, { active, onPause, onMute, onEnter, onFree }) {
  addEventListener('keydown', e => {
    if (e.code === 'KeyM' && !e.repeat) onMute();
    if (e.code === 'Escape' && input.free) return onPause();
    if (e.code === 'Enter' && e.target.id !== 'play') return onEnter();
    if (active() && e.code === 'KeyQ' && !e.repeat) input.giant = true;
    if (!active() || !KEYS[e.code]) return;
    e.preventDefault();
    if (e.code === 'Space' && !e.repeat) input.jump = 0.14; // hyppy muistetaan hetken
    down.add(e.code); refresh();
  });
  addEventListener('keyup', e => { down.delete(e.code); refresh(); });
  addEventListener('blur', () => { releaseAll(); if (active()) onPause(); });
  document.addEventListener('visibilitychange', () => document.hidden && active() && onPause());

  addEventListener('mousemove', e => {
    if (!active() || !(input.locked || input.free)) return;
    if (input.free) { const u = e.clientX / innerWidth; edge = u < 0.12 ? 1 : u > 0.88 ? -1 : 0; }
    if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; // selaimen virhepiikit pois
    const k = 0.0021 * input.sens;
    input.yaw -= e.movementX * k;
    input.pitch = Math.max(-1.5, Math.min(1.5, input.pitch - e.movementY * k));
  });
  addEventListener('mousedown', e => {
    if (!active()) return;
    if (e.button === 0) input.fire = input.tap = true; // tap: nopeakin napautus laukaisee
    if (e.button === 2) { mouseHook = true; refresh(); }
  });
  addEventListener('mouseup', e => {
    if (e.button === 0) input.fire = false;
    if (e.button === 2) { mouseHook = false; refresh(); }
  });
  addEventListener('contextmenu', e => e.preventDefault());

  document.addEventListener('pointerlockchange', () => {
    const was = input.locked; input.locked = document.pointerLockElement === canvas;
    if (input.locked) input.free = false;
    else if (was) { lastUnlock = performance.now(); if (active()) onPause(); }
  });
  input.onFree = onFree;
}

// Selain estää uuden lukituksen noin sekunniksi Esc-näppäimen jälkeen, joten yritetään uudelleen.
let lastUnlock = -1e9;
export async function lockMouse(canvas, tries = 0) {
  if (document.pointerLockElement === canvas) return;
  try {
    if (!canvas.requestPointerLock) throw 0;
    await canvas.requestPointerLock();
  } catch {
    if (tries < 4 && performance.now() - lastUnlock < 3000) return setTimeout(() => lockMouse(canvas, tries + 1), 450);
    input.free = true; input.onFree(); // lukitus ei onnistu: ohjataan ilman sitä
  }
}
export function updateInput(dt) { if (input.free && edge) input.yaw += edge * 2.2 * dt; if (input.jump > 0) input.jump -= dt; }
