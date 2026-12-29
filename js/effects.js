// Lumipallot ja lumipöly. Kaikki paikat varataan valmiiksi, joten pelin aikana ei synny roskaa muistiin.
import * as THREE from 'three';
import { CFG } from './config.js';
import { raycast, rayBox } from './physics.js';

const BALLS = 48, BITS = 260;
const ball = Array.from({ length: BALLS }, () => ({ on: false, mine: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, life: 0 }));
const bit = Array.from({ length: BITS }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0 }));
let ballMesh, bitMesh, nextBall = 0, nextBit = 0;

function pool(geo, n, scene) {
  const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8fa6d8, emissiveIntensity: 0.35 }), n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.instanceMatrix.array.fill(0);
  for (let i = 0; i < n; i++) m.instanceMatrix.array[i * 16 + 15] = 1;
  scene.add(m); return m;
}
function put(mesh, i, x, y, z, s) {
  const a = mesh.instanceMatrix.array, o = i * 16;
  a[o] = a[o + 5] = a[o + 10] = s; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z;
}

export function initEffects(scene) {
  ballMesh = pool(new THREE.IcosahedronGeometry(1, 1), BALLS, scene);
  bitMesh = pool(new THREE.BoxGeometry(1, 1, 1), BITS, scene);
}
export function clearEffects() { for (const b of ball) b.on = false; for (const p of bit) p.life = 0; }

export function throwBall(mine, x, y, z, vx, vy, vz, g) {
  const b = ball[nextBall]; nextBall = (nextBall + 1) % BALLS;
  b.on = true; b.mine = mine; b.x = x; b.y = y; b.z = z; b.vx = vx; b.vy = vy; b.vz = vz; b.g = g; b.life = CFG.ball.life;
}

export function burst(x, y, z, n, power = 4, size = 0.11) {
  for (let i = 0; i < n; i++) {
    const p = bit[nextBit]; nextBit = (nextBit + 1) % BITS;
    p.x = x; p.y = y; p.z = z; p.life = 0.5 + Math.random() * 0.5; p.s = size * (0.5 + Math.random());
    p.vx = (Math.random() - 0.5) * 2 * power; p.vz = (Math.random() - 0.5) * 2 * power; p.vy = Math.random() * power * 1.3;
  }
}

// targets: [{x0..z1, head, owner}], playerBox: samanlainen laatikko
export function updateEffects(dt, targets, playerBox, onEnemy, onPlayer) {
  for (let i = 0; i < BALLS; i++) {
    const b = ball[i];
    if (!b.on) { put(ballMesh, i, 0, -50, 0, 0); continue; }
    b.vy -= b.g * dt;
    const dx = b.vx * dt, dy = b.vy * dt, dz = b.vz * dt;
    // Koko kuljettu matka tarkistetaan, joten nopea pallo ei mene läpi
    let t = raycast(b.x, b.y, b.z, dx, dy, dz, 1).t, who = null; const wall = t < 1;
    if (b.mine) {
      for (let k = 0; k < targets.length; k++) if (targets[k].owner.alive) {
        const q = rayBox(b.x, b.y, b.z, dx, dy, dz, targets[k], CFG.ball.radius); if (q < t || (q < 1 && q === t)) { t = q; who = targets[k]; }
      }
    } else { const q = rayBox(b.x, b.y, b.z, dx, dy, dz, playerBox, 0.05); if (q < t) { t = q; who = playerBox; } }
    b.life -= dt;
    if (who || wall) {
      b.on = false; const x = b.x + dx * t, y = b.y + dy * t, z = b.z + dz * t;
      if (who === playerBox) onPlayer(b.vx, b.vz); else { burst(x, y, z, who ? 12 : 7); if (who) onEnemy(who, x, y, z); }
      put(ballMesh, i, 0, -50, 0, 0); continue;
    }
    b.x += dx; b.y += dy; b.z += dz; if (b.life <= 0) b.on = false;
    put(ballMesh, i, b.x, b.y, b.z, CFG.ball.radius);
  }
  for (let i = 0; i < BITS; i++) {
    const p = bit[i];
    if (p.life <= 0) { put(bitMesh, i, 0, -50, 0, 0); continue; }
    p.life -= dt; p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    put(bitMesh, i, p.x, p.y, p.z, p.s * Math.min(1, Math.max(0, p.life) * 3));
  }
  ballMesh.instanceMatrix.needsUpdate = bitMesh.instanceMatrix.needsUpdate = true;
}
