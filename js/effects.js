// Lumipallot ja lumipöly. Kaikki paikat varataan valmiiksi, joten pelin aikana ei synny roskaa muistiin.
import * as THREE from 'three';
import { CFG } from './config.js';
import { raycast, rayBox } from './physics.js';

const BALLS = 48, BITS = 260;
const ball = Array.from({ length: BALLS }, () => ({ on: false, mine: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, r: 0, splash: 0, life: 0 }));
const bit = Array.from({ length: BITS }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0 }));
const rings = [];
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
  const geo = new THREE.RingGeometry(0.82, 1, 28).rotateX(-Math.PI / 2);
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff5a2a, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
    m.visible = false; scene.add(m); rings.push({ m, t: 0, size: 1, all: 1 });
  }
}
export function clearEffects() { for (const b of ball) b.on = false; for (const p of bit) p.life = 0; for (const r of rings) { r.t = 0; r.m.visible = false; } }

// Varoitusrengas kohtaan, johon kaaressa lentävä pallo putoaa
export function warn(x, y, z, size, time) {
  const r = rings.find(o => o.t <= 0); if (!r) return;
  const h = raycast(x, y, z, 0, -1, 0, 30); if (!h.box) return;
  r.m.position.set(x, y - h.t + 0.12, z); r.size = size; r.t = r.all = time; r.m.visible = true;
}

export function throwBall(o) {
  const b = ball[nextBall]; nextBall = (nextBall + 1) % BALLS;
  Object.assign(b, o); b.on = true; b.life = CFG.ball.life;
}

export function burst(x, y, z, n, power = 4, size = 0.11) {
  for (let i = 0; i < n; i++) {
    const p = bit[nextBit]; nextBit = (nextBit + 1) % BITS;
    p.x = x; p.y = y; p.z = z; p.life = 0.5 + Math.random() * 0.5; p.s = size * (0.5 + Math.random());
    p.vx = (Math.random() - 0.5) * 2 * power; p.vz = (Math.random() - 0.5) * 2 * power; p.vy = Math.random() * power * 1.3;
  }
}

// targets: [{x0..z1, head, owner}], playerBox: samanlainen laatikko
export function updateEffects(dt, targets, playerBox, onEnemy, onPlayer, onSplash) {
  for (const r of rings) if (r.t > 0) { r.t -= dt; r.m.visible = r.t > 0; r.m.scale.setScalar(r.size * (1 + Math.max(0, r.t / r.all) * 0.6)); }
  for (let i = 0; i < BALLS; i++) {
    const b = ball[i];
    if (!b.on) { put(ballMesh, i, 0, -50, 0, 0); continue; }
    b.vy -= b.g * dt;
    const dx = b.vx * dt, dy = b.vy * dt, dz = b.vz * dt;
    // Koko kuljettu matka tarkistetaan, joten nopea pallo ei mene läpi
    let t = raycast(b.x, b.y, b.z, dx, dy, dz, 1).t, who = null; const wall = t < 1;
    if (b.mine) {
      for (let k = 0; k < targets.length; k++) if (targets[k].owner.alive) {
        const q = rayBox(b.x, b.y, b.z, dx, dy, dz, targets[k], b.r); if (q < t || (q < 1 && q === t)) { t = q; who = targets[k]; }
      }
    } else { const q = rayBox(b.x, b.y, b.z, dx, dy, dz, playerBox, b.r * 0.4); if (q < t) { t = q; who = playerBox; } }
    b.life -= dt;
    if (who || wall) {
      b.on = false; const x = b.x + dx * t, y = b.y + dy * t, z = b.z + dz * t;
      if (b.splash) { burst(x, y, z, 40, 6, 0.24); onSplash(b, x, y, z); }
      else if (who === playerBox) onPlayer(b.vx, b.vz); else { burst(x, y, z, who ? 12 : 7); if (who) onEnemy(who, x, y, z); }
      put(ballMesh, i, 0, -50, 0, 0); continue;
    }
    b.x += dx; b.y += dy; b.z += dz; if (b.life <= 0) b.on = false;
    put(ballMesh, i, b.x, b.y, b.z, b.r);
  }
  for (let i = 0; i < BITS; i++) {
    const p = bit[i];
    if (p.life <= 0) { put(bitMesh, i, 0, -50, 0, 0); continue; }
    p.life -= dt; p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    const near = Math.hypot(p.x - (playerBox.x0 + playerBox.x1) / 2, p.y - playerBox.y1, p.z - (playerBox.z0 + playerBox.z1) / 2); // ei möykkyjä kameran eteen
    put(bitMesh, i, p.x, p.y, p.z, p.s * Math.min(1, Math.max(0, p.life) * 3, Math.max(0, near - 0.8)));
  }
  ballMesh.instanceMatrix.needsUpdate = bitMesh.instanceMatrix.needsUpdate = true;
}
