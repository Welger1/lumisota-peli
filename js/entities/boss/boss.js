// Kalma, kellarin routakuningas: tila, hyökkäykset ja vahingot.
// Ulkonäkö on tiedostossa boss-model.js ja asennot tiedostossa boss-poses.js.
import * as THREE from 'three';
import { CFG } from '../../config.js';
import { sound } from '../../core/audio.js';
import { between, clamp, spread, wrapAngle } from '../../core/math.js';
import { level } from '../../levels/active.js';
import { summonEnemies } from '../enemies.js';
import { burst } from '../particles.js';
import { player } from '../player.js';
import { addTargets, removeTargets } from '../targets.js';
import { createBossModel } from './boss-model.js';
import { glowBoss, poseBoss } from './boss-poses.js';
import { dropIcicle, throwChunks } from './boss-shots.js';
import { startShockwave, stopShockwave } from './shockwave.js';

const BOSS = CFG.boss;
export const BOSS_NAME = 'Kalma';

export const boss = {
  alive: false, // voiko siihen osua
  action: 'asleep', // asleep, walk, throw, slam, stuck, rain, summon, hurt, dying tai gone
  timer: 0,
  health: 0,
  phase: 1,
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  stride: 0,
  isExposed: false,
  shots: 0,
  side: 1,
  lastAttack: '',
  time: 0,
  takeHit: null, // asetetaan tiedostossa game/boss-fight.js
};

let model = null;
const hitBoxes = [];
const spot = new THREE.Vector3();

// Osumalaatikot: nivel, paikka nivelen sisällä ja puolikkaat mitat
const PARTS = [
  { name: 'heart', joint: 'torso', at: [0.1, 1.85, -0.55], half: [0.75, 0.75, 0.6] },
  { name: 'head', joint: 'head', at: [0, 1.1, 0], half: [0.95, 1.1, 0.95] },
  { name: 'chest', joint: 'torso', at: [0, 2.2, 0.25], half: [1.7, 1.4, 1] },
  { name: 'belly', joint: 'hips', at: [0, 0.3, 0], half: [1.1, 0.9, 0.8] },
  { name: 'arm', joint: 'elbowLeft', at: [0, -0.9, 0], half: [0.6, 1.1, 0.6] },
  { name: 'arm', joint: 'elbowRight', at: [0, -1.4, 0], half: [1, 1.2, 1] },
  { name: 'leg', joint: 'shinLeft', at: [0, -0.4, 0], half: [0.6, 1.1, 0.7] },
  { name: 'leg', joint: 'shinRight', at: [0, -0.4, 0], half: [0.6, 1.1, 0.7] },
];

// Luo pomon, jos kentässä on sellainen, ja muuten poistaa sen näkyvistä
export function placeBoss(scene) {
  removeTargets(hitBoxes);
  model?.root.removeFromParent();
  boss.action = 'gone';
  boss.alive = false;
  if (!level.boss) return;
  model ??= createBossModel();
  scene.add(model.root);
  if (!hitBoxes.length) {
    for (const part of PARTS) hitBoxes.push({ ...part, owner: boss, isHead: false });
  }
  addTargets(hitBoxes);
  resetBoss();
}

export function resetBoss() {
  if (!level.boss) return;
  const { throne } = level.boss;
  Object.assign(boss, {
    alive: false,
    action: 'asleep',
    timer: 0,
    health: BOSS.health,
    phase: 1,
    x: throne.x,
    y: throne.y - 0.4,
    z: throne.z - 1.6,
    yaw: Math.PI,
    stride: 0,
    isExposed: false,
    lastAttack: '',
  });
  stopShockwave();
  model.root.visible = true;
  model.shell.visible = true;
  model.root.scale.setScalar(1);
  poseBoss(model, 'frozen', { dt: 1, time: 0, speed: 50 });
  glowBoss(model, { time: 0, isAsleep: true });
  moveModel();
}

function moveModel() {
  model.root.position.set(boss.x, boss.y, boss.z);
  model.root.rotation.y = boss.yaw;
  model.root.updateMatrixWorld(true);
  for (const box of hitBoxes) {
    spot.set(...box.at).applyMatrix4(model.joints[box.joint].matrixWorld);
    const [w, h, d] = box.half;
    box.x0 = spot.x - w;
    box.x1 = spot.x + w;
    box.y0 = spot.y - h;
    box.y1 = spot.y + h;
    box.z0 = spot.z - d;
    box.z1 = spot.z + d;
  }
}

export const isBossRaging = () => boss.phase > 1;

// Esittelyklipin vaiheet: name on asento ja isAwake kertoo, palavatko silmät
export function actBoss(name, dt, { isAwake, speed }) {
  boss.time += dt;
  poseBoss(model, name, { dt, time: boss.time, speed });
  glowBoss(model, { time: boss.time, isAsleep: !isAwake });
  moveModel();
}

export function breakShell() {
  if (!model.shell.visible) return;
  model.shell.visible = false;
  for (let i = 0; i < 5; i++)
    burst(boss.x + spread(2), boss.y + 1.5 + i * 1.3, boss.z + 1, 30, 9, 0.4);
  sound.iceBreak();
}

// Hyppää valtaistuimelta areenalle ja aloittaa taistelun
export function startBossFight() {
  breakShell();
  boss.x = 0;
  boss.y = 0;
  boss.z = -7;
  boss.alive = true;
  poseBoss(model, 'stand', { dt: 1, time: 0, speed: 50 });
  enter('walk', 1.2);
  moveModel();
}

function enter(action, timer) {
  boss.action = action;
  boss.timer = timer;
  boss.shots = 0;
  boss.isExposed = action === 'stuck' || action === 'hurt';
}

export function updateBoss(dt, onTouch) {
  if (boss.action === 'gone' || boss.action === 'asleep') return;
  boss.time += dt;
  boss.timer -= dt;
  ACTIONS[boss.action](dt);
  if (boss.action === 'gone') return;
  glowBoss(model, { time: boss.time, isExposed: boss.isExposed, isRaging: isBossRaging() });
  moveModel();
  touchPlayer(onTouch);
}

function touchPlayer(onTouch) {
  if (!boss.alive || player.y > 4) return;
  const dx = player.x - boss.x;
  const dz = player.z - boss.z;
  const distance = Math.hypot(dx, dz) || 1;
  if (distance < 2.1) onTouch(dx / distance, dz / distance);
}

const pose = (name, dt, speed) => poseBoss(model, name, { dt, time: boss.time, speed });

function turnToPlayer(dt, speed = 3) {
  const wanted = Math.atan2(boss.x - player.x, boss.z - player.z);
  boss.yaw += wrapAngle(wanted - boss.yaw) * Math.min(1, dt * speed);
}

const ACTIONS = {
  walk(dt) {
    turnToPlayer(dt);
    const dx = player.x - boss.x;
    const dz = player.z - boss.z;
    const distance = Math.hypot(dx, dz) || 1;
    const speed = isBossRaging() ? BOSS.rageSpeed : BOSS.speed;
    const approach = clamp((distance - 7) / 4, -0.6, 1);
    const moveX = (dx / distance) * approach + (-dz / distance) * boss.side * 0.5;
    const moveZ = (dz / distance) * approach + (dx / distance) * boss.side * 0.5;
    boss.x += moveX * speed * dt;
    boss.z += moveZ * speed * dt;
    const fromCenter = Math.hypot(boss.x, boss.z);
    const { arena } = level.boss;
    if (fromCenter > arena) {
      boss.x *= arena / fromCenter;
      boss.z *= arena / fromCenter;
      boss.side *= -1;
    }
    const before = Math.floor(boss.stride / Math.PI);
    boss.stride += dt * speed * 1.5;
    if (Math.floor(boss.stride / Math.PI) !== before) sound.stomp();
    poseBoss(model, 'stand', { dt, time: boss.time, speed: 8, stride: boss.stride });
    if (boss.timer <= 0) chooseAttack();
  },

  throw(dt) {
    turnToPlayer(dt, 6);
    const isAiming = boss.timer > 0;
    pose(isAiming ? 'windup' : 'release', dt, isAiming ? 7 : 16);
    if (isAiming) return;
    if (boss.shots === 0) {
      boss.shots = 1;
      spot.set(0, -2.4, -0.4).applyMatrix4(model.joints.elbowRight.matrixWorld);
      throwChunks(spot, isBossRaging() ? 4 : 2);
    }
    if (boss.timer < -0.7) rest();
  },

  slam(dt) {
    if (boss.timer > 0.25) turnToPlayer(dt, 4);
    pose(boss.timer > 0 ? 'raise' : 'stuck', dt, boss.timer > 0 ? 6 : 22);
    if (boss.timer > -0.12) return;
    sound.slam();
    const reach = 3.2;
    const x = boss.x - Math.sin(boss.yaw) * reach;
    const z = boss.z - Math.cos(boss.yaw) * reach;
    burst(x, 0.4, z, 50, 8, 0.32);
    startShockwave(x, z);
    enter('stuck', isBossRaging() ? BOSS.stuckTime * 0.8 : BOSS.stuckTime);
  },

  stuck(dt) {
    pose('stuck', dt, 10);
    if (boss.timer <= 0) rest();
  },

  rain(dt) {
    pose('roar', dt, 8);
    const wanted = Math.min(BOSS.rainCount, Math.floor((1.6 - boss.timer) / 0.16));
    while (boss.shots < wanted) {
      boss.shots += 1;
      dropIcicle(boss.shots);
    }
    if (boss.timer <= 0) rest();
  },

  summon(dt) {
    pose('roar', dt, 8);
    if (boss.shots === 0 && boss.timer < 0.8) {
      boss.shots = 1;
      summonEnemies(BOSS.minions[boss.phase - 2]);
    }
    if (boss.timer <= 0) rest();
  },

  // Jääpuikko putosi niskaan
  hurt(dt) {
    pose('kneel', dt, 9);
    if (boss.timer <= 0) rest();
  },

  dying(dt) {
    pose('kneel', dt, 2.4);
    const share = clamp(1 - boss.timer / BOSS.deathTime, 0, 1);
    model.root.scale.setScalar(1 - share * 0.25);
    const wanted = Math.floor(share * 14);
    while (boss.shots < wanted) {
      boss.shots += 1;
      burst(boss.x + spread(1.8), 1 + Math.random() * 4, boss.z + spread(1.8), 18, 6, 0.3);
      if (boss.shots % 4 === 0) sound.creak();
    }
    if (boss.timer > 0) return;
    for (let i = 0; i < 4; i++) burst(boss.x, 1 + i * 1.2, boss.z, 60, 10, 0.45);
    sound.crash();
    model.root.visible = false;
    boss.action = 'gone';
  },
};

function rest() {
  const [min, max] = isBossRaging() ? BOSS.rageRest : BOSS.rest;
  boss.side = Math.random() < 0.5 ? -1 : 1;
  enter('walk', between(min, max));
}

function chooseAttack() {
  const isPlayerHigh = player.y > 2.2;
  const options = ['throw'];
  if (!isPlayerHigh) options.push('slam', 'slam');
  else options.push('throw');
  if (isBossRaging()) options.push('rain');
  const fresh = options.filter((name) => name !== boss.lastAttack);
  const next = (fresh.length ? fresh : options)[
    Math.floor(Math.random() * (fresh.length || options.length))
  ];
  boss.lastAttack = next;
  if (next === 'throw') enter('throw', 0.85);
  if (next === 'slam') {
    enter('slam', 0.95);
    sound.roar(0.5);
  }
  if (next === 'rain') {
    enter('rain', 1.6);
    sound.roar(0.8);
  }
}

// Palauttaa todellisen vahingon. Paljas sydän ottaa moninkertaisesti.
export function damageBoss(amount, partName) {
  if (!boss.alive) return 0;
  const isHeart = partName === 'heart' && boss.isExposed;
  const factor = isHeart ? BOSS.heartFactor : partName === 'head' ? BOSS.headFactor : 1;
  const damage = Math.min(boss.health, amount * factor);
  boss.health -= damage;
  if (boss.health <= 0) die();
  else checkPhase();
  return damage;
}

// Putoava jääpuikko murskaa Kalman polvilleen
export function crushBoss() {
  if (!boss.alive) return;
  damageBoss(CFG.hanging.bossDamage, 'chest');
  if (!boss.alive) return;
  sound.bossHurt();
  enter('hurt', 2.6);
}

function checkPhase() {
  const share = boss.health / BOSS.health;
  const phase = share > BOSS.phases[0] ? 1 : share > BOSS.phases[1] ? 2 : 3;
  if (phase === boss.phase) return;
  boss.phase = phase;
  enter('summon', 1.7);
  sound.roar(1);
}

function die() {
  boss.alive = false;
  boss.phase = 1;
  enter('dying', BOSS.deathTime);
  stopShockwave();
  sound.bossDeath();
}
