// Jääpuikkojousi: hohtavat jääkaaret, riimut ja nuolena jääpuikko.
// Mitat: kahva on origossa, nuoli lentää miinus-z-suuntaan ja kaaret ovat pystyssä.
import * as THREE from 'three';
import { addBox, paint } from '../core/shapes.js';

const FORWARD = new THREE.Vector3(0, 0, 1);
const from = new THREE.Vector3();
const to = new THREE.Vector3();
const along = new THREE.Vector3();

// Kaaren pisteet kahvasta kärkeen: korkeus ja etäisyys eteen levossa sekä taipuma viritettynä
const CURVE = [
  { y: 0.055, z: 0, bend: 0 },
  { y: 0.12, z: -0.035, bend: 0.004 },
  { y: 0.19, z: -0.05, bend: 0.018 },
  { y: 0.255, z: -0.035, bend: 0.045 },
  { y: 0.305, z: -0.002, bend: 0.075 },
];
const TIP = { y: 0.33, z: -0.045, bend: 0.085 };
const STRING_REST = 0.03;
const DRAW = 0.2; // jänteen matka taakse

function stretch(mesh, start, end, w, d) {
  along.subVectors(end, start);
  const length = along.length() || 1e-4;
  mesh.position.addVectors(start, end).multiplyScalar(0.5);
  mesh.scale.set(w, d, length * 1.08);
  mesh.quaternion.setFromUnitVectors(FORWARD, along.divideScalar(length));
}

function createMaterials() {
  return {
    ice: new THREE.MeshLambertMaterial({
      color: 0x9fe4ff,
      emissive: 0x2f8fd0,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.88,
    }),
    core: new THREE.MeshBasicMaterial({ color: 0xd8fbff, fog: false }),
    frost: paint(0xeaf8ff, 0.4),
    silver: paint(0xb9c6da, 0.3),
    leather: paint(0x352b4a, 0.15),
    rune: new THREE.MeshBasicMaterial({ color: 0xa884ff, fog: false }),
  };
}

export function createBow() {
  const root = new THREE.Group();
  const materials = createMaterials();
  const { ice, core, frost, silver, leather, rune } = materials;

  // Kahva, hopeahelat ja riimukivi
  addBox(root, leather, 0, 0, 0.004, 0.026, 0.1, 0.034);
  for (const y of [-0.055, 0.055]) addBox(root, silver, 0, y, 0, 0.034, 0.018, 0.044);
  addBox(root, rune, -0.016, 0.004, -0.004, 0.006, 0.022, 0.022);
  addBox(root, silver, -0.014, 0.004, -0.004, 0.005, 0.036, 0.032);

  const sides = [1, -1].map((side) => {
    const segments = CURVE.map((_, i) => ({
      shell: addBox(root, ice, 0, 0, 0, 1, 1, 1),
      vein: addBox(root, core, 0, 0, 0, 1, 1, 1),
      width: 0.034 - i * 0.0045,
    }));
    const thorns = [0.13, 0.2, 0.27].map((height, i) => ({
      height,
      mesh: addBox(root, frost, 0, 0, 0, 0.011, 0.016, 0.05 - i * 0.008),
    }));
    const string = addBox(root, core, 0, 0, 0, 1, 1, 1);
    return { side, segments, thorns, string };
  });

  // Nuoli: kerroksittain kapeneva jääpuikko ja huurresulat
  const arrow = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    addBox(
      arrow,
      i % 2 ? frost : ice,
      0,
      0,
      -0.06 - i * 0.07,
      0.03 - i * 0.005,
      0.03 - i * 0.005,
      0.074,
    );
  }
  addBox(arrow, core, 0, 0, -0.18, 0.007, 0.007, 0.4);
  for (const [x, y] of [
    [0.02, 0],
    [-0.02, 0],
    [0, 0.02],
  ]) {
    addBox(arrow, frost, x, y, 0.005, x ? 0.026 : 0.005, y ? 0.026 : 0.005, 0.05);
  }
  root.add(arrow);

  const bow = { root, sides, arrow, materials };
  shapeBow(bow, 1, 1, 0);
  return bow;
}

// Pelkkä malli arkkua varten
export const createBowMesh = () => createBow().root;

// draw: 1 = viritetty, 0 = lauennut. loaded: 0..1, kuinka valmis uusi nuoli on.
export function shapeBow({ sides, arrow, materials }, draw, loaded, time) {
  const tension = Math.max(0, draw);
  const pull = STRING_REST + DRAW * draw;
  for (const { side, segments, thorns, string } of sides) {
    segments.forEach(({ shell, vein, width }, i) => {
      const start = CURVE[i];
      const end = CURVE[i + 1] ?? TIP;
      from.set(0, side * start.y, start.z + start.bend * tension);
      to.set(0, side * end.y, end.z + end.bend * tension);
      stretch(shell, from, to, width * 0.8, width);
      stretch(vein, from, to, width * 0.24, width * 1.06);
    });
    for (const { height, mesh } of thorns) {
      const i = CURVE.findIndex((point) => point.y > height) - 1;
      const point = CURVE[Math.max(0, i)];
      mesh.position.set(0, side * height, point.z - 0.03 + point.bend * tension);
      mesh.rotation.x = side * 0.6;
    }
    from.set(0, side * TIP.y, TIP.z + TIP.bend * tension);
    to.set(0, 0, pull);
    stretch(string, from, to, 0.0045, 0.0045);
  }
  arrow.visible = loaded > 0.02;
  arrow.scale.set(loaded, loaded, Math.max(0.05, loaded));
  arrow.position.z = pull;
  // Riimu hehkuu kirkkaammin, kun jousi on viritetty
  const glow = 0.55 + tension * 0.45 + Math.sin(time * 5) * 0.08;
  materials.rune.color.set(0xa884ff).multiplyScalar(glow);
  materials.ice.emissiveIntensity = 0.35 + tension * 0.35;
}
