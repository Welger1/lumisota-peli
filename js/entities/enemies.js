// Lumiukkojen joukko: syntyminen, aallot ja vahingot.
import { CFG } from '../config.js';
import { groundAt, isWalkable, updateNav } from '../core/nav.js';
import { level } from '../levels/active.js';
import { updateEnemyAi } from './enemy-ai.js';
import { createEnemyModel, dressEnemy, poseEnemy } from './enemy-model.js';
import { burst } from './particles.js';
import { player } from './player.js';
import { addTargets } from './targets.js';

const NAV_INTERVAL = 0.3;

export const enemies = []; // kaikki paikat, myös vapaat (alive = false)

const queue = []; // aallon lumiukot, jotka eivät ole vielä kentällä
const situation = { isPlayerOnRoof: false, throwPace: 1 };
let navTimer = 0;
let spawnTimer = 0;
let maxAlive = 0;

export function initEnemies(scene) {
  for (const [kind, type] of Object.entries(CFG.enemies)) {
    for (let i = 0; i < type.pool; i++) {
      const enemy = createEnemy(kind, type, i);
      enemies.push(enemy);
      addTargets([enemy.headBox, enemy.bodyBox]);
      scene.add(enemy.model.root);
    }
  }
}

function createEnemy(kind, type, number) {
  const enemy = {
    kind,
    type,
    number,
    throwsCandles: false,
    model: createEnemyModel(kind, number),
    alive: false,
    health: 0,
    scale: type.size,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vz: 0,
    yaw: 0,
    hopPhase: number,
    side: 1, // kiertosuunta: -1 tai 1
    sideTimer: 0,
    sightTimer: 0,
    seesPlayer: false,
    throwTimer: 0,
    windup: 0, // heittoon jäljellä, kun käsi on jo ylhäällä
    flinch: 0, // osuman horjahdusta jäljellä
  };
  enemy.headBox = createHitBox(enemy, true);
  enemy.bodyBox = createHitBox(enemy, false);
  return enemy;
}

const createHitBox = (owner, isHead) => ({
  owner,
  isHead,
  x0: 0,
  y0: 0,
  z0: 0,
  x1: 0,
  y1: 0,
  z1: 0,
});

export function dressEnemies(style) {
  for (const enemy of enemies) dressEnemy(enemy, style);
}

export const aliveCount = () => enemies.filter((e) => e.alive).length;
export const remainingCount = () => queue.length + aliveCount();

export function clearEnemies() {
  queue.length = 0;
  navTimer = 0;
  for (const enemy of enemies) {
    enemy.alive = false;
    enemy.model.root.visible = false;
  }
}

// Tyypit sekoitetaan jonoon, ja kentälle tulee uusia sitä mukaa kun vanhoja hajoaa
export function startWave(number) {
  clearEnemies();
  spawnTimer = 0;
  maxAlive = CFG.wave.atOnce(number);
  situation.throwPace = CFG.wave.throwPace(number);
  for (const kind of Object.keys(CFG.enemies)) {
    const count = CFG.wave.counts[kind](number);
    for (let i = 0; i < count; i++) {
      const place = Math.floor(Math.random() * (queue.length + 1));
      queue.splice(place, 0, kind);
    }
  }
}

// Pomo kutsuu apureita. Samat paikat ja sama jono kuin aalloissa.
export function summonEnemies(kinds) {
  maxAlive = kinds.length + 2;
  queue.push(...kinds);
}

function spawnNext() {
  if (aliveCount() >= maxAlive) return;
  for (let i = 0; i < queue.length; i++) {
    const free = enemies.find((e) => !e.alive && e.kind === queue[i]);
    if (!free) continue;
    queue.splice(i, 1);
    spawn(free);
    return;
  }
}

function spawn(enemy) {
  const { x, z } = pickSpawn(enemy);
  Object.assign(enemy, {
    x,
    z,
    y: groundAt(x, z),
    vx: 0,
    vz: 0,
    alive: true,
    health: enemy.type.health,
    seesPlayer: false,
    throwTimer: 1 + Math.random() * 1.5,
    windup: 0,
    flinch: 0,
  });
  enemy.model.root.visible = true;
  burst(enemy.x, enemy.y + 0.5, enemy.z, 14);
  poseEnemy(enemy);
}

// Kaukainen ja vapaa paikka, hieman arpoen
function pickSpawn(enemy) {
  let best = level.spawns[0];
  let bestScore = -1;
  for (const spot of level.spawns) {
    const isTaken = enemies.some(
      (e) => e !== enemy && e.alive && Math.hypot(e.x - spot.x, e.z - spot.z) < 4,
    );
    if (isTaken) continue;
    const distance = Math.hypot(spot.x - player.x, spot.z - player.z);
    const score = Math.min(32, distance) + Math.random() * 14;
    if (score > bestScore) {
      bestScore = score;
      best = spot;
    }
  }
  return best;
}

// onTouch(x, z) kutsutaan, kun nopea ukko saa pelaajan kiinni. (x, z) on osuman suunta.
export function updateEnemies(dt, onTouch) {
  navTimer -= dt;
  if (navTimer <= 0) {
    navTimer = NAV_INTERVAL;
    updateNav(player.x, player.z);
    situation.isPlayerOnRoof = isPlayerOnRoof();
  }

  spawnTimer -= dt;
  if (spawnTimer <= 0 && queue.length) {
    spawnTimer = CFG.enemy.spawnGap;
    spawnNext();
  }

  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    const caughtPlayer = updateEnemyAi(enemy, dt, enemies, situation);
    if (caughtPlayer) {
      onTouch(player.x - enemy.x, player.z - enemy.z);
      smash(enemy);
    } else {
      poseEnemy(enemy);
    }
  }
}

function isPlayerOnRoof() {
  if (player.y <= 2.4) return false;
  const isAboveFloor = player.y - groundAt(player.x, player.z) < 2.8;
  return !(isWalkable(player.x, player.z) && isAboveFloor);
}

// Palauttaa true, jos lumiukko hajosi
export function damageEnemy(enemy, amount) {
  enemy.health -= amount;
  enemy.flinch = 0.22;
  if (enemy.health > 0) return false;
  smash(enemy);
  return true;
}

export function smash(enemy) {
  enemy.alive = false;
  enemy.model.root.visible = false;
  const count = enemy.kind === 'big' ? 80 : 40;
  burst(enemy.x, enemy.y + 0.9 * enemy.scale, enemy.z, count, 6, 0.24 * enemy.scale);
}

// Alkuvalikon taustalle muutama lumiukko poseeraamaan
export function showMenuCast() {
  for (const { kind, x, z, yaw } of level.menuCast) {
    const enemy = enemies.find((e) => e.kind === kind && !e.model.root.visible);
    if (!enemy) continue;
    const { root } = enemy.model;
    root.position.set(x, groundAt(x, z), z);
    root.rotation.y = yaw;
    root.scale.setScalar(enemy.type.size);
    root.visible = true;
  }
}
