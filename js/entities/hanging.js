// Katosta roikkuvat esineet: kattokruunut ja jättimäiset jääpuikot.
// Kun ketjuun tai tyveen osuu tarpeeksi, esine putoaa ja murskaa kaiken alleen.
import { CFG } from '../config.js';
import { sound } from '../core/audio.js';
import { refreshNav } from '../core/nav.js';
import { addSolids, makeSolid, removeSolids } from '../core/physics.js';
import { level } from '../levels/active.js';
import { HANGING_PIECES } from '../levels/hanging-pieces.js';
import { LevelKit } from '../levels/kit.js';
import { hud } from '../ui/hud.js';
import { releaseHook } from './hook.js';
import { burst } from './particles.js';
import { settlePickups } from './pickups.js';
import { player } from './player.js';
import { addTargets, removeTargets } from './targets.js';
import { showWarning } from './warnings.js';

const HANG = CFG.hanging;
const GRAVITY = 22; // sama kuin pelaajalla, joten päällä seisova putoaa mukana

export const hangingItems = [];

// Kentän tiedoissa: hanging: [{ kind, x, y, z, radius, ceiling }]
export function placeHanging(world) {
  removeTargets(hangingItems.map((item) => item.weakSpot));
  hangingItems.length = 0;
  for (const settings of level.hanging ?? []) hangingItems.push(createItem(world, settings));
  addTargets(hangingItems.map((item) => item.weakSpot));
}

function createItem(world, settings) {
  const { kind, x, y, z, radius, ceiling } = settings;
  const pieces = HANGING_PIECES[kind];
  const wholeKit = new LevelKit({ hasGround: false });
  const wreckKit = new LevelKit({ hasGround: false });
  const floorKit = new LevelKit({ hasGround: false });
  pieces.whole(wholeKit, settings);
  pieces.wreck(wreckKit, settings);
  pieces.floor?.(floorKit, settings);

  const item = {
    ...settings,
    alive: true, // voiko siihen osua
    state: 'hanging', // hanging, falling, wreck tai returning
    damage: 0,
    fallen: 0,
    speed: 0,
    swing: 0,
    timer: 0,
    wavesLeft: 0,
    whole: world.createProp(wholeKit),
    wreck: world.createProp(wreckKit),
    floor: world.createProp(floorKit),
    wholeSolids: wholeKit.solids,
    wreckSolids: wreckKit.solids,
    takeHit: (target, ball) => hitItem(item, ball.look === 'arrow' ? HANG.strength : 1, ball),
  };
  for (const solid of item.wholeSolids) solid.prop = item;
  // Kattokruunun heikko kohta on ketju, ja jääpuikko katkeaa osumasta mihin tahansa
  const width = kind === 'icicle' ? radius * 0.85 : 0.45;
  const bottom = kind === 'icicle' ? y : y + 0.7;
  const box = makeSolid(x - width, bottom, z - width, x + width, ceiling, z + width);
  item.weakSpot = { ...box, owner: item, isHead: false };
  item.lightStrengths = item.whole.lights.map((light) => light.intensity);
  item.reach = radius + 0.7;
  addSolids(item.wholeSolids);
  item.wreck.root.visible = false;
  return item;
}

// Osuma heikkoon kohtaan
function hitItem(item, amount, ball) {
  if (item.state !== 'hanging') return;
  item.damage += amount;
  item.swing = 1;
  burst(ball?.x ?? item.x, ball?.y ?? item.weakSpot.y0 + 1, ball?.z ?? item.z, 14, 3);
  if (item.damage >= HANG.strength) {
    drop(item);
    return;
  }
  sound.creak();
  if (HANG.strength - item.damage === 1) hud.pop('Vielä yksi osuma!');
}

// Osuma muualle esineeseen vain heiluttaa sitä ja vihjaa oikeasta kohdasta
export function nudgeItem(item) {
  if (item.state !== 'hanging') return;
  if (item.swing < 0.3 && item.kind === 'chandelier') hud.pop('Tähtää ketjuun');
  item.swing = Math.max(item.swing, 0.5);
}

export function splashItems(x, y, z, radius) {
  for (const item of hangingItems) {
    const isNearLevel = y > item.y - radius && y < item.ceiling + 1;
    if (isNearLevel && Math.hypot(item.x - x, item.z - z) < radius + item.radius * 0.6) {
      hitItem(item, HANG.strength);
    }
  }
}

function drop(item) {
  item.state = 'falling';
  item.alive = false;
  item.fallen = 0;
  item.speed = 0;
  removeSolids(item.wholeSolids);
  const { hook } = player;
  const isHeld = Math.hypot(hook.x - item.x, hook.z - item.z) < item.reach && hook.y > item.y - 1;
  if (hook.on && isHeld) releaseHook();
  sound.creak();
  showWarning(item.x, 2.5, item.z, item.reach, Math.sqrt((2 * item.y) / GRAVITY));
}

// onCrash(item) kutsutaan, kun esine osuu lattiaan
export function updateHanging(dt, time, onCrash) {
  for (const item of hangingItems) {
    if (item.state === 'falling') fall(item, dt, onCrash);
    else if (item.state === 'returning') comeBack(item, dt);
    else if (item.state === 'wreck' && item.timer > 0) {
      item.timer -= dt;
      if (item.timer <= 0) startReturn(item);
    }
    sway(item, dt, time);
  }
}

function sway(item, dt, time) {
  item.swing = Math.max(0, item.swing - dt * 0.7);
  const { root } = item.whole;
  const angle = Math.sin(time * 7) * item.swing * 0.05;
  // Kierto ketjun yläpään ympäri
  root.rotation.z = angle;
  root.position.x = Math.sin(angle) * item.ceiling + item.x * (1 - Math.cos(angle));
  root.position.y = item.ceiling * (1 - Math.cos(angle)) - item.x * Math.sin(angle) - item.fallen;
}

function fall(item, dt, onCrash) {
  item.speed += GRAVITY * dt;
  item.fallen += item.speed * dt;
  if (item.y - item.fallen > 0.4) return;
  item.state = 'wreck';
  item.fallen = 0;
  item.whole.root.visible = false;
  item.floor.root.visible = false;
  for (const light of item.whole.lights) light.intensity = 0;
  item.wreck.root.visible = true;
  addSolids(item.wreckSolids);
  refreshNav(item.x, item.z, item.reach + 3);
  item.timer = level.boss ? HANG.returnSeconds : 0;
  item.wavesLeft = HANG.returnWaves;
  const { x, z, radius } = item;
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    burst(x + Math.cos(angle) * radius * 0.6, 0.6, z + Math.sin(angle) * radius * 0.6, 12, 6, 0.2);
  }
  settlePickups(x, z, item.reach);
  sound.crash();
  onCrash(item);
}

// Valo sammuu vain näkyvistä: valojen määrä pysyy samana, joten kuva ei nykäise
export function finishWaveForHanging() {
  for (const item of hangingItems) {
    if (item.state !== 'wreck' || item.timer > 0) continue;
    item.wavesLeft -= 1;
    if (item.wavesLeft <= 0) startReturn(item);
  }
}

function startReturn(item) {
  item.state = 'returning';
  item.wreck.root.visible = false;
  removeSolids(item.wreckSolids);
  refreshNav(item.x, item.z, item.reach + 3);
  item.whole.root.visible = true;
  item.fallen = -(item.ceiling - item.y);
}

// Uusi laskeutuu katosta paikalleen
function comeBack(item, dt) {
  item.fallen = Math.min(0, item.fallen + dt * 5);
  const share = 1 + item.fallen / (item.ceiling - item.y);
  item.whole.lights.forEach((light, i) => {
    light.intensity = item.lightStrengths[i] * share;
  });
  if (item.fallen < 0) return;
  item.state = 'hanging';
  item.alive = true;
  item.damage = 0;
  item.floor.root.visible = true;
  addSolids(item.wholeSolids);
}

// Uuden kierroksen alussa kaikki ovat taas ehjinä paikallaan
export function resetHanging() {
  for (const item of hangingItems) {
    if (item.state === 'wreck') removeSolids(item.wreckSolids);
    if (item.state !== 'hanging') addSolids(item.wholeSolids);
    if (item.state === 'wreck') refreshNav(item.x, item.z, item.reach + 3);
    item.state = 'hanging';
    item.alive = true;
    item.damage = 0;
    item.fallen = 0;
    item.swing = 0;
    item.whole.root.visible = true;
    item.floor.root.visible = true;
    item.wreck.root.visible = false;
    item.whole.lights.forEach((light, i) => {
      light.intensity = item.lightStrengths[i];
    });
  }
}
