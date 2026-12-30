// Varoitusrenkaat näyttävät, mihin kaaressa lentävä pallo putoaa.
import * as THREE from 'three';
import { raycast } from '../core/physics.js';

const COUNT = 14;
const rings = [];

export function initWarnings(scene) {
  const geometry = new THREE.RingGeometry(0.82, 1, 28).rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({
    color: 0xff5a2a,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    fog: false,
  });
  for (let i = 0; i < COUNT; i++) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.visible = false;
    scene.add(mesh);
    rings.push({ mesh, timeLeft: 0, duration: 1, size: 1 });
  }
}

export function clearWarnings() {
  for (const ring of rings) {
    ring.timeLeft = 0;
    ring.mesh.visible = false;
  }
}

// Rengas ilmestyy lähimmälle pinnalle pisteen (x, y, z) alapuolelle
export function showWarning(x, y, z, size, seconds) {
  const ring = rings.find((r) => r.timeLeft <= 0);
  const floor = raycast(x, y, z, 0, -1, 0, 30);
  if (!ring || !floor.box) return;
  ring.mesh.position.set(x, y - floor.t + 0.12, z);
  ring.mesh.visible = true;
  ring.size = size;
  ring.timeLeft = seconds;
  ring.duration = seconds;
}

export function updateWarnings(dt) {
  for (const ring of rings) {
    if (ring.timeLeft <= 0) continue;
    ring.timeLeft -= dt;
    const share = Math.max(0, ring.timeLeft / ring.duration);
    ring.mesh.visible = ring.timeLeft > 0;
    ring.mesh.scale.setScalar(ring.size * (1 + share * 0.6)); // kutistuu kohti osumahetkeä
  }
}
