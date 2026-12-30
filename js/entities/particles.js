// Lumipöly. Paikat varataan valmiiksi, joten pelin aikana ei synny roskaa muistiin.
import * as THREE from 'three';
import { spread } from '../core/math.js';
import { cube, InstancePool } from '../core/shapes.js';

const COUNT = 260;
const GRAVITY = 13;

const particles = Array.from({ length: COUNT }, () => ({
  life: 0,
  size: 0,
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
}));
let pool;
let next = 0;

export function snowMaterial() {
  return new THREE.MeshLambertMaterial({
    color: 0xffffff,
    emissive: 0x8fa6d8,
    emissiveIntensity: 0.35,
  });
}

export function initParticles(scene) {
  pool = new InstancePool(cube, snowMaterial(), COUNT);
  scene.add(pool.mesh);
}

export function clearParticles() {
  for (const p of particles) p.life = 0;
}

// Lumipöllähdys: count hiukkasta, power = lentovoima, size = hiukkasen koko
export function burst(x, y, z, count, power = 4, size = 0.11) {
  for (let i = 0; i < count; i++) {
    const p = particles[next];
    next = (next + 1) % COUNT;
    p.x = x;
    p.y = y;
    p.z = z;
    p.life = 0.5 + Math.random() * 0.5;
    p.size = size * (0.5 + Math.random());
    p.vx = spread(1) * power;
    p.vz = spread(1) * power;
    p.vy = Math.random() * power * 1.3;
  }
}

// (eyeX, eyeY, eyeZ) on pelaajan pään kohta
export function updateParticles(dt, eyeX, eyeY, eyeZ) {
  particles.forEach((p, i) => {
    if (p.life <= 0) {
      pool.hide(i);
      return;
    }
    p.life -= dt;
    p.vy -= GRAVITY * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    const fade = Math.max(0, p.life) * 3;
    const distance = Math.hypot(p.x - eyeX, p.y - eyeY, p.z - eyeZ);
    const nearFade = Math.max(0, distance - 0.8); // ei möykkyjä kameran eteen
    pool.place(i, p.x, p.y, p.z, p.size * Math.min(1, fade, nearFade));
  });
  pool.commit();
}
