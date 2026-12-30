// Koukun köysi ja koura.
import * as THREE from 'three';
import { cube } from '../core/shapes.js';
import { ropeStart } from '../entities/weapon-model.js';

const THICKNESS = 0.05;
const start = new THREE.Vector3();
const end = new THREE.Vector3();
let rope;
let claw;

export function initRope(scene) {
  const material = new THREE.MeshBasicMaterial({ color: 0xff8a3d });
  rope = new THREE.Mesh(createTaperedBox(), material);
  rope.frustumCulled = false;
  claw = new THREE.Mesh(cube, material);
  claw.scale.setScalar(0.22);
  scene.add(rope, claw);
}

// Laatikko, joka kapenee kättä kohti
function createTaperedBox() {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const points = geometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    if (points.getZ(i) < 0) points.setXY(i, points.getX(i) * 0.25, points.getY(i) * 0.25);
  }
  return geometry;
}

export function updateRope(camera, hook, isInGame) {
  const isVisible = isInGame && hook.on;
  rope.visible = isVisible;
  claw.visible = isVisible;
  if (!isVisible) return;
  camera.updateMatrixWorld();
  ropeStart(start).applyMatrix4(camera.matrixWorld);
  end.set(hook.x, hook.y, hook.z);
  rope.position.copy(start).lerp(end, 0.5);
  rope.scale.set(THICKNESS, THICKNESS, start.distanceTo(end));
  rope.lookAt(end);
  claw.position.copy(end);
}
