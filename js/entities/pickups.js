// Kerättävät esineet: glögi antaa elämän ja jättilumipallo ladataan Q-näppäimelle.
import * as THREE from 'three';
import { CFG } from '../config.js';
import { raycast } from '../core/physics.js';
import { addBox, cube, paint } from '../core/shapes.js';
import { level } from '../levels/active.js';
import { player } from './player.js';

const PICKUP = CFG.pickups;
const FIRST_DELAY = 4;
const MIN_PLAYER_DISTANCE = 10;
const KINDS = ['giant', 'mug']; // ilmestyvät vuorotellen
const BEAM_COLORS = { giant: 0x6fc8ff, mug: 0xff7a4a };

export const pickups = [];
let timer = 0;
let spawnCount = 0;

export function initPickups(scene) {
  for (let i = 0; i < PICKUP.atOnce; i++) {
    const root = new THREE.Group();
    const spinner = new THREE.Group();
    const models = { mug: createMug(), giant: createGiantBall() };
    const beam = createBeam();
    spinner.add(models.mug, models.giant);
    root.add(spinner, beam);
    scene.add(root);
    pickups.push({
      active: false,
      kind: 'mug',
      spot: null,
      x: 0,
      y: 0,
      z: 0,
      root,
      spinner,
      models,
      beam,
    });
  }
}

function createMug() {
  const mug = new THREE.Group();
  const red = paint(0xc8322b, 0.45);
  const drink = paint(0x7a1236, 0.8);
  const stripe = paint(0xffffff, 0.3);
  addBox(mug, red, 0, 0, 0, 0.6, 0.7, 0.6);
  addBox(mug, drink, 0, 0.36, 0, 0.46, 0.06, 0.46);
  addBox(mug, stripe, 0, 0.02, 0, 0.62, 0.14, 0.62);
  // Kahva
  addBox(mug, red, 0.42, 0.12, 0, 0.24, 0.1, 0.14);
  addBox(mug, red, 0.42, -0.16, 0, 0.24, 0.1, 0.14);
  addBox(mug, red, 0.52, -0.02, 0, 0.1, 0.36, 0.14);
  return mug;
}

function createGiantBall() {
  const ball = new THREE.Group();
  const ice = paint(0x7fd0ff, 0.45);
  addBox(ball, paint(0xffffff, 0.3), 0, 0, 0, 0.8, 0.8, 0.8);
  addBox(ball, ice, 0, 0, 0, 0.98, 0.3, 0.98);
  addBox(ball, ice, 0, 0, 0, 0.3, 0.98, 0.3);
  return ball;
}

// Valopylväs näyttää esineen paikan kauas
function createBeam() {
  const material = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
    fog: false,
  });
  const beam = new THREE.Mesh(cube, material);
  beam.scale.set(0.5, 26, 0.5);
  beam.position.y = 13;
  return beam;
}

export function resetPickups() {
  timer = FIRST_DELAY;
  spawnCount = 0;
  for (const pickup of pickups) {
    pickup.spot = null;
    remove(pickup);
  }
}

function remove(pickup) {
  pickup.active = false;
  pickup.root.visible = false;
}

function spawn(pickup) {
  const spot = pickSpot(pickup);
  const floor = spot.from - raycast(spot.x, spot.from, spot.z, 0, -1, 0, 40).t;
  const kind = KINDS[spawnCount++ % KINDS.length];
  Object.assign(pickup, { active: true, kind, spot, x: spot.x, y: floor, z: spot.z });
  for (const [name, model] of Object.entries(pickup.models)) model.visible = name === kind;
  pickup.beam.material.color.set(BEAM_COLORS[kind]);
  pickup.root.position.set(spot.x, floor, spot.z);
  pickup.root.visible = true;
}

// Mieluiten eri paikka kuin muilla, eikä aivan pelaajan vieressä
function pickSpot(pickup) {
  let spot;
  for (let attempt = 0; attempt < 30; attempt++) {
    spot = level.pickups[Math.floor(Math.random() * level.pickups.length)];
    const isRepeat = spot === pickup.spot;
    const isTaken = pickups.some((p) => p.active && p.spot === spot);
    const isTooClose = Math.hypot(spot.x - player.x, spot.z - player.z) < MIN_PLAYER_DISTANCE;
    if (!isRepeat && !isTaken && !isTooClose) break;
  }
  return spot;
}

// Kun kattokruunu putoaa, sen päällä ollut esine laskeutuu alas
export function settlePickups(x, z, radius) {
  for (const pickup of pickups) {
    if (!pickup.active || Math.hypot(pickup.x - x, pickup.z - z) > radius) continue;
    const from = pickup.y + 1;
    pickup.y = from - raycast(pickup.x, from, pickup.z, 0, -1, 0, 40).t;
    pickup.root.position.y = pickup.y;
  }
}

export function updatePickups(dt, time, onPick) {
  timer -= dt;
  if (timer <= 0) {
    timer = PICKUP.every;
    const free = pickups.find((p) => !p.active);
    if (free) spawn(free);
  }
  for (const pickup of pickups) {
    if (!pickup.active) continue;
    pickup.spinner.rotation.y = time * 1.8;
    pickup.spinner.position.y = 0.95 + Math.sin(time * 2.5) * 0.12;
    if (isTouching(pickup)) {
      remove(pickup);
      onPick(pickup.kind);
    }
  }
}

function isTouching(pickup) {
  const side = Math.hypot(player.x - pickup.x, player.z - pickup.z);
  const heightGap = Math.abs(player.y + 0.8 - (pickup.y + 0.95));
  return side < PICKUP.radius && heightGap < 1.7;
}
