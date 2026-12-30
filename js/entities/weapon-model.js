// Lumilingon ja käsien ulkonäkö. Mekaniikka on tiedostossa weapon.js.
// Lingon omat mitat: kelkka on takana kohdassa z = 0 ja kiskon kärki kohdassa z = -RAIL.
import * as THREE from 'three';
import { CFG } from '../config.js';
import { clamp } from '../core/math.js';
import { addBox, paint } from '../core/shapes.js';
import { createBow, shapeBow } from './bow-model.js';
import { drawAmount, loadedAmount, swapAmount, weapon } from './weapon.js';

const PLACE = CFG.weapon;
const BOW = { x: 0.2, y: -0.17, z: -0.6, turn: 0.07, roll: -0.42 };
const RAIL = 0.44;
const TRAVEL = 0.38; // kelkan matka kiskolla
const VIEW_SCALE = 0.4; // pienennys kameran ympäri: sama koko ruudulla, mutta ei uppoa seiniin

const FORWARD = new THREE.Vector3(0, 0, 1);
const from = new THREE.Vector3();
const to = new THREE.Vector3();
const along = new THREE.Vector3();

const view = new THREE.Group();
const launcher = new THREE.Group();
const hookArm = new THREE.Group();
const bowHolder = new THREE.Group();
const stringHand = new THREE.Group();
const sled = new THREE.Group();
const latch = new THREE.Group();
const winch = new THREE.Group();
const sides = []; // vasen ja oikea puoli: kaaren osat, kärki ja kuminauha
let ball;
let bow;
let time = 0;

let hookArmRaise = 0;
let swayX = 0;
let swayY = 0;
let lastYaw = 0;
let lastPitch = 0;

export function initWeaponModel(camera) {
  const wood = paint(0x9a6238, 0.12);
  const darkWood = paint(0x5e3a24, 0.1);
  const steel = paint(0xaebbd2, 0.15);
  const iron = paint(0x46516b, 0.1);
  const rubber = paint(0xff8a3d, 0.45);
  const coat = paint(0x23407a);
  const mitten = paint(0xe0483e, 0.1);
  const materials = { wood, darkWood, steel, iron, rubber, coat, mitten };

  buildRail(materials);
  buildLimbs(materials);
  buildSled(materials);
  buildLatchAndWinch(materials);
  buildRightHand(materials);
  buildHookArm(materials);

  launcher.add(sled, latch, winch);
  buildBow(materials);
  view.add(launcher, bowHolder, hookArm);
  view.scale.setScalar(VIEW_SCALE);
  camera.add(view);
}

// Puinen tukki, jonka päällä on kaksi teräskiskoa ja ura
function buildRail({ wood, darkWood, steel, iron }) {
  addBox(launcher, wood, 0, -0.034, -RAIL / 2 + 0.02, 0.05, 0.036, RAIL + 0.1);
  addBox(launcher, darkWood, 0, -0.014, -RAIL / 2, 0.022, 0.006, RAIL);
  for (const side of [-1, 1]) {
    addBox(launcher, steel, side * 0.019, -0.009, -RAIL / 2, 0.009, 0.016, RAIL);
  }
  for (const z of [-0.1, -0.24]) addBox(launcher, iron, 0, -0.034, z, 0.056, 0.042, 0.014);
  addBox(launcher, iron, 0, -0.03, -RAIL + 0.012, 0.076, 0.05, 0.034);
}

// Taipuvat kaaret, niiden kärjet ja kuminauhat. Paikat lasketaan funktiossa shape.
function buildLimbs({ wood, darkWood, rubber }) {
  for (const side of [-1, 1]) {
    sides.push({
      side,
      inner: addBox(launcher, wood, 0, 0, 0, 1, 1, 1),
      outer: addBox(launcher, darkWood, 0, 0, 0, 1, 1, 1),
      tip: addBox(launcher, rubber, 0, 0, 0, 0.02, 0.028, 0.02),
      band: addBox(launcher, rubber, 0, 0, 0, 1, 1, 1),
    });
  }
}

function buildSled({ iron, rubber }) {
  addBox(sled, iron, 0, 0.002, 0.008, 0.05, 0.012, 0.05);
  addBox(sled, rubber, 0, 0.02, 0.032, 0.056, 0.036, 0.012);
  ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.031, 1), paint(0xffffff, 0.2));
  ball.position.set(0, 0.036, -0.006);
  sled.add(ball);
}

function buildLatchAndWinch({ steel }) {
  latch.position.set(0, -0.012, 0.056);
  addBox(latch, steel, 0, 0.018, 0, 0.014, 0.036, 0.012);
  winch.position.set(-0.042, -0.026, 0.03);
  addBox(winch, steel, 0, 0, 0, 0.012, 0.052, 0.014);
  addBox(winch, steel, 0, 0, 0, 0.012, 0.014, 0.052);
}

function buildRightHand({ darkWood, mitten, coat }) {
  addBox(launcher, darkWood, 0, -0.075, 0, 0.03, 0.07, 0.036);
  addBox(launcher, mitten, 0.004, -0.085, 0.004, 0.062, 0.062, 0.066);
  const sleeve = addBox(launcher, coat, 0.045, -0.15, 0.13, 0.075, 0.075, 0.24);
  sleeve.rotation.set(0.45, 0.3, 0);
}

// Jousi, sitä pitelevä käsi ja jännettä vetävä käsi
function buildBow({ mitten, coat }) {
  bow = createBow();
  addBox(bowHolder, mitten, 0.004, -0.004, 0.02, 0.06, 0.075, 0.055);
  const sleeve = addBox(bowHolder, coat, 0.06, -0.12, 0.13, 0.07, 0.07, 0.26);
  sleeve.rotation.set(0.75, 0.35, 0);
  addBox(stringHand, mitten, 0, 0, 0.03, 0.06, 0.06, 0.06);
  const pullArm = addBox(stringHand, coat, 0.07, -0.05, 0.17, 0.07, 0.07, 0.26);
  pullArm.rotation.set(0.25, 0.45, 0);
  bowHolder.add(bow.root, stringHand);
}

function buildHookArm({ coat, mitten, iron, rubber }) {
  addBox(hookArm, coat, 0, 0, 0.12, 0.075, 0.075, 0.24);
  addBox(hookArm, mitten, 0, 0, -0.03, 0.08, 0.075, 0.08);
  addBox(hookArm, iron, 0, 0.045, -0.06, 0.045, 0.05, 0.16);
  addBox(hookArm, rubber, 0, 0.045, -0.15, 0.065, 0.022, 0.022);
}

export function showWeapon(isVisible) {
  view.visible = isVisible;
}

// Köyden alkupää kameran koordinaateissa
export const ropeStart = (out) => out.set(-0.2, -0.13, -0.6).multiplyScalar(VIEW_SCALE);

// Venyttää laatikon kahden pisteen väliin
function stretchBetween(mesh, start, end, w, h) {
  along.subVectors(end, start);
  const length = along.length() || 1e-4;
  mesh.position.addVectors(start, end).multiplyScalar(0.5);
  mesh.scale.set(w, h, length);
  mesh.quaternion.setFromUnitVectors(FORWARD, along.divideScalar(length));
}

// draw: 1 = nauha viritettynä, 0 = lauennut
function shape(draw) {
  const tension = Math.max(0, draw);
  sled.position.z = -TRAVEL * (1 - draw);
  latch.rotation.x = draw > 0.97 ? 0 : 0.9;
  winch.rotation.x = draw * 7;
  for (const part of sides) shapeSide(part, tension);
  shapeBall();
}

function shapeSide({ side, inner, outer, tip, band }, tension) {
  // Kaari taipuu taakse, kun nauha on kireällä
  from.set(side * 0.03, -0.022, -RAIL + 0.01);
  to.set(side * 0.1, -0.008, -RAIL - 0.012 + 0.012 * tension);
  stretchBetween(inner, from, to, 0.022, 0.03);
  from.copy(to);
  to.set(side * (0.165 - 0.028 * tension), 0.012, -RAIL + 0.012 + 0.06 * tension);
  stretchBetween(outer, from, to, 0.016, 0.024);
  tip.position.copy(to);

  // Venyessään nauha ohenee
  const thickness = 0.013 - 0.005 * tension;
  from.set(side * 0.026, 0.02, sled.position.z + 0.03);
  stretchBetween(band, to, from, thickness, thickness);
}

// Uusi pallo putoaa kelkkaan virityksen aikana. Jättipallo näkyy isompana laukaisun ajan.
function shapeBall() {
  const loaded = loadedAmount();
  const isGiant = weapon.isGiant && !weapon.hasLaunched;
  ball.visible = loaded > 0;
  ball.scale.setScalar(Math.max(0.01, loaded) * (isGiant ? 2.1 : 1));
  ball.position.y = (isGiant ? 0.068 : 0.036) + (1 - loaded) * 0.05;
}

export function poseWeapon(dt, { yaw, pitch, bob, isHooking, isCalm }) {
  time += dt;
  const isBow = weapon.kind === 'bow';
  launcher.visible = !isBow;
  bowHolder.visible = isBow;
  if (isBow) shapeBow(bow, drawAmount(), loadedAmount(), time);
  else shape(drawAmount());
  updateSway(dt, yaw, pitch, isCalm);
  hookArmRaise += ((isHooking ? 1 : 0) - hookArmRaise) * Math.min(1, dt * 16);

  const kick = isCalm ? weapon.kick * 0.3 : weapon.kick;
  const lowered = swapAmount() * 0.42; // vaihdossa ase käy ruudun alapuolella
  const y = swayY + bob * 0.006 - lowered;
  launcher.position.set(PLACE.x + swayX, PLACE.y + y, PLACE.z + kick * 0.03);
  launcher.rotation.set(PLACE.tilt + kick * 0.05, PLACE.turn + swayX * 0.8, PLACE.roll);

  bowHolder.position.set(BOW.x + swayX, BOW.y + y, BOW.z + kick * 0.02);
  bowHolder.rotation.set(kick * 0.06, BOW.turn + swayX * 0.8, BOW.roll);
  stringHand.position.z = 0.03 + 0.2 * Math.max(0, drawAmount());

  // Vasen käsi nousee esiin vain koukkua käytettäessä
  hookArm.visible = hookArmRaise > 0.02;
  hookArm.position.set(-0.24, -0.46 + hookArmRaise * 0.26 - bob * 0.006, -0.46);
  hookArm.rotation.set(0.1, -0.12, 0);
}

// Ase seuraa katsetta pienellä viiveellä
function updateSway(dt, yaw, pitch, isCalm) {
  const turned = yaw - lastYaw;
  const tilted = pitch - lastPitch;
  lastYaw = yaw;
  lastPitch = pitch;
  if (isCalm) {
    swayX = 0;
    swayY = 0;
    return;
  }
  const isJump = Math.abs(turned) > 1; // uusi kierros kääntää katseen kerralla
  const settle = Math.exp(-12 * dt);
  swayX = clamp(swayX * settle + (isJump ? 0 : turned * 0.05), -0.03, 0.03);
  swayY = clamp(swayY * settle - tilted * 0.05, -0.03, 0.03);
}
