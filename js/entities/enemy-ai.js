// Lumiukon tekoäly: mitä se näkee, minne se liikkuu ja milloin se heittää.
import { CFG } from '../config.js';
import { sound } from '../core/audio.js';
import { between, spread, wrapAngle } from '../core/math.js';
import { canStep, flowDirection, groundAt } from '../core/nav.js';
import { canSee, raycast } from '../core/physics.js';
import { player } from './player.js';
import { throwBall } from './snowballs.js';
import { showWarning } from './warnings.js';

const AI = CFG.enemy;
const GRAVITY = AI.gravity;
const HOP_SPEED = { normal: 9, fast: 15, big: 5 };
const LOB_TIMES = [1, 1.3, 1.6, 2, 2.5, 3]; // kaariheiton lentoajat, joista valitaan ensimmäinen vapaa

const direction = { x: 0, z: 0 };
const toPlayer = { x: 0, z: 0, distance: 1 }; // suunta pelaajaan, pituus 1

// situation: { isPlayerOnRoof, throwPace }
// Palauttaa true, jos nopea ukko sai pelaajan kiinni.
export function updateEnemyAi(enemy, dt, crowd, situation) {
  const isCharging = Boolean(enemy.type.charge);
  measurePlayer(enemy);
  updateSight(enemy, dt);
  updateSide(enemy, dt);

  if (isCharging && !situation.isPlayerOnRoof) {
    if (toPlayer.distance < 2.5) setDirection(toPlayer.x, toPlayer.z);
    else flowDirection(enemy.x, enemy.z, direction);
    if (toPlayer.distance < 0.95 && Math.abs(player.y - enemy.y) < 1.5) return true;
  } else if (shouldCircle(enemy, situation)) {
    circlePlayer(enemy, situation);
  } else {
    flowDirection(enemy.x, enemy.z, direction);
  }

  keepDistance(enemy, crowd, isCharging);
  walk(enemy, dt, isCharging);
  turn(enemy, dt);
  if (!isCharging) prepareThrow(enemy, dt, situation);
  return false;
}

function setDirection(x, z) {
  direction.x = x;
  direction.z = z;
}

function measurePlayer(enemy) {
  const dx = player.x - enemy.x;
  const dz = player.z - enemy.z;
  toPlayer.distance = Math.hypot(dx, dz) || 1;
  toPlayer.x = dx / toPlayer.distance;
  toPlayer.z = dz / toPlayer.distance;
}

// Näköyhteys tarkistetaan vain muutaman kerran sekunnissa, koska se on raskain lasku
function updateSight(enemy, dt) {
  enemy.sightTimer -= dt;
  if (enemy.sightTimer > 0) return;
  enemy.sightTimer = between(0.12, 0.2);
  const eyes = enemy.y + 1.7 * enemy.scale;
  enemy.seesPlayer =
    toPlayer.distance < AI.sight &&
    canSee(enemy.x, eyes, enemy.z, player.x, player.y + 1.2, player.z);
}

// Kiertosuunta vaihtuu satunnaisesti
function updateSide(enemy, dt) {
  enemy.sideTimer -= dt;
  if (enemy.sideTimer > 0) return;
  enemy.sideTimer = between(0.8, 2.4);
  enemy.side = Math.random() < 0.5 ? -1 : 1;
}

function shouldCircle(enemy, situation) {
  if (situation.isPlayerOnRoof) return toPlayer.distance < 19;
  return enemy.seesPlayer && toPlayer.distance < AI.keepDistance + 3;
}

// Kierretään sivuttain. Kun pelaaja on katolla, haetaan paikka, josta kaariheitto yltää.
function circlePlayer(enemy, situation) {
  const tooClose = situation.isPlayerOnRoof ? 11 : AI.keepDistance - 3;
  const approach = toPlayer.distance < tooClose ? -0.9 : 0.15;
  setDirection(
    -toPlayer.z * enemy.side + toPlayer.x * approach,
    toPlayer.x * enemy.side + toPlayer.z * approach,
  );
}

// Ei toisten lumiukkojen eikä pelaajan päälle
function keepDistance(enemy, crowd, isCharging) {
  for (const other of crowd) {
    if (other === enemy || !other.alive) continue;
    const dx = enemy.x - other.x;
    const dz = enemy.z - other.z;
    const distance = Math.hypot(dx, dz);
    const room = 1 + (enemy.scale + other.scale) / 2;
    if (distance >= room || distance <= 0.01) continue;
    direction.x += (dx / distance) * 0.8;
    direction.z += (dz / distance) * 0.8;
  }
  if (!isCharging && toPlayer.distance < 1 + enemy.scale) {
    direction.x -= toPlayer.x * 2;
    direction.z -= toPlayer.z * 2;
  }
}

function walk(enemy, dt, isCharging) {
  const isStaggered = enemy.flinch > 0 && enemy.kind !== 'big';
  const isSlowed = enemy.windup > 0 || isStaggered;
  const speed = enemy.type.speed * (isSlowed ? 0.25 : 1);
  const length = Math.hypot(direction.x, direction.z) || 1;
  const ease = Math.min(1, dt * 7);
  enemy.vx += ((direction.x / length) * speed - enemy.vx) * ease;
  enemy.vz += ((direction.z / length) * speed - enemy.vz) * ease;

  const nextX = enemy.x + enemy.vx * dt;
  const nextZ = enemy.z + enemy.vz * dt;
  if (canMoveTo(enemy, nextX, enemy.z, isCharging)) {
    enemy.x = nextX;
  } else {
    enemy.vx = 0;
    enemy.side *= -1;
  }
  if (canMoveTo(enemy, enemy.x, nextZ, isCharging)) {
    enemy.z = nextZ;
  } else {
    enemy.vz = 0;
    enemy.side *= -1;
  }

  enemy.y += (groundAt(enemy.x, enemy.z) - enemy.y) * Math.min(1, dt * 14);
  enemy.hopPhase += dt * HOP_SPEED[enemy.kind];
  if (enemy.flinch > 0) enemy.flinch -= dt;
}

function canMoveTo(enemy, x, z, isCharging) {
  const distance = Math.hypot(player.x - x, player.z - z);
  const bumpsPlayer =
    !isCharging &&
    distance < 0.45 + 0.5 * enemy.scale &&
    distance < toPlayer.distance &&
    Math.abs(player.y - enemy.y) < 2;
  return !bumpsPlayer && canStep(enemy.x, enemy.z, x, z);
}

function turn(enemy, dt) {
  const facesPlayer = enemy.seesPlayer || toPlayer.distance < 8;
  const wanted = facesPlayer
    ? Math.atan2(-toPlayer.x, -toPlayer.z)
    : Math.atan2(-enemy.vx, -enemy.vz);
  enemy.yaw += wrapAngle(wanted - enemy.yaw) * Math.min(1, dt * 9);
}

// Heitto alkaa käden nostolla, jotta pelaaja ehtii väistää
function prepareThrow(enemy, dt, { isPlayerOnRoof, throwPace }) {
  if (enemy.windup > 0) {
    enemy.windup -= dt;
    if (enemy.windup > 0) return;
    const didThrow = throwAtPlayer(enemy, isPlayerOnRoof);
    enemy.throwTimer = didThrow ? between(AI.throwMin, AI.throwMax) * throwPace : 0.5;
    return;
  }
  enemy.throwTimer -= dt;
  const hasTarget = isPlayerOnRoof ? toPlayer.distance < AI.lobRange : enemy.seesPlayer;
  if (enemy.throwTimer <= 0 && hasTarget) enemy.windup = AI.windup;
}

function throwAtPlayer(enemy, isPlayerOnRoof) {
  const isGiant = Boolean(enemy.type.giant);
  const range = isPlayerOnRoof ? AI.lobSpread : AI.spread;
  const hand = {
    x: enemy.x + 0.5 * Math.cos(enemy.yaw) * enemy.scale,
    y: enemy.y + 1.7 * enemy.scale,
    z: enemy.z - 0.5 * Math.sin(enemy.yaw) * enemy.scale,
  };
  const distance = Math.hypot(player.x - hand.x, player.y + 1 - hand.y, player.z - hand.z);
  let time = Math.max(0.25, distance / (isGiant ? AI.giantSpeed : AI.ballSpeed));
  let lead = AI.lead * Math.random(); // kuinka paljon pelaajan liikettä ennakoidaan

  let targetY = player.y + (isGiant ? 0.3 : 1.1);
  if (isPlayerOnRoof) {
    const lobTime = LOB_TIMES.find((t) => isArcClear(hand, player.x, targetY, player.z, t));
    if (lobTime) time = lobTime;
    else if (!enemy.seesPlayer) return false; // kaari ei mahdu: yritetään kohta uudelleen
    lead = 0;
  } else {
    targetY += spread(range) * 0.4;
  }
  const targetX = player.x + player.vx * time * lead + spread(range);
  const targetZ = player.z + player.vz * time * lead + spread(range);

  throwBall({
    isMine: false,
    look: enemy.throwsCandles ? 'candle' : 'snow',
    ...hand,
    vx: (targetX - hand.x) / time,
    vy: arcSpeed(hand.y, targetY, time),
    vz: (targetZ - hand.z) / time,
    gravity: GRAVITY,
    radius: isGiant ? AI.giantRadius : CFG.ball.radius,
    splash: isGiant ? AI.giantSplash : 0,
  });
  if (isPlayerOnRoof || isGiant) {
    showWarning(targetX, player.y + 0.5, targetZ, isGiant ? AI.giantSplash : 0.7, time);
  }
  sound.enemyThrow(Math.hypot(player.x - enemy.x, player.z - enemy.z), isGiant);
  return true;
}

// Pystynopeus, jolla pallo on annetun ajan kuluttua korkeudella toY
const arcSpeed = (fromY, toY, time) => (toY - fromY) / time + (GRAVITY * time) / 2;

// Pääseekö kaari perille osumatta rakennuksiin?
function isArcClear(from, toX, toY, toZ, time) {
  const parts = 14;
  const dt = (time * 0.96) / parts;
  const dx = ((toX - from.x) / time) * dt;
  const dz = ((toZ - from.z) / time) * dt;
  let { x, y, z } = from;
  let vy = arcSpeed(from.y, toY, time);
  for (let i = 0; i < parts; i++) {
    const dy = (vy - (GRAVITY * dt) / 2) * dt;
    if (raycast(x, y, z, dx, dy, dz, 1).box) return false;
    x += dx;
    y += dy;
    z += dz;
    vy -= GRAVITY * dt;
  }
  return true;
}
