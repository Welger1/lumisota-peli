// Kalman arkku. Se nousee jään läpi, kun pomo on voitettu, ja sisällä on jääpuikkojousi.
import * as THREE from 'three';
import { sound } from '../core/audio.js';
import { addBox, cube, paint } from '../core/shapes.js';
import { level } from '../levels/active.js';
import { createBowMesh } from './bow-model.js';
import { burst } from './particles.js';
import { player } from './player.js';

const RISE_TIME = 1.8;

const root = new THREE.Group();
const lid = new THREE.Group();
let prize;
let beam;
let state = 'hidden'; // hidden, rising, ready, opening tai empty
let timer = 0;

export function initChest(scene) {
  const wood = paint(0x3f2a4e, 0.2);
  const ice = paint(0x7fd0f4, 0.4);
  const gold = paint(0xe8b64c, 0.4);
  const dark = paint(0x0c1018);
  addBox(root, wood, 0, 0.5, 0, 2.4, 1, 1.4);
  addBox(root, dark, 0, 0.98, 0, 2.1, 0.06, 1.1);
  for (const x of [-1.05, 0, 1.05]) addBox(root, gold, x, 0.5, 0, 0.18, 1.04, 1.46);
  addBox(root, ice, 0, 0.1, 0, 2.7, 0.26, 1.7);
  for (const [x, z] of [
    [-1.3, -0.7],
    [1.3, 0.7],
    [1.2, -0.8],
  ]) {
    addBox(root, ice, x, 0.5, z, 0.4, 1, 0.4);
  }
  // Kannen sarana on takareunassa
  lid.position.set(0, 1, -0.7);
  addBox(lid, wood, 0, 0.22, 0.7, 2.4, 0.44, 1.4);
  for (const x of [-1.05, 0, 1.05]) addBox(lid, gold, x, 0.24, 0.7, 0.18, 0.5, 1.46);
  addBox(lid, gold, 0, 0.04, 1.44, 0.4, 0.4, 0.1);
  root.add(lid);

  prize = createBowMesh();
  prize.scale.setScalar(2.6);
  prize.rotation.z = 0.5;
  root.add(prize);
  const light = new THREE.MeshBasicMaterial({
    color: 0x7fe8ff,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    fog: false,
  });
  beam = new THREE.Mesh(cube, light);
  beam.scale.set(1.1, 30, 1.1);
  beam.position.y = 15;
  root.add(beam);
  root.visible = false;
  scene.add(root);
}

export function hideChest() {
  state = 'hidden';
  root.visible = false;
}

export function raiseChest() {
  const { x, z } = level.boss.chest;
  root.position.set(x, -2.4, z);
  root.visible = true;
  prize.visible = false;
  beam.visible = true;
  lid.rotation.x = 0;
  state = 'rising';
  timer = 0;
  sound.iceBreak();
  burst(x, 0.3, z, 60, 7, 0.3);
}

// onOpen kutsutaan, kun jousi on noussut arkusta
export function updateChest(dt, time, onOpen) {
  if (state === 'hidden' || state === 'empty') return;
  timer += dt;
  if (state === 'rising') {
    root.position.y = Math.min(0, -2.4 + (timer / RISE_TIME) * 2.4);
    if (timer >= RISE_TIME) state = 'ready';
    return;
  }
  const { x, z } = level.boss.chest;
  if (state === 'ready' && Math.hypot(player.x - x, player.z - z) < 3.4) {
    state = 'opening';
    timer = 0;
    prize.visible = true;
    sound.chest();
  }
  if (state !== 'opening') return;
  const share = Math.min(1, timer / 1.6);
  lid.rotation.x = -share * 1.9;
  prize.position.y = 0.8 + share * 1.7;
  prize.rotation.y = time * 1.6;
  if (timer < 2.4) return;
  state = 'empty';
  prize.visible = false;
  beam.visible = false;
  onOpen();
}
