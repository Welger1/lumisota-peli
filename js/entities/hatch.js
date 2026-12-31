// Lattialuukku toiseen kenttään ja sen avain.
// Kentän tiedoissa: exit: { kind: 'hatch', to, x, y, z, width, depth, key: { x, y, z },
// lockedHint, hint, goalWithKey }
import * as THREE from 'three';
import { sound } from '../core/audio.js';
import { addBox, cube, paint } from '../core/shapes.js';
import { level } from '../levels/active.js';
import { hud } from '../ui/hud.js';
import { player } from './player.js';

const OPENING_TIME = 1.3;
const HINT_INTERVAL = 4;

const root = new THREE.Group();
const lids = [];
const chains = new THREE.Group();
const key = new THREE.Group();
let keyBeam;
let hatchBeam;
let isKeyOut = false; // avain on ilmestynyt noudettavaksi
let hasKey = false;
let opened = 0;
let isOpening = false;
let hintTimer = 0;

export function initHatch(scene) {
  const wood = paint(0x4a3020, 0.12);
  const iron = paint(0x3b3f4c, 0.12);
  const gold = paint(0xf0c04c, 0.55);
  for (const side of [-1, 1]) {
    // Sarana on luukun ulkoreunassa, ja kansi on yhden metrin mittainen ennen venytystä
    const lid = new THREE.Group();
    addBox(lid, wood, -side * 0.5, 0.05, 0, 0.98, 0.1, 1);
    for (const z of [-0.32, 0.32]) addBox(lid, iron, -side * 0.5, 0.08, z, 1, 0.1, 0.09);
    lids.push({ side, lid });
    root.add(lid);
  }
  addBox(chains, iron, 0, 0.2, 0, 3, 0.12, 0.16).rotation.y = 0.5;
  addBox(chains, iron, 0, 0.22, 0, 3, 0.12, 0.16).rotation.y = -0.5;
  addBox(chains, gold, 0, 0.3, 0, 0.5, 0.26, 0.5);
  hatchBeam = createBeam(0x5fd8ff, 7);
  root.add(chains, hatchBeam);

  // Avain: rengas, varsi ja hampaat
  const model = new THREE.Group();
  for (const [x, y, w, h] of [
    [0, 0.56, 0.42, 0.12],
    [0, 0.22, 0.42, 0.12],
    [-0.17, 0.39, 0.12, 0.42],
    [0.17, 0.39, 0.12, 0.42],
    [0, -0.18, 0.12, 0.74],
    [0.14, -0.3, 0.2, 0.1],
    [0.17, -0.5, 0.26, 0.1],
  ]) {
    addBox(model, gold, x, y, 0, w, h, 0.12);
  }
  model.scale.setScalar(1.3);
  keyBeam = createBeam(0xffd86a, 16);
  key.add(model, keyBeam);
  key.userData.model = model;
  root.visible = false;
  key.visible = false;
  scene.add(root, key);
}

function createBeam(color, height) {
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    fog: false,
  });
  const beam = new THREE.Mesh(cube, material);
  beam.scale.set(0.5, height, 0.5);
  beam.position.y = height / 2;
  return beam;
}

const isHatchLevel = () => level.exit?.kind === 'hatch';

export function resetHatch() {
  isKeyOut = false;
  hasKey = false;
  isOpening = false;
  opened = 0;
  hintTimer = 0;
  const isHere = isHatchLevel();
  root.visible = isHere;
  key.visible = false;
  hud.key(false);
  if (!isHere) return;
  const { exit } = level;
  root.position.set(exit.x, exit.y, exit.z);
  key.position.set(exit.key.x, exit.key.y, exit.key.z);
  pose();
}

function pose() {
  const { width, depth } = level.exit;
  const eased = opened * opened * (3 - 2 * opened);
  chains.visible = !isOpening;
  hatchBeam.visible = isOpening;
  for (const { side, lid } of lids) {
    lid.scale.set(width / 2, 1, depth);
    lid.position.set((side * width) / 2, 0.03, 0);
    lid.rotation.z = -side * eased * 1.9;
  }
}

// Avain ilmestyy, kun aallot on voitettu. Palauttaa true, jos se ei ollut vielä esillä.
export function revealKey() {
  if (!isHatchLevel() || isKeyOut) return false;
  isKeyOut = true;
  key.visible = true;
  sound.key();
  return true;
}

// Palauttaa true, kun pelaaja astuu avoimeen luukkuun
export function updateHatch(dt, time) {
  if (!isHatchLevel()) return false;
  if (isKeyOut && !hasKey) updateKey(time);
  const { x, y, z } = level.exit;
  const distance = Math.hypot(player.x - x, player.z - z);
  if (distance < 1.9 && Math.abs(player.y - y) < 1.2) tryToOpen();
  hintTimer -= dt;
  if (isOpening && opened < 1) {
    opened = Math.min(1, opened + dt / OPENING_TIME);
    pose();
  }
  return opened === 1 && distance < 1.1 && player.y - y < 1;
}

function tryToOpen() {
  if (hasKey && !isOpening) {
    isOpening = true;
    sound.doors();
    hud.key(false);
  }
  if (hasKey || hintTimer > 0) return;
  hintTimer = HINT_INTERVAL;
  sound.creak();
  const { hint, lockedHint } = level.exit;
  hud.banner('Luukku on lukossa', isKeyOut ? hint : lockedHint);
}

function updateKey(time) {
  const { model } = key.userData;
  model.position.y = 1.15 + Math.sin(time * 2.4) * 0.12;
  model.rotation.y = time * 1.9;
  const { x, y, z } = level.exit.key;
  const isTouching = Math.hypot(player.x - x, player.z - z) < 1.5 && Math.abs(player.y - y) < 1.6;
  if (isTouching) takeKey();
}

export function takeKey() {
  if (!isHatchLevel() || hasKey) return;
  isKeyOut = true;
  hasKey = true;
  key.visible = false;
  sound.key();
  hud.key(true);
  hud.goal(level.exit.goalWithKey);
  hud.banner('Kellarin avain', 'Luukku on alttarin takana');
}
