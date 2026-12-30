// Lentävät lumipallot ja niiden osumat.
import * as THREE from 'three';
import { CFG } from '../config.js';
import { rayBox, raycast } from '../core/physics.js';
import { InstancePool } from '../core/shapes.js';
import { burst, snowMaterial } from './particles.js';

const COUNT = 48;

const balls = Array.from({ length: COUNT }, () => ({
  active: false,
  isMine: false, // pelaajan heittämä
  look: 'snow', // snow, candle, chunk (jäälohkare), icicle tai arrow (lävistävä nuoli)
  struck: null, // nuolen jo lävistämät ukot
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  gravity: 0,
  radius: 0,
  splash: 0, // räjähdyksen säde, 0 = tavallinen pallo
  life: 0,
}));
let pool;
let candlePool;
let flamePool;
let chunkPool;
let spikePool;
let next = 0;

export function initSnowballs(scene) {
  pool = new InstancePool(new THREE.IcosahedronGeometry(1, 1), snowMaterial(), COUNT);
  const wax = new THREE.MeshLambertMaterial({ color: 0xf4ead2, emissive: 0x9a7a4a });
  const fire = new THREE.MeshBasicMaterial({ color: 0xffb84a, fog: false });
  candlePool = new InstancePool(new THREE.BoxGeometry(0.9, 2.8, 0.9), wax, COUNT);
  flamePool = new InstancePool(
    new THREE.BoxGeometry(0.7, 1.4, 0.7).translate(0, 2.1, 0),
    fire,
    COUNT,
  );
  const ice = new THREE.MeshLambertMaterial({ color: 0xa8e4ff, emissive: 0x3f8fc8 });
  chunkPool = new InstancePool(new THREE.IcosahedronGeometry(1.15, 0), ice, COUNT);
  spikePool = new InstancePool(createSpike(), ice, COUNT);
  scene.add(pool.mesh, candlePool.mesh, flamePool.mesh, chunkPool.mesh, spikePool.mesh);
}

// Jääpuikko, jonka kärki osoittaa plus-z-suuntaan
function createSpike() {
  return new THREE.ConeGeometry(0.42, 5.2, 5).rotateX(Math.PI / 2);
}

export function clearSnowballs() {
  for (const ball of balls) ball.active = false;
}

export function throwBall(settings) {
  Object.assign(balls[next], { look: 'snow', struck: null }, settings, {
    active: true,
    life: CFG.ball.life,
  });
  next = (next + 1) % COUNT;
}

// targets: lumiukkojen osumalaatikot { x0..z1, isHead, owner }
// playerBox: pelaajan osumalaatikko
// on: takaisinkutsut enemyHit(target, ball), playerHit(vx, vz), splash(ball, x, y, z) ja propHit(prop)
export function updateSnowballs(dt, targets, playerBox, on) {
  balls.forEach((ball, i) => {
    if (ball.active) moveBall(ball, dt, targets, playerBox, on);
    draw(ball, i);
  });
  for (const p of [pool, candlePool, flamePool, chunkPool, spikePool]) p.commit();
}

function draw(ball, i) {
  const { x, y, z, radius, active, look } = ball;
  const show = (part, isShown) => {
    if (active && isShown) part.place(i, x, y, z, radius);
    else part.hide(i);
  };
  show(pool, look === 'snow');
  show(candlePool, look === 'candle');
  show(flamePool, look === 'candle');
  show(chunkPool, look === 'chunk');
  const isSpike = look === 'arrow' || look === 'icicle';
  if (active && isSpike) spikePool.placeAlong(i, x, y, z, ball.vx, ball.vy, ball.vz, radius);
  else spikePool.hide(i);
}

function moveBall(ball, dt, targets, playerBox, on) {
  ball.vy -= ball.gravity * dt;
  const dx = ball.vx * dt;
  const dy = ball.vy * dt;
  const dz = ball.vz * dt;

  // Koko kuljettu matka tarkistetaan, joten nopea pallo ei mene minkään läpi.
  // hitAt on osumakohta matkalla: 0 = alussa, 1 = lopussa.
  const wall = raycast(ball.x, ball.y, ball.z, dx, dy, dz, 1);
  let hitAt = wall.t;
  const prop = wall.box?.prop ?? null; // roikkuva esine, johon osuttiin
  const hitsWall = hitAt < 1;
  if (ball.look === 'arrow') {
    pierce(ball, targets, dx, dy, dz, hitAt, on);
    burst(ball.x, ball.y, ball.z, 2, 0.6, 0.06);
    advance(ball, dt, dx, dy, dz, hitsWall, hitAt, prop, on);
    return;
  }
  let victim = null;
  if (ball.isMine) {
    for (const target of targets) {
      if (!target.owner.alive) continue;
      const t = rayBox(ball.x, ball.y, ball.z, dx, dy, dz, target, ball.radius);
      if (t < 1 && t <= hitAt) {
        hitAt = t;
        victim = target;
      }
    }
  } else {
    const t = rayBox(ball.x, ball.y, ball.z, dx, dy, dz, playerBox, ball.radius * 0.4);
    if (t < hitAt) {
      hitAt = t;
      victim = playerBox;
    }
  }

  if (!victim) {
    advance(ball, dt, dx, dy, dz, hitsWall, hitAt, prop, on);
    return;
  }
  ball.active = false;
  land(ball, victim, playerBox, on, ball.x + dx * hitAt, ball.y + dy * hitAt, ball.z + dz * hitAt);
}

// Pallo jatkaa matkaa tai osuu seinään
function advance(ball, dt, dx, dy, dz, hitsWall, hitAt, prop, on) {
  ball.life -= dt;
  if (hitsWall) {
    ball.active = false;
    const x = ball.x + dx * hitAt;
    const y = ball.y + dy * hitAt;
    const z = ball.z + dz * hitAt;
    land(ball, null, undefined, on, x, y, z);
    if (prop && ball.isMine) on.propHit(prop);
    return;
  }
  ball.x += dx;
  ball.y += dy;
  ball.z += dz;
  if (ball.life <= 0) ball.active = false;
}

// Nuoli osuu jokaiseen reitillä olevaan kerran eikä pysähdy
function pierce(ball, targets, dx, dy, dz, wallAt, on) {
  ball.struck ??= new Set();
  for (const target of targets) {
    if (!target.owner.alive || ball.struck.has(target.owner)) continue;
    const t = rayBox(ball.x, ball.y, ball.z, dx, dy, dz, target, ball.radius);
    if (t > wallAt || t >= 1) continue;
    ball.struck.add(target.owner);
    burst(ball.x + dx * t, ball.y + dy * t, ball.z + dz * t, 14, 5);
    on.enemyHit(target, ball);
  }
}

function land(ball, victim, playerBox, on, x, y, z) {
  if (ball.splash) {
    burst(x, y, z, 40, 6, 0.24);
    on.splash(ball, x, y, z);
  } else if (victim && victim === playerBox) {
    on.playerHit(ball.vx, ball.vz);
  } else {
    burst(x, y, z, victim ? 12 : 7);
    if (victim) on.enemyHit(victim, ball);
  }
}
