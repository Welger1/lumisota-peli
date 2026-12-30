// Näppäimistö, hiiri ja hiiren lukitus. Muu peli lukee vain input-oliota.
import { clamp } from './math.js';

export const input = {
  x: 0, // sivusuunta: -1 vasen, 1 oikea
  z: 0, // pituussuunta: -1 eteen, 1 taakse
  run: false,
  jump: 0, // sekunteja, jotka hyppypyyntö on vielä voimassa
  fire: false, // hiiren vasen on pohjassa
  tap: false, // hiirtä napautettiin, vaikka se ehti jo nousta
  giant: false,
  weapon: null, // pyydetty ase: launcher, bow tai swap
  hook: false,
  yaw: 0,
  pitch: 0,
  sensitivity: 1,
};

const LOOK_SPEED = 0.0021;
const MAX_PITCH = 1.5;
const JUMP_MEMORY = 0.14;
const EDGE = 0.12; // ruudun reuna, jossa katse kääntyy ilman hiiren lukitusta
const EDGE_TURN = 2.2;
const SPIKE = 400; // selain lähettää joskus virheellisen suuria liikkeitä

const LEFT = ['KeyA', 'ArrowLeft'];
const RIGHT = ['KeyD', 'ArrowRight'];
const FORWARD = ['KeyW', 'ArrowUp'];
const BACK = ['KeyS', 'ArrowDown'];
const RUN = ['ShiftLeft', 'ShiftRight'];
const HOOK = ['KeyE'];
const JUMP = ['Space'];
const SKIP = ['Space', 'Enter'];
const WEAPON_KEYS = { Digit1: 'launcher', Digit2: 'bow' };
const HELD_KEYS = new Set([...LEFT, ...RIGHT, ...FORWARD, ...BACK, ...RUN, ...HOOK, ...JUMP]);

const keysDown = new Set();
let hookButton = false;
let edgeTurn = 0;
let isLocked = false;
let isUnlockedMode = false; // selain ei lukinnut hiirtä, ohjataan ilman sitä
let lastUnlock = -Infinity;
let handlers = null;
let canvas = null;

const isDown = (keys) => keys.some((key) => keysDown.has(key));

function refresh() {
  input.x = Number(isDown(RIGHT)) - Number(isDown(LEFT));
  input.z = Number(isDown(BACK)) - Number(isDown(FORWARD));
  input.run = isDown(RUN);
  input.hook = hookButton || isDown(HOOK);
}

export function releaseAll() {
  keysDown.clear();
  hookButton = false;
  edgeTurn = 0;
  input.fire = false;
  input.tap = false;
  input.giant = false;
  input.weapon = null;
  input.jump = 0;
  refresh();
}

export function updateInput(dt) {
  if (isUnlockedMode && edgeTurn) input.yaw += edgeTurn * EDGE_TURN * dt;
  if (input.jump > 0) input.jump -= dt;
}

// handlers: isActive, onPause, onStart, onMute, onUnlockedMode ja onSkip.
// onSkip palauttaa true, jos painallus ohitti välivideon.
export function initInput(gameCanvas, gameHandlers) {
  canvas = gameCanvas;
  handlers = gameHandlers;
  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', onKeyUp);
  addEventListener('mousemove', onMouseMove);
  addEventListener('mousedown', onMouseDown);
  addEventListener('mouseup', onMouseUp);
  addEventListener('wheel', () => handlers.isActive() && (input.weapon = 'swap'), {
    passive: true,
  });
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('blur', onLeave);
  document.addEventListener('visibilitychange', () => document.hidden && onLeave());
  document.addEventListener('pointerlockchange', onLockChange);
}

function onLeave() {
  releaseAll();
  if (handlers.isActive()) handlers.onPause();
}

function onKeyDown(e) {
  if (e.code === 'KeyM' && !e.repeat) handlers.onMute();
  if (SKIP.includes(e.code) && !e.repeat && handlers.onSkip()) return;
  if (e.code === 'Escape' && isUnlockedMode) return handlers.onPause();
  const isOnControl = e.target.closest?.('button, input, select');
  if (e.code === 'Enter' && !isOnControl) return handlers.onStart();
  if (handlers.isActive()) onGameKey(e);
}

function onGameKey(e) {
  if (e.code === 'KeyQ' && !e.repeat) input.giant = true;
  if (WEAPON_KEYS[e.code]) input.weapon = WEAPON_KEYS[e.code];
  if (!HELD_KEYS.has(e.code)) return;
  e.preventDefault();
  if (JUMP.includes(e.code) && !e.repeat) input.jump = JUMP_MEMORY;
  keysDown.add(e.code);
  refresh();
}

function onKeyUp(e) {
  keysDown.delete(e.code);
  refresh();
}

function onMouseMove(e) {
  if (!handlers.isActive() || !(isLocked || isUnlockedMode)) return;
  if (isUnlockedMode) {
    const share = e.clientX / innerWidth;
    edgeTurn = share < EDGE ? 1 : share > 1 - EDGE ? -1 : 0;
  }
  if (Math.abs(e.movementX) > SPIKE || Math.abs(e.movementY) > SPIKE) return;
  const speed = LOOK_SPEED * input.sensitivity;
  input.yaw -= e.movementX * speed;
  input.pitch = clamp(input.pitch - e.movementY * speed, -MAX_PITCH, MAX_PITCH);
}

function onMouseDown(e) {
  if (handlers.onSkip()) return;
  if (!handlers.isActive()) return;
  if (e.button === 0) {
    input.fire = true;
    input.tap = true;
  }
  if (e.button === 2) {
    hookButton = true;
    refresh();
  }
}

function onMouseUp(e) {
  if (e.button === 0) input.fire = false;
  if (e.button === 2) {
    hookButton = false;
    refresh();
  }
}

function onLockChange() {
  const wasLocked = isLocked;
  isLocked = document.pointerLockElement === canvas;
  if (isLocked) isUnlockedMode = false;
  else if (wasLocked) {
    lastUnlock = performance.now();
    if (handlers.isActive()) handlers.onPause();
  }
}

export const isMouseReady = () => isLocked || isUnlockedMode;

export function unlockMouse() {
  if (document.pointerLockElement) document.exitPointerLock();
}

// Selain estää uuden lukituksen noin sekunniksi Esc-näppäimen jälkeen, joten yritetään uudelleen
export async function lockMouse(attempt = 0) {
  if (document.pointerLockElement === canvas) return;
  try {
    if (!canvas.requestPointerLock) throw new Error('Hiiren lukitus puuttuu');
    await canvas.requestPointerLock();
  } catch {
    const isTooSoon = performance.now() - lastUnlock < 3000;
    if (isTooSoon && attempt < 4) {
      setTimeout(() => lockMouse(attempt + 1), 450);
      return;
    }
    isUnlockedMode = true;
    handlers.onUnlockedMode();
  }
}
