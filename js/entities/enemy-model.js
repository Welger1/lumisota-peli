// Lumiukon ulkonäkö ja asento. Tekoäly on tiedostossa enemy-ai.js.
import * as THREE from 'three';
import { CFG } from '../config.js';
import { createMonk } from './monk-model.js';
import { createVillager } from './villager-model.js';
import { createZombie } from './zombie-model.js';

const shadow = new THREE.MeshBasicMaterial({
  color: 0x24345c,
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
});
const shadowShape = new THREE.CircleGeometry(0.62, 16).rotateX(-Math.PI / 2);

export function createEnemyModel(kind, number) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const throwArm = new THREE.Group();
  const leftArm = new THREE.Group();
  throwArm.position.set(0.46, 1, 0);
  leftArm.position.set(-0.46, 1, 0);
  body.add(throwArm, leftArm);

  // Kaikki asut ovat samassa mallissa. Kenttä valitsee, mikä niistä näytetään.
  const looks = {
    villager: createVillager(kind, number),
    monk: createMonk(kind, number),
    frost: createZombie(kind, number),
  };
  for (const look of Object.values(looks)) {
    body.add(look.body);
    throwArm.add(look.arm, look.ball, look.candle);
    leftArm.add(look.left);
  }

  const groundShadow = new THREE.Mesh(shadowShape, shadow);
  root.add(body, groundShadow);
  return { root, body, throwArm, groundShadow, looks };
}

// style on 'monk' kirkossa, 'frost' kellarissa ja muuten 'villager'.
// Joka toinen kaapu-ukko heittää kynttilöitä.
export function dressEnemy(enemy, style = 'villager') {
  enemy.throwsCandles = style === 'monk' && enemy.kind === 'normal' && enemy.number % 2 === 0;
  for (const [name, look] of Object.entries(enemy.model.looks)) {
    const isWorn = name === style;
    look.body.visible = isWorn;
    look.arm.visible = isWorn;
    look.left.visible = isWorn;
    look.ball.visible = isWorn && !enemy.throwsCandles;
    look.candle.visible = isWorn && enemy.throwsCandles;
  }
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
