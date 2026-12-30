// Pelaajan katse: suunta ja mihin se osuu.
import { CFG } from '../config.js';
import { input } from '../core/input.js';
import { raycast } from '../core/physics.js';
import { player } from './player.js';

export const look = { x: 0, y: 0, z: -1 };

export function updateLook() {
  const flat = Math.cos(input.pitch);
  look.x = -Math.sin(input.yaw) * flat;
  look.y = Math.sin(input.pitch);
  look.z = -Math.cos(input.yaw) * flat;
}

export const eyeHeight = () => player.y + CFG.player.eye;

// Mihin tähtäin osuu? Palauttaa physics.js:n osumaolion (t = etäisyys, box = laatikko tai null).
export function aimRay(range) {
  return raycast(player.x, eyeHeight(), player.z, look.x, look.y, look.z, range);
}
