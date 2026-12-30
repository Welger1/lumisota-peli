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
let next = 0;

export function initSnowballs(scene) {
  pool = new InstancePool(new THREE.IcosahedronGeometry(1, 1), snowMaterial(), COUNT);
  scene.add(pool.mesh);
}

export function clearSnowballs() {
  for (const ball of balls) ball.active = false;
}

export function throwBall(settings) {
  Object.assign(balls[next], settings, { active: true, life: CFG.ball.life });
  next = (next + 1) % COUNT;
}

// targets: lumiukkojen osumalaatikot { x0..z1, isHead, owner }
// playerBox: pelaajan osumalaatikko
// on: takaisinkutsut enemyHit(target), playerHit(vx, vz) ja splash(ball, x, y, z)
export function updateSnowballs(dt, targets, playerBox, on) {
  balls.forEach((ball, i) => {
    if (ball.active) moveBall(ball, dt, targets, playerBox, on);
    if (ball.active) pool.place(i, ball.x, ball.y, ball.z, ball.radius);
    else pool.hide(i);
  });
  pool.commit();
}

function moveBall(ball, dt, targets, playerBox, on) {
  ball.vy -= ball.gravity * dt;
  const dx = ball.vx * dt;
  const dy = ball.vy * dt;
  const dz = ball.vz * dt;

  // Koko kuljettu matka tarkistetaan, joten nopea pallo ei mene minkään läpi.
  // hitAt on osumakohta matkalla: 0 = alussa, 1 = lopussa.
  let hitAt = raycast(ball.x, ball.y, ball.z, dx, dy, dz, 1).t;
  const hitsWall = hitAt < 1;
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

  ball.life -= dt;
  if (victim || hitsWall) {
    ball.active = false;
    land(
      ball,
      victim,
      playerBox,
      on,
      ball.x + dx * hitAt,
      ball.y + dy * hitAt,
      ball.z + dz * hitAt,
    );
    return;
  }
  ball.x += dx;
  ball.y += dy;
  ball.z += dz;
  if (ball.life <= 0) ball.active = false;
}

function land(ball, victim, playerBox, on, x, y, z) {
  if (ball.splash) {
    burst(x, y, z, 40, 6, 0.24);
    on.splash(ball, x, y, z);
  } else if (victim === playerBox) {
    on.playerHit(ball.vx, ball.vz);
  } else {
    burst(x, y, z, victim ? 12 : 7);
    if (victim) on.enemyHit(victim);
  }
}
