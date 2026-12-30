// Lumiukon ulkonäkö ja asento. Tekoäly on tiedostossa enemy-ai.js.
import * as THREE from 'three';
import { CFG } from '../config.js';
import { addBox, paint } from '../core/shapes.js';

const SWEATERS = {
  normal: [0xe0483e, 0x2f7fd6, 0xf2a93b, 0x8b4fc4],
  fast: [0x35c48d],
  big: [0x3a4157],
};

const snow = new THREE.MeshLambertMaterial({
  color: 0xf6f9ff,
  emissive: 0x7f93c4,
  emissiveIntensity: 0.25,
});
const dark = new THREE.MeshLambertMaterial({ color: 0x20263a });
const carrot = new THREE.MeshLambertMaterial({ color: 0xff7a1f, emissive: 0x802d00 });
const gold = paint(0xe8b64c, 0.35);
const wax = paint(0xf4ead2, 0.3);
const flame = new THREE.MeshBasicMaterial({ color: 0xffc860, fog: false });
const frostIce = paint(0x86cdf2, 0.35);
const coldEye = new THREE.MeshBasicMaterial({ color: 0x7ff4ff, fog: false });
const deadFlesh = paint(0x5d7a72, 0.15);
const ribBone = paint(0xdcd4bd, 0.2);
const robeCloth = {
  normal: paint(0x6b4a33, 0.16),
  fast: paint(0x7d2f34, 0.2),
  big: paint(0x3d2f57, 0.2),
};
const shadow = new THREE.MeshBasicMaterial({
  color: 0x24345c,
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
});
const shadowShape = new THREE.CircleGeometry(0.62, 16).rotateX(-Math.PI / 2);

// Päähineet erottavat tyypit toisistaan jo kaukaa. Uusi tyyppi tarvitsee tähän oman funktionsa.
const HATS = {
  normal(body, wool) {
    addBox(body, dark, 0, 1.79, 0, 0.8, 0.08, 0.8);
    addBox(body, wool, 0, 1.98, 0, 0.5, 0.32, 0.5);
  },
  fast(body, wool) {
    addBox(body, wool, 0, 1.82, 0, 0.7, 0.2, 0.7);
    addBox(body, wool, 0, 2, 0.1, 0.4, 0.2, 0.4);
    addBox(body, snow, 0, 2.15, 0.2, 0.22, 0.2, 0.22);
  },
  big(body) {
    for (const side of [-1, 1]) {
      const eyebrow = addBox(body, dark, side * 0.17, 1.7, -0.35, 0.22, 0.06, 0.05);
      eyebrow.rotation.z = side * 0.4;
    }
    addBox(body, carrot, 0, 1.82, 0, 0.5, 0.14, 0.5);
    addBox(body, carrot, 0, 1.98, 0, 0.3, 0.2, 0.3);
  },
};

export function createEnemyModel(kind, number) {
  const colors = SWEATERS[kind];
  const wool = paint(colors[number % colors.length], 0.25);
  const root = new THREE.Group();
  const body = new THREE.Group();

  // Alapallo, villapaita, pää, kaulahuivi, nenä ja silmät
  addBox(body, snow, 0, 0.3, 0, 1, 0.6, 1);
  addBox(body, wool, 0, 0.85, 0, 0.84, 0.55, 0.84);
  addBox(body, snow, 0, 1.45, 0, 0.66, 0.6, 0.66);
  addBox(body, wool, 0, 1.17, 0, 0.76, 0.16, 0.76);
  addBox(body, carrot, 0, 1.45, -0.46, 0.12, 0.12, 0.34);
  for (const side of [-1, 1]) addBox(body, dark, side * 0.16, 1.58, -0.34, 0.1, 0.12, 0.04);

  // Kaksi asua samassa mallissa. Kenttä valitsee, kumpi näytetään.
  const hat = new THREE.Group();
  const robe = new THREE.Group();
  HATS[kind](hat, wool);
  addRobe(robe, robeCloth[kind]);
  const frost = new THREE.Group();
  addFrost(frost);
  body.add(hat, robe, frost);

  const throwArm = new THREE.Group();
  throwArm.position.set(0.46, 1, 0);
  addBox(throwArm, dark, 0.06, 0, -0.32, 0.12, 0.12, 0.6);
  const handBall = new THREE.Group();
  const handCandle = new THREE.Group();
  if (kind !== 'fast') {
    addBox(handBall, snow, 0.06, 0.05, -0.66, 0.26, 0.26, 0.26);
    addBox(handCandle, wax, 0.06, 0.12, -0.66, 0.14, 0.42, 0.14);
    addBox(handCandle, flame, 0.06, 0.42, -0.66, 0.09, 0.16, 0.09);
  }
  throwArm.add(handBall, handCandle);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.46, 1, 0);
  addBox(leftArm, dark, -0.06, -0.05, -0.22, 0.12, 0.12, 0.5);

  body.add(throwArm, leftArm);
  const groundShadow = new THREE.Mesh(shadowShape, shadow);
  root.add(body, groundShadow);
  return { root, body, throwArm, groundShadow, hat, robe, frost, handBall, handCandle };
}

// Kellarin zombi: hehkuvat silmät, jääpiikit ja revennyt kylki
function addFrost(frost) {
  for (const side of [-1, 1]) {
    addBox(frost, coldEye, side * 0.16, 1.58, -0.37, 0.14, 0.12, 0.04);
    addBox(frost, frostIce, side * 0.45, 1.25, 0.05, 0.16, 0.5, 0.16).rotation.z = -side * 0.5;
  }
  for (const [x, z, height] of [
    [-0.2, 0.05, 0.4],
    [0.02, 0, 0.62],
    [0.22, 0.08, 0.34],
    [0, 0.26, 0.45],
  ]) {
    addBox(frost, frostIce, x, 1.74 + height / 2, z, 0.14, height, 0.14);
  }
  addBox(frost, deadFlesh, 0.2, 1.36, -0.32, 0.28, 0.26, 0.06);
  addBox(frost, deadFlesh, -0.24, 0.85, -0.42, 0.34, 0.42, 0.06);
  for (const y of [0.72, 0.86, 1]) addBox(frost, ribBone, -0.24, y, -0.46, 0.3, 0.06, 0.04);
}

// Kaapu, kultainen vyö ja huppu, joka jättää kasvot näkyviin
function addRobe(robe, cloth) {
  addBox(robe, cloth, 0, 0.38, 0, 1.08, 0.6, 1.08);
  addBox(robe, cloth, 0, 0.86, 0, 0.92, 0.5, 0.92);
  addBox(robe, cloth, 0, 1.18, 0, 0.86, 0.2, 0.86);
  addBox(robe, gold, 0, 0.68, 0, 0.98, 0.09, 0.98);
  addBox(robe, gold, 0.14, 0.45, -0.52, 0.08, 0.4, 0.08);
  addBox(robe, cloth, 0, 1.5, 0.3, 0.84, 0.72, 0.24);
  addBox(robe, cloth, 0, 1.84, 0.02, 0.84, 0.14, 0.76);
  for (const side of [-1, 1]) {
    addBox(robe, cloth, side * 0.38, 1.5, 0.04, 0.1, 0.62, 0.7);
    addBox(robe, cloth, side * 0.52, 1.02, -0.12, 0.22, 0.24, 0.44);
  }
}

// style on 'monk' kirkossa, 'frost' kellarissa ja muuten 'villager'. Joka toinen kaapu-ukko heittää kynttilöitä.
export function dressEnemy(enemy, style) {
  const { hat, robe, frost, handBall, handCandle } = enemy.model;
  const isMonk = style === 'monk';
  enemy.throwsCandles = isMonk && enemy.kind === 'normal' && enemy.number % 2 === 0;
  hat.visible = !isMonk && style !== 'frost';
  frost.visible = style === 'frost';
  robe.visible = isMonk;
  handBall.visible = !enemy.throwsCandles;
  handCandle.visible = enemy.throwsCandles;
}

// Siirtää mallin ja osumalaatikot lumiukon nykyiseen paikkaan
export function poseEnemy(enemy) {
  const { model, kind } = enemy;
  enemy.scale = currentScale(enemy);
  const s = enemy.scale;
  const pace = Math.min(1, Math.hypot(enemy.vx, enemy.vz) / 2);
  const hop = Math.abs(Math.sin(enemy.hopPhase)) * 0.28 * pace * s;

  model.root.position.set(enemy.x, enemy.y, enemy.z);
  model.root.rotation.y = enemy.yaw;
  model.root.scale.setScalar(s);
  model.body.position.y = hop / s;
  model.groundShadow.position.y = 0.09 / s;

  if (enemy.flinch > 0) model.body.rotation.x = enemy.flinch * (kind === 'big' ? 0.5 : 1.5);
  else model.body.rotation.x = kind === 'fast' ? -0.18 : 0;

  if (enemy.windup > 0) {
    const raised = Math.min(1, (CFG.enemy.windup - enemy.windup) * 5);
    model.throwArm.rotation.x = 2.1 * raised;
  } else {
    model.throwArm.rotation.x *= 0.8;
  }

  const neck = enemy.y + 1.15 * s + hop;
  setBox(enemy.bodyBox, enemy, 0.5 * s, enemy.y, neck);
  setBox(enemy.headBox, enemy, 0.4 * s, neck, enemy.y + 2.1 * s + hop);
}

// Iso ukko kutistuu osumista, joten näet miten taistelu etenee
function currentScale({ kind, type, health }) {
  if (kind !== 'big') return type.size;
  return type.size * (0.7 + (0.3 * health) / type.health);
}

function setBox(box, center, halfWidth, bottom, top) {
  box.x0 = center.x - halfWidth;
  box.x1 = center.x + halfWidth;
  box.z0 = center.z - halfWidth;
  box.z1 = center.z + halfWidth;
  box.y0 = bottom;
  box.y1 = top;
}
