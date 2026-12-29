// Lumiukot: laatikkohahmot, jotka hyppivät kohti pelaajaa, ottavat etäisyyttä ja heittävät.
import * as THREE from 'three';
import { CFG } from './config.js';
import { canSee } from './physics.js';
import { groundAt, canStep, flow, updateNav } from './nav.js';
import { throwBall, burst } from './effects.js';
import { spawns } from './world.js';
import { player } from './player.js';
import { sound } from './audio.js';

const E = CFG.enemy, COLORS = [0xe0483e, 0x2f7fd6, 0xf2a93b, 0x8b4fc4], G = 11;
export const enemies = [], targets = [];
const dir = { x: 0, z: 0 };
let navTimer = 0;

function model(color) {
  const geo = new THREE.BoxGeometry(1, 1, 1), g = new THREE.Group(), body = new THREE.Group();
  const snow = new THREE.MeshLambertMaterial({ color: 0xf6f9ff, emissive: 0x7f93c4, emissiveIntensity: 0.25 });
  const wool = new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.25 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x20263a }), carrot = new THREE.MeshLambertMaterial({ color: 0xff7a1f, emissive: 0x802d00 });
  const add = (m, x, y, z, w, h, d, to = body) => { const b = new THREE.Mesh(geo, m); b.position.set(x, y, z); b.scale.set(w, h, d); to.add(b); return b; };
  add(snow, 0, 0.3, 0, 1, 0.6, 1); add(wool, 0, 0.85, 0, 0.84, 0.55, 0.84);
  add(snow, 0, 1.45, 0, 0.66, 0.6, 0.66); add(wool, 0, 1.17, 0, 0.76, 0.16, 0.76);
  add(carrot, 0, 1.45, -0.46, 0.12, 0.12, 0.34);
  for (const s of [-1, 1]) add(dark, s * 0.16, 1.58, -0.34, 0.1, 0.12, 0.04);
  add(dark, 0, 1.79, 0, 0.8, 0.08, 0.8); add(wool, 0, 1.98, 0, 0.5, 0.32, 0.5);
  const arm = new THREE.Group(); arm.position.set(0.46, 1, 0); add(dark, 0.06, 0, -0.32, 0.12, 0.12, 0.6, arm); add(snow, 0.06, 0.05, -0.66, 0.26, 0.26, 0.26, arm);
  const left = new THREE.Group(); left.position.set(-0.46, 1, 0); add(dark, -0.06, -0.05, -0.22, 0.12, 0.12, 0.5, left);
  body.add(arm, left); g.add(body);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.62, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x24345c, transparent: true, opacity: 0.35, depthWrite: false }));
  g.add(blob); return { g, body, arm, blob };
}

export function initEnemies(scene) {
  for (let i = 0; i < E.count; i++) {
    const e = { ...model(COLORS[i % COLORS.length]), alive: false, x: 0, y: 0, z: 0, vx: 0, vz: 0, hp: 0, wait: 0, hop: i, side: 1, sideT: 0, throwT: 0, wind: 0, flinch: 0, yaw: 0, seeT: 0, sees: false };
    const box = head => ({ owner: e, head, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0 });
    e.boxes = [box(true), box(false)]; targets.push(...e.boxes);
    enemies.push(e); scene.add(e.g);
  }
}

function spawn(e, first) {
  // Kauimmainen vapaa paikka pelaajasta, hieman arpoen
  let best = null, score = -1;
  for (const s of spawns) {
    if (enemies.some(o => o !== e && o.alive && Math.hypot(o.x - s[0], o.z - s[1]) < 6)) continue;
    const d = Math.min(32, Math.hypot(s[0] - player.x, s[1] - player.z)) + Math.random() * 14;
    if (d > score) { score = d; best = s; }
  }
  best ??= spawns[0];
  e.x = best[0]; e.z = best[1]; e.y = groundAt(e.x, e.z); e.vx = e.vz = 0; e.hp = E.health; e.alive = true; e.wind = 0; e.flinch = 0;
  e.throwT = (first ? 1.5 : 1) + Math.random() * 1.5; e.g.visible = true; e.sees = false;
  if (!first) burst(e.x, e.y + 0.5, e.z, 14);
  place(e);
}

export function resetEnemies() { navTimer = 0; for (const e of enemies) e.alive = false; for (const e of enemies) spawn(e, true); }

function place(e) {
  const hop = Math.abs(Math.sin(e.hop)) * 0.28 * Math.min(1, Math.hypot(e.vx, e.vz) / 2), [h, b] = e.boxes;
  e.g.position.set(e.x, e.y, e.z); e.body.position.y = hop; e.g.rotation.y = e.yaw; e.blob.position.y = 0.09;
  e.body.rotation.x = e.flinch > 0 ? e.flinch * 1.5 : 0;
  e.arm.rotation.x = e.wind > 0 ? 2.1 * Math.min(1, (E.windup - e.wind) * 5) : e.arm.rotation.x * 0.8;
  b.x0 = e.x - 0.5; b.x1 = e.x + 0.5; b.z0 = e.z - 0.5; b.z1 = e.z + 0.5; b.y0 = e.y; b.y1 = e.y + 1.15 + hop;
  h.x0 = e.x - 0.4; h.x1 = e.x + 0.4; h.z0 = e.z - 0.4; h.z1 = e.z + 0.4; h.y0 = e.y + 1.15 + hop; h.y1 = e.y + 2.1 + hop;
}

function throwAt(e) {
  const c = Math.cos(e.yaw), s = Math.sin(e.yaw), sx = e.x + 0.5 * c, sz = e.z - 0.5 * s, sy = e.y + 1.7;
  const T = Math.max(0.25, Math.hypot(player.x - sx, player.y + 1 - sy, player.z - sz) / E.ballSpeed), r = () => (Math.random() - 0.5) * 2 * E.spread;
  const tx = player.x + player.vx * T * E.lead * Math.random() + r(), tz = player.z + player.vz * T * E.lead * Math.random() + r(), ty = player.y + 1.1 + r() * 0.4;
  throwBall(false, sx, sy, sz, (tx - sx) / T, (ty - sy) / T + G * T / 2, (tz - sz) / T, G); sound.enemyThrow(Math.hypot(player.x - e.x, player.z - e.z));
}

export function updateEnemies(dt) {
  navTimer -= dt; if (navTimer <= 0) { navTimer = 0.3; updateNav(player.x, player.z); }
  for (const e of enemies) {
    if (!e.alive) { e.wait -= dt; if (e.wait <= 0) spawn(e, false); continue; }
    const dx = player.x - e.x, dz = player.z - e.z, d = Math.hypot(dx, dz) || 1;
    e.seeT -= dt; if (e.seeT <= 0) { e.seeT = 0.12 + Math.random() * 0.08; e.sees = d < E.sight && canSee(e.x, e.y + 1.7, e.z, player.x, player.y + 1.2, player.z); }

    // Mihin suuntaan: reittiä pitkin, tai sivuttain kun pelaaja on lähellä ja näkyvissä
    if (e.sees && d < E.keepDistance + 3) {
      e.sideT -= dt; if (e.sideT <= 0) { e.sideT = 0.8 + Math.random() * 1.6; e.side = Math.random() < 0.5 ? -1 : 1; }
      const back = d < E.keepDistance - 3 ? -0.9 : 0.15;
      dir.x = -dz / d * e.side + dx / d * back; dir.z = dx / d * e.side + dz / d * back;
    } else flow(e.x, e.z, dir);
    for (const o of enemies) if (o !== e && o.alive) { const ox = e.x - o.x, oz = e.z - o.z, q = Math.hypot(ox, oz); if (q < 2 && q > 0.01) { dir.x += ox / q * 0.8; dir.z += oz / q * 0.8; } }
    if (d < 2) { dir.x -= dx / d * 2; dir.z -= dz / d * 2; } // ei pelaajan syliin
    const l = Math.hypot(dir.x, dir.z), speed = e.wind > 0 || e.flinch > 0 ? E.speed * 0.25 : E.speed, k = Math.min(1, dt * 7);
    e.vx += ((l ? dir.x / l * speed : 0) - e.vx) * k; e.vz += ((l ? dir.z / l * speed : 0) - e.vz) * k;
    const nx = e.x + e.vx * dt, nz = e.z + e.vz * dt;
    const near = (x, z) => Math.hypot(player.x - x, player.z - z) < 0.95 && Math.abs(player.y - e.y) < 2 && d > Math.hypot(player.x - x, player.z - z);
    if (!near(nx, e.z) && canStep(e.x, e.z, nx, e.z)) e.x = nx; else { e.vx = 0; e.side *= -1; }
    if (!near(e.x, nz) && canStep(e.x, e.z, e.x, nz)) e.z = nz; else { e.vz = 0; e.side *= -1; }
    e.y += (groundAt(e.x, e.z) - e.y) * Math.min(1, dt * 14);
    e.hop += dt * 9; if (e.flinch > 0) e.flinch -= dt;

    const face = e.sees || d < 8 ? Math.atan2(-dx, -dz) : Math.atan2(-e.vx, -e.vz);
    let turn = face - e.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); e.yaw += turn * Math.min(1, dt * 9);

    if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { throwAt(e); e.throwT = E.throwMin + Math.random() * (E.throwMax - E.throwMin); } }
    else { e.throwT -= dt; if (e.throwT <= 0 && e.sees) e.wind = E.windup; }
    place(e);
  }
}

// Palauttaa true, jos lumiukko hajosi
export function hurtEnemy(target) {
  const e = target.owner; e.hp -= target.head ? E.health : 1; e.flinch = 0.22;
  if (e.hp > 0) return false;
  e.alive = false; e.wait = E.respawn; e.g.visible = false;
  burst(e.x, e.y + 0.9, e.z, 46, 6, 0.24); return true;
}
