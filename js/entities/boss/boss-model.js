// Kalman ulkonäkö: jäätynyt, ihmismäinen hirviö, joka oli joskus lumiukko.
// Nivelet ovat ryhmiä, joita boss-poses.js kääntää. Kasvot osoittavat miinus-z-suuntaan.
import * as THREE from 'three';
import { addBox, paint } from '../../core/shapes.js';

// Sävyt ovat tummia, koska valtaistuimen ja sydämen valot kirkastavat ne
const flesh = paint(0x4d6660, 0.08);
const paleFlesh = paint(0x6f8580, 0.08);
const rot = paint(0x35493a, 0.08);
const bone = paint(0x94886a, 0.12);
const ice = paint(0x4584b4, 0.22);
const darkIce = paint(0x1f4a78, 0.25);
const cloth = paint(0x35244a, 0.14);
const iron = paint(0x2c313d, 0.1);
const coal = paint(0x10131a);
const carrot = paint(0xb5561f, 0.2);
const glowing = (color) => new THREE.MeshBasicMaterial({ color, fog: false });

export function createBossModel() {
  const root = new THREE.Group();
  const eyes = glowing(0x6fe8ff);
  const heart = glowing(0xff3b4e);
  const joints = {};

  // Luo nivelen vanhempansa sisään
  const joint = (name, parent, x, y, z) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);
    joints[name] = group;
    return group;
  };

  const hips = joint('hips', root, 0, 3.2, 0);
  buildHips(hips);
  for (const side of [-1, 1]) {
    const name = side < 0 ? 'Left' : 'Right';
    const thigh = joint(`thigh${name}`, hips, side * 0.72, -0.2, 0);
    const shin = joint(`shin${name}`, thigh, 0, -1.45, 0);
    buildLeg(thigh, shin, side);
  }

  const torso = joint('torso', hips, 0, 0.35, 0);
  const heartMesh = buildTorso(torso, heart);
  buildCape(torso);
  const head = joint('head', torso, 0, 3.5, -0.35);
  const jaw = joint('jaw', head, 0, 0.32, 0.1);
  buildHead(head, jaw, eyes);

  const armLeft = joint('armLeft', torso, -1.95, 2.75, 0);
  const elbowLeft = joint('elbowLeft', armLeft, 0, -1.9, 0);
  buildBoneArm(armLeft, elbowLeft);
  const armRight = joint('armRight', torso, 1.95, 2.75, 0);
  const elbowRight = joint('elbowRight', armRight, 0, -1.8, 0);
  buildIceArm(armRight, elbowRight);

  const light = new THREE.PointLight(0xff4a50, 0, 16);
  light.position.set(0, 1.9, -1.6);
  torso.add(light);

  const shadow = createShadow();
  const shell = createShell();
  root.add(shadow, shell);
  return { root, joints, eyes, heart, heartMesh, light, shell, shadow };
}

function createShadow() {
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(2.3, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0x05080f,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  shadow.position.y = 0.12;
  return shadow;
}

// Jäälohkare, jonka sisällä Kalma nukkuu ennen esittelyä
function createShell() {
  const shell = new THREE.Group();
  const frozen = new THREE.MeshLambertMaterial({
    color: 0x5a9cc4,
    emissive: 0x1f527c,
    emissiveIntensity: 0.3,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  addBox(shell, frozen, 0, 4.4, -0.5, 5.8, 8.8, 4.6);
  addBox(shell, frozen, -1.9, 2, -1.5, 2.6, 4, 3);
  addBox(shell, frozen, 1.8, 1.7, -1.7, 2.8, 3.4, 3.2);
  addBox(shell, frozen, 0.4, 9.4, -0.4, 3.6, 1.6, 3.4);
  return shell;
}

function buildHips(hips) {
  addBox(hips, rot, 0, 0, 0, 1.9, 0.75, 1.15);
  addBox(hips, iron, 0, 0.3, 0, 2.05, 0.26, 1.3);
  addBox(hips, bone, 0, 0.3, -0.7, 0.5, 0.42, 0.16);
  // Repaleinen lannevaate
  for (const [x, length] of [
    [-0.75, 1.3],
    [-0.38, 1.7],
    [0, 1.2],
    [0.38, 1.9],
    [0.76, 1.4],
  ]) {
    addBox(hips, cloth, x, -0.1 - length / 2, -0.62, 0.34, length, 0.1);
    addBox(hips, cloth, x, -0.1 - length / 2.4, 0.62, 0.34, length * 0.9, 0.1);
  }
}

function buildLeg(thigh, shin, side) {
  addBox(thigh, side < 0 ? flesh : rot, 0, -0.7, 0, 0.86, 1.45, 0.92);
  addBox(thigh, ice, side * 0.3, -0.4, -0.36, 0.42, 0.7, 0.42);
  addBox(shin, bone, 0, -0.62, 0, 0.42, 1.3, 0.44);
  addBox(shin, flesh, 0, -0.42, 0.14, 0.66, 0.7, 0.5);
  addBox(shin, darkIce, 0, 0.02, -0.18, 0.72, 0.46, 0.62);
  // Jalkaterä ja kynnet
  addBox(shin, rot, 0, -1.36, -0.28, 0.92, 0.36, 1.3);
  for (const toe of [-0.3, 0, 0.3]) addBox(shin, bone, toe, -1.42, -1.02, 0.18, 0.2, 0.36);
}

// Ylävartalo, jonka auki revenneen rintakehän takana hehkuu sydän
function buildTorso(torso, heart) {
  // Selkäranka ja vatsa
  for (let i = 0; i < 4; i++) addBox(torso, bone, 0, 0.1 + i * 0.36, 0.25, 0.5, 0.26, 0.46);
  addBox(torso, rot, 0, 0.35, 0.05, 1.5, 0.7, 0.95);
  addBox(torso, flesh, -0.5, 0.85, 0.05, 0.6, 0.6, 0.9);

  // Selkä ja kyljet jättävät rinnan auki
  addBox(torso, flesh, 0, 2, 0.62, 3.1, 2.2, 0.7);
  addBox(torso, flesh, -1.35, 2, -0.1, 0.55, 2, 1.5);
  addBox(torso, rot, 1.35, 2, -0.1, 0.55, 2, 1.5);
  addBox(torso, coal, 0, 1.95, 0.2, 2.2, 1.9, 0.3);
  const heartMesh = addBox(torso, heart, 0.1, 1.85, -0.2, 0.72, 0.8, 0.6);
  for (let i = 0; i < 4; i++) {
    const y = 1.2 + i * 0.44;
    const reach = i === 1 ? 0.62 : 0.86;
    addBox(torso, bone, -0.78, y, -0.82, reach, 0.17, 0.2);
    addBox(torso, bone, 0.8, y + 0.06, -0.82, 0.8 - (i % 2) * 0.24, 0.17, 0.2);
  }
  addBox(torso, bone, 0, 2.75, -0.8, 0.26, 0.5, 0.2);

  // Hartiat, niska ja olkapäiden jääpiikit
  addBox(torso, paleFlesh, 0, 3.05, 0.1, 3.9, 0.75, 1.5);
  addBox(torso, flesh, 0, 3.45, -0.05, 1.1, 0.5, 0.9);
  for (const [x, y, height, lean] of [
    [-1.7, 3.4, 0.9, 0.35],
    [-1.2, 3.5, 0.6, 0.15],
    [1.35, 3.5, 1.1, -0.2],
    [1.85, 3.4, 1.7, -0.45],
    [2.25, 3.1, 1.1, -0.8],
  ]) {
    const spike = addBox(torso, ice, x, y + height / 2, 0.15, 0.36, height, 0.36);
    spike.rotation.z = lean;
    const tip = addBox(torso, darkIce, x - lean * height, y + height * 1.05, 0.15, 0.18, 0.5, 0.18);
    tip.rotation.z = lean;
  }
  // Lumiukkoajan muisto: hiilinapit ja kaulahuivin riekaleet
  addBox(torso, coal, 0, 0.6, -0.46, 0.24, 0.24, 0.12);
  addBox(torso, coal, 0.05, 0.14, -0.46, 0.22, 0.22, 0.12);
  const scarf = paint(0x7d2230, 0.2);
  addBox(torso, scarf, 0, 3.42, -0.1, 1.35, 0.3, 1.15);
  addBox(torso, scarf, -0.62, 2.7, -0.92, 0.36, 1.4, 0.12).rotation.z = 0.12;
  return heartMesh;
}

function buildCape(torso) {
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.52;
    const length = 3.4 + ((i * 5) % 4) * 0.45;
    const strip = addBox(torso, cloth, x, 3 - length / 2, 1.08, 0.48, length, 0.1);
    strip.rotation.x = -0.09 - (i % 3) * 0.03;
  }
  addBox(torso, iron, -1.4, 3.15, -0.72, 0.5, 0.5, 0.16);
  addBox(torso, iron, 1.4, 3.15, -0.72, 0.5, 0.5, 0.16);
}

function buildHead(head, jaw, eyes) {
  // Kallo, otsa ja poskiluut
  addBox(head, paleFlesh, 0, 1.12, 0.05, 1.6, 1.1, 1.5);
  addBox(head, flesh, 0.52, 1.28, -0.06, 0.62, 0.78, 1.36);
  addBox(head, paleFlesh, 0, 1.3, -0.74, 1.66, 0.3, 0.26);
  addBox(head, bone, -0.62, 0.68, -0.6, 0.36, 0.3, 0.5);
  addBox(head, bone, 0.62, 0.68, -0.6, 0.36, 0.3, 0.5);
  addBox(head, paleFlesh, 0, 0.58, -0.42, 1.1, 0.26, 0.8);
  // Silmäkuopat ja hehkuvat silmät. Toinen on suurempi.
  addBox(head, coal, -0.38, 0.97, -0.72, 0.5, 0.42, 0.12);
  addBox(head, coal, 0.38, 0.97, -0.72, 0.42, 0.34, 0.12);
  addBox(head, eyes, -0.36, 0.95, -0.8, 0.26, 0.2, 0.08);
  addBox(head, eyes, 0.38, 0.97, -0.8, 0.17, 0.15, 0.08);
  addBox(head, flesh, -0.38, 1.21, -0.84, 0.62, 0.14, 0.16).rotation.z = -0.28;
  addBox(head, flesh, 0.38, 1.2, -0.84, 0.56, 0.14, 0.16).rotation.z = 0.32;
  // Mädäntynyt, katkennut porkkana
  addBox(head, carrot, 0, 0.78, -0.92, 0.26, 0.24, 0.5);
  addBox(head, rot, 0.03, 0.76, -1.2, 0.17, 0.16, 0.14);
  // Ylähampaat
  for (let i = 0; i < 6; i++) {
    addBox(head, bone, -0.42 + i * 0.17, 0.4, -0.78, 0.1, i % 2 ? 0.2 : 0.3, 0.1);
  }
  // Leuka
  addBox(jaw, bone, 0, -0.16, -0.36, 1.16, 0.26, 1.05);
  addBox(jaw, flesh, 0, -0.3, -0.12, 0.8, 0.2, 0.7);
  for (let i = 0; i < 5; i++) {
    addBox(jaw, bone, -0.36 + i * 0.18, 0.06, -0.82, 0.1, i % 2 ? 0.26 : 0.16, 0.1);
  }
  for (const [x, length] of [
    [-0.4, 0.5],
    [-0.12, 0.8],
    [0.2, 0.6],
    [0.44, 0.35],
  ]) {
    addBox(jaw, ice, x, -0.3 - length / 2, -0.72, 0.12, length, 0.12);
  }
  // Jääkruunu
  addBox(head, darkIce, 0, 1.72, 0.05, 1.76, 0.24, 1.66);
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    const height = 0.55 + ((i * 4) % 5) * 0.2;
    const x = Math.sin(angle) * 0.78;
    const z = 0.05 - Math.cos(angle) * 0.74;
    addBox(head, ice, x, 1.8 + height / 2, z, 0.26, height, 0.26);
    addBox(head, ice, x * 1.05, 1.9 + height, z * 1.05, 0.13, 0.34, 0.13);
  }
}

// Vasen käsi on pelkkää luuta ja päättyy pitkiin kynsiin
function buildBoneArm(arm, elbow) {
  addBox(arm, flesh, 0, -0.35, 0, 0.8, 0.9, 0.86);
  addBox(arm, bone, 0, -1.2, 0, 0.36, 1.4, 0.36);
  addBox(arm, cloth, -0.05, -0.75, 0, 0.94, 0.5, 0.98);
  addBox(elbow, bone, 0, 0, 0, 0.5, 0.4, 0.5);
  addBox(elbow, bone, -0.13, -1, 0, 0.2, 1.8, 0.26);
  addBox(elbow, bone, 0.15, -1, 0, 0.18, 1.8, 0.22);
  addBox(elbow, rot, 0, -1.95, 0, 0.7, 0.4, 0.5);
  for (const [x, length] of [
    [-0.28, 0.95],
    [-0.02, 1.2],
    [0.25, 1],
  ]) {
    addBox(elbow, bone, x, -2.1 - length / 4, -0.08, 0.15, length / 2, 0.17);
    addBox(elbow, ice, x, -2.1 - length * 0.72, -0.16, 0.12, length / 2, 0.13);
  }
}

// Oikea käsi on kasvanut valtavaksi jäänuijaksi
function buildIceArm(arm, elbow) {
  addBox(arm, rot, 0, -0.4, 0, 1.05, 1.1, 1.1);
  addBox(arm, flesh, 0, -1.25, 0, 0.85, 1.1, 0.9);
  addBox(arm, ice, 0.4, -0.6, 0.1, 0.5, 1.1, 0.7);
  addBox(elbow, darkIce, 0, -0.35, 0, 1.15, 1, 1.15);
  addBox(elbow, ice, 0, -1.35, 0, 1.5, 1.3, 1.5);
  addBox(elbow, darkIce, 0.1, -2.2, 0, 1.85, 0.9, 1.8);
  for (const [x, y, z, lean] of [
    [0.95, -1.3, 0, -1.1],
    [0.95, -2.1, 0.4, -1.3],
    [-0.95, -2.1, -0.2, 1.3],
    [0.2, -2.1, -1.1, 0],
    [0.1, -1.4, 0.9, 0],
  ]) {
    const spike = addBox(elbow, ice, x, y, z, 0.32, 0.95, 0.32);
    spike.rotation.set(z ? -Math.sign(z) * 1.1 : 0, 0, lean);
  }
  for (const [x, z] of [
    [-0.5, -0.5],
    [0.6, -0.5],
    [-0.4, 0.5],
    [0.6, 0.5],
  ]) {
    addBox(elbow, ice, x, -2.8, z, 0.36, 0.5, 0.36);
  }
}
