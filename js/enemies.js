// Lumiukot: tavallinen heittää, nopea juoksee päin ja iso heittää jättipalloja.
import * as THREE from 'three';
import { CFG } from './config.js';
import { canSee, raycast } from './physics.js';
import { groundAt, walkable, canStep, flow, updateNav } from './nav.js';
import { throwBall, burst, warn } from './effects.js';
import { spawns } from './world.js';
import { player } from './player.js';
import { sound } from './audio.js';

const E = CFG.enemy, G = E.gravity, COLORS = { normal: [0xe0483e, 0x2f7fd6, 0xf2a93b, 0x8b4fc4], fast: [0x35c48d], big: [0x3a4157] };
export const enemies = [], targets = [];
const dir = { x: 0, z: 0 }, queue = [];
let navTimer = 0, spawnTimer = 0, limit = 4, pace = 1, roof = false;

const geo = new THREE.BoxGeometry(1, 1, 1), lam = o => new THREE.MeshLambertMaterial(o);
const snow = lam({ color: 0xf6f9ff, emissive: 0x7f93c4, emissiveIntensity: 0.25 }), dark = lam({ color: 0x20263a }), carrot = lam({ color: 0xff7a1f, emissive: 0x802d00 });

function model(kind, color) {
  const g = new THREE.Group(), body = new THREE.Group(), wool = lam({ color, emissive: color, emissiveIntensity: 0.25 });
  const add = (m, x, y, z, w, h, d, to = body) => { const b = new THREE.Mesh(geo, m); b.position.set(x, y, z); b.scale.set(w, h, d); to.add(b); return b; };
  add(snow, 0, 0.3, 0, 1, 0.6, 1); add(wool, 0, 0.85, 0, 0.84, 0.55, 0.84);
  add(snow, 0, 1.45, 0, 0.66, 0.6, 0.66); add(wool, 0, 1.17, 0, 0.76, 0.16, 0.76);
  add(carrot, 0, 1.45, -0.46, 0.12, 0.12, 0.34);
  for (const s of [-1, 1]) add(dark, s * 0.16, 1.58, -0.34, 0.1, 0.12, 0.04);
  if (kind === 'normal') { add(dark, 0, 1.79, 0, 0.8, 0.08, 0.8); add(wool, 0, 1.98, 0, 0.5, 0.32, 0.5); }
  if (kind === 'fast') { add(wool, 0, 1.82, 0, 0.7, 0.2, 0.7); add(wool, 0, 2, 0.1, 0.4, 0.2, 0.4); add(snow, 0, 2.15, 0.2, 0.22, 0.2, 0.22); }
  if (kind === 'big') { for (const s of [-1, 1]) { const b = add(dark, s * 0.17, 1.7, -0.35, 0.22, 0.06, 0.05); b.rotation.z = s * 0.4; } add(carrot, 0, 1.82, 0, 0.5, 0.14, 0.5); add(carrot, 0, 1.98, 0, 0.3, 0.2, 0.3); }
  const arm = new THREE.Group(); arm.position.set(0.46, 1, 0); add(dark, 0.06, 0, -0.32, 0.12, 0.12, 0.6, arm);
  if (kind !== 'fast') add(snow, 0.06, 0.05, -0.66, 0.26, 0.26, 0.26, arm);
  const left = new THREE.Group(); left.position.set(-0.46, 1, 0); add(dark, -0.06, -0.05, -0.22, 0.12, 0.12, 0.5, left);
  body.add(arm, left); g.add(body);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.62, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x24345c, transparent: true, opacity: 0.35, depthWrite: false }));
  g.add(blob); return { g, body, arm, blob };
}

export function initEnemies(scene) {
  for (const [kind, type] of Object.entries(CFG.enemies)) for (let i = 0; i < type.pool; i++) {
    const e = { ...model(kind, COLORS[kind][i % COLORS[kind].length]), kind, type, s: type.size, alive: false, x: 0, y: 0, z: 0, vx: 0, vz: 0, hp: 0, hop: i, side: 1, sideT: 0, throwT: 0, wind: 0, flinch: 0, yaw: 0, seeT: 0, sees: false };
    const box = head => ({ owner: e, head, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0 });
    e.boxes = [box(true), box(false)]; targets.push(...e.boxes);
    enemies.push(e); scene.add(e.g);
  }
}

const aliveCount = () => { let n = 0; for (const e of enemies) if (e.alive) n++; return n; };
export const remaining = () => queue.length + aliveCount();

export function clearEnemies() { queue.length = 0; navTimer = 0; for (const e of enemies) { e.alive = false; e.g.visible = false; } }

// Uusi aalto: tyypit sekoitetaan jonoon, ja kentälle tulee uusia sitä mukaa kun vanhoja hajoaa
export function startWave(n) {
  clearEnemies(); limit = CFG.wave.atOnce(n); pace = CFG.wave.throwPace(n); spawnTimer = 0;
  for (const kind of Object.keys(CFG.enemies)) for (let i = 0; i < CFG.wave[kind](n); i++) queue.splice(Math.floor(Math.random() * (queue.length + 1)), 0, kind);
}

function spawnNext() {
  if (aliveCount() >= limit) return;
  for (let q = 0; q < queue.length; q++) {
    const e = enemies.find(o => !o.alive && o.kind === queue[q]);
    if (e) { queue.splice(q, 1); spawn(e); return; }
  }
}

function spawn(e) {
  let best = spawns[0], score = -1;
  for (const s of spawns) {
    if (enemies.some(o => o !== e && o.alive && Math.hypot(o.x - s[0], o.z - s[1]) < 4)) continue;
    const d = Math.min(32, Math.hypot(s[0] - player.x, s[1] - player.z)) + Math.random() * 14;
    if (d > score) { score = d; best = s; }
  }
  Object.assign(e, { x: best[0], z: best[1], y: groundAt(best[0], best[1]), vx: 0, vz: 0, hp: e.type.health, alive: true, wind: 0, flinch: 0, sees: false, throwT: 1 + Math.random() * 1.5 });
  e.g.visible = true; burst(e.x, e.y + 0.5, e.z, 14); place(e);
}

function place(e) {
  // Iso ukko kutistuu osumista, joten näet miten taistelu etenee
  const s = e.s = e.type.size * (e.kind === 'big' ? 0.7 + 0.3 * e.hp / e.type.health : 1);
  const hop = Math.abs(Math.sin(e.hop)) * 0.28 * Math.min(1, Math.hypot(e.vx, e.vz) / 2) * s, [h, b] = e.boxes;
  e.g.scale.setScalar(s); e.g.position.set(e.x, e.y, e.z); e.body.position.y = hop / s; e.g.rotation.y = e.yaw; e.blob.position.y = 0.09 / s;
  e.body.rotation.x = e.flinch > 0 ? e.flinch * (e.kind === 'big' ? 0.5 : 1.5) : e.kind === 'fast' ? -0.18 : 0;
  e.arm.rotation.x = e.wind > 0 ? 2.1 * Math.min(1, (E.windup - e.wind) * 5) : e.arm.rotation.x * 0.8;
  b.x0 = e.x - 0.5 * s; b.x1 = e.x + 0.5 * s; b.z0 = e.z - 0.5 * s; b.z1 = e.z + 0.5 * s; b.y0 = e.y; b.y1 = e.y + 1.15 * s + hop;
  h.x0 = e.x - 0.4 * s; h.x1 = e.x + 0.4 * s; h.z0 = e.z - 0.4 * s; h.z1 = e.z + 0.4 * s; h.y0 = b.y1; h.y1 = e.y + 2.1 * s + hop;
}

// Pääseekö kaari perille osumatta rakennuksiin?
function arcClear(x, y, z, vx, vy, vz, T) {
  const n = 14, dt = T * 0.96 / n;
  for (let i = 0; i < n; i++) {
    const v = vy - G * dt / 2; if (raycast(x, y, z, vx * dt, v * dt, vz * dt, 1).box) return false;
    x += vx * dt; y += v * dt; z += vz * dt; vy -= G * dt;
  }
  return true;
}

const LOBS = [1, 1.3, 1.6, 2, 2.5, 3];
function throwAt(e) {
  const c = Math.cos(e.yaw), s = Math.sin(e.yaw), sx = e.x + 0.5 * c * e.s, sz = e.z - 0.5 * s * e.s, sy = e.y + 1.7 * e.s, giant = !!e.type.giant;
  const dist = Math.hypot(player.x - sx, player.y + 1 - sy, player.z - sz), spread = roof ? E.lobSpread : E.spread, r = () => (Math.random() - 0.5) * 2 * spread;
  let T = Math.max(0.25, dist / (giant ? E.giantSpeed : E.ballSpeed)), lead = E.lead * Math.random();
  const ty = player.y + (giant ? 0.3 : 1.1) + (roof ? 0 : r() * 0.4);
  if (roof) {
    lead = 0;
    const ok = LOBS.find(t => arcClear(sx, sy, sz, (player.x - sx) / t, (ty - sy) / t + G * t / 2, (player.z - sz) / t, t));
    if (ok) T = ok; else if (!e.sees) return false;
  }
  const tx = player.x + player.vx * T * lead + r(), tz = player.z + player.vz * T * lead + r();
  throwBall({ mine: false, x: sx, y: sy, z: sz, vx: (tx - sx) / T, vy: (ty - sy) / T + G * T / 2, vz: (tz - sz) / T, g: G, r: giant ? E.giantRadius : CFG.ball.radius, splash: giant ? E.giantSplash : 0 });
  if (roof || giant) warn(tx, player.y + 0.5, tz, giant ? E.giantSplash : 0.7, T);
  sound.enemyThrow(Math.hypot(player.x - e.x, player.z - e.z), giant); return true;
}

export function updateEnemies(dt, onTouch) {
  navTimer -= dt; if (navTimer <= 0) { navTimer = 0.3; updateNav(player.x, player.z); roof = player.y > 2.4 && !(walkable(player.x, player.z) && player.y - groundAt(player.x, player.z) < 2.8); }
  spawnTimer -= dt; if (spawnTimer <= 0 && queue.length) { spawnTimer = E.spawnGap; spawnNext(); }
  for (const e of enemies) {
    if (!e.alive) continue;
    const dx = player.x - e.x, dz = player.z - e.z, d = Math.hypot(dx, dz) || 1, charge = e.type.charge;
    e.seeT -= dt; if (e.seeT <= 0) { e.seeT = 0.12 + Math.random() * 0.08; e.sees = d < E.sight && canSee(e.x, e.y + 1.7 * e.s, e.z, player.x, player.y + 1.2, player.z); }

    e.sideT -= dt; if (e.sideT <= 0) { e.sideT = 0.8 + Math.random() * 1.6; e.side = Math.random() < 0.5 ? -1 : 1; }
    if (charge && !roof) {
      if (d < 2.5) { dir.x = dx / d; dir.z = dz / d; } else flow(e.x, e.z, dir);
      if (d < 0.95 && Math.abs(player.y - e.y) < 1.5) { onTouch(dx / d, dz / d); smash(e); continue; }
    } else if (roof ? d < 19 : e.sees && d < E.keepDistance + 3) {
      // Lähellä: kierretään sivuttain. Kun pelaaja on katolla, haetaan paikka, josta kaari yltää.
      const near = roof ? 11 : E.keepDistance - 3, back = d < near ? -0.9 : 0.15;
      dir.x = -dz / d * e.side + dx / d * back; dir.z = dx / d * e.side + dz / d * back;
    } else flow(e.x, e.z, dir);
    for (const o of enemies) if (o !== e && o.alive) { const ox = e.x - o.x, oz = e.z - o.z, q = Math.hypot(ox, oz), room = 1 + (e.s + o.s) / 2; if (q < room && q > 0.01) { dir.x += ox / q * 0.8; dir.z += oz / q * 0.8; } }
    if (!charge && d < 1 + e.s) { dir.x -= dx / d * 2; dir.z -= dz / d * 2; } // ei pelaajan syliin
    const l = Math.hypot(dir.x, dir.z), speed = e.type.speed * (e.wind > 0 || (e.flinch > 0 && e.kind !== 'big') ? 0.25 : 1), k = Math.min(1, dt * 7);
    e.vx += ((l ? dir.x / l * speed : 0) - e.vx) * k; e.vz += ((l ? dir.z / l * speed : 0) - e.vz) * k;
    const nx = e.x + e.vx * dt, nz = e.z + e.vz * dt, min = 0.45 + 0.5 * e.s;
    const near = (x, z) => { const q = Math.hypot(player.x - x, player.z - z); return !charge && q < min && Math.abs(player.y - e.y) < 2 && d > q; };
    if (!near(nx, e.z) && canStep(e.x, e.z, nx, e.z)) e.x = nx; else { e.vx = 0; e.side *= -1; }
    if (!near(e.x, nz) && canStep(e.x, e.z, e.x, nz)) e.z = nz; else { e.vz = 0; e.side *= -1; }
    e.y += (groundAt(e.x, e.z) - e.y) * Math.min(1, dt * 14);
    e.hop += dt * (e.kind === 'fast' ? 15 : e.kind === 'big' ? 5 : 9); if (e.flinch > 0) e.flinch -= dt;

    const face = e.sees || d < 8 ? Math.atan2(-dx, -dz) : Math.atan2(-e.vx, -e.vz);
    let turn = face - e.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); e.yaw += turn * Math.min(1, dt * 9);

    if (!charge) {
      if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) e.throwT = throwAt(e) ? (E.throwMin + Math.random() * (E.throwMax - E.throwMin)) * pace : 0.5; }
      else { e.throwT -= dt; if (e.throwT <= 0 && (roof ? d < E.lobRange : e.sees)) e.wind = E.windup; }
    }
    place(e);
  }
}

function smash(e) { e.alive = false; e.g.visible = false; burst(e.x, e.y + 0.9 * e.s, e.z, e.kind === 'big' ? 80 : 40, 6, 0.24 * e.s); }

// Palauttaa true, jos lumiukko hajosi
export function hurtEnemy(e, damage) {
  e.hp -= damage; e.flinch = 0.22; if (e.hp > 0) return false;
  smash(e); return true;
}
