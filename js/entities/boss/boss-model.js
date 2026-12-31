// Kalman ulkonäkö: jäätynyt, ihmismäinen hirviö, joka oli joskus lumiukko.
// Nivelet ovat ryhmiä, joita boss-poses.js kääntää. Kasvot osoittavat miinus-z-suuntaan.
// Vartalo on tiedostossa boss-body.js, pää tiedostossa boss-head.js ja raajat boss-limbs.js.
import * as THREE from 'three';
import { Clay } from '../../core/clay.js';
import { buildCape, buildHips, buildTorso } from './boss-body.js';
import { buildHead, buildJaw } from './boss-head.js';
import { buildBoneArm, buildIceArm, buildLeg } from './boss-limbs.js';
import { glowing } from './boss-materials.js';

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
  buildHead(head, eyes);
  buildJaw(jaw);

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
  const frozen = new THREE.MeshPhongMaterial({
    color: 0x5a9cc4,
    emissive: 0x1f527c,
    emissiveIntensity: 0.22,
    specular: 0x5f94b4,
    shininess: 80,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    vertexColors: true,
  });
  const clay = new Clay();
  const lump = { rough: 0.22, detail: 9, isFaceted: true, speckle: 0.2 };
  clay.ball(frozen, [0, 4.8, -0.5], [7.4, 12.2, 6.2], lump);
  clay.ball(frozen, [-2.1, 1.7, -1.4], [3.4, 4.6, 3.8], lump);
  clay.ball(frozen, [2.1, 1.5, -1.6], [3.6, 4, 4], lump);
  return clay.into(new THREE.Group());
}
