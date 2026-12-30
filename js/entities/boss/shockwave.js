// Nuijan iskusta leviävä shokkiaalto. Pelaaja väistää sen hyppäämällä.
import * as THREE from 'three';
import { CFG } from '../../config.js';
import { player } from '../player.js';

const WAVE = CFG.boss.shockwave;
const SEGMENTS = 48;

let ring;
let radius = 0;
let isActive = false;
let hasHit = false;
let centerX = 0;
let centerZ = 0;

export function initShockwave(scene) {
  const material = new THREE.MeshBasicMaterial({
    color: 0x8fe8ff,
    transparent: true,
    opacity: 0.85,
    fog: false,
  });
  ring = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, SEGMENTS);
  ring.frustumCulled = false;
  ring.visible = false;
  scene.add(ring);
}

export function startShockwave(x, z) {
  centerX = x;
  centerZ = z;
  radius = 1.5;
  isActive = true;
  hasHit = false;
  ring.visible = true;
}

export function stopShockwave() {
  isActive = false;
  ring.visible = false;
}

const matrix = new THREE.Matrix4();
const turn = new THREE.Quaternion();
const up = new THREE.Vector3(0, 1, 0);
const place = new THREE.Vector3();
const size = new THREE.Vector3();

// onHit(dx, dz) kutsutaan, kun aalto osuu maassa olevaan pelaajaan
export function updateShockwave(dt, onHit) {
  if (!isActive) return;
  radius += WAVE.speed * dt;
  if (radius > WAVE.range) {
    stopShockwave();
    return;
  }
  const height = 0.9 * (1 - radius / WAVE.range) + 0.25;
  const width = (radius * Math.PI * 2) / SEGMENTS;
  for (let i = 0; i < SEGMENTS; i++) {
    const angle = (i / SEGMENTS) * Math.PI * 2;
    const wobble = 0.75 + ((i * 7) % 5) * 0.12;
    place.set(centerX + Math.cos(angle) * radius, 0, centerZ + Math.sin(angle) * radius);
    turn.setFromAxisAngle(up, -angle);
    matrix.compose(place, turn, size.set(0.5, height * 2 * wobble, width * 0.9));
    ring.setMatrixAt(i, matrix);
  }
  ring.instanceMatrix.needsUpdate = true;

  const dx = player.x - centerX;
  const dz = player.z - centerZ;
  const distance = Math.hypot(dx, dz) || 1;
  const isPassing = Math.abs(distance - radius) < 0.7;
  if (!hasHit && isPassing && player.y < WAVE.height) {
    hasHit = true;
    onHit(dx / distance, dz / distance);
  }
}
