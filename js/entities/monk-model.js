// Kirkon kaapu-ukko: laskostettu kaapu, köysivyö ja huppu, jonka alta kasvot kurkistavat.
// Kasvot osoittavat miinus-z-suuntaan. Mitat ovat samat kuin muilla lumiukoilla.
import * as THREE from 'three';
import { Clay, matte } from '../core/clay.js';

const snow = matte(0xeef3ff, 0.16);
const coal = matte(0x171b28);
const carrot = matte(0xff7a1f, 0.3);
const rope = matte(0xcfae72, 0.18);
const gold = matte(0xe8b64c, 0.35);
const wax = matte(0xf4ead2, 0.3);
const flame = new THREE.MeshBasicMaterial({ color: 0xffc860, fog: false });
const cloth = {
  normal: { robe: matte(0x6b4a33, 0.13, true), cape: matte(0x523625, 0.13, true) },
  fast: { robe: matte(0x7d2f34, 0.16, true), cape: matte(0x5c2027, 0.16, true) },
  big: { robe: matte(0x3d2f57, 0.18, true), cape: matte(0x2c2143, 0.18, true) },
};
const HEAD = [0, 1.47, -0.02];
const cache = new Map(); // muodot tehdään kerran tyyppiä kohti

export function createMonk(kind) {
  if (!cache.has(kind)) cache.set(kind, sculpt(kind));
  const parts = cache.get(kind);
  return Object.fromEntries(Object.entries(parts).map(([name, group]) => [name, group.clone()]));
}

function sculpt(kind) {
  const { robe, cape } = cloth[kind];
  const body = new Clay();
  addRobe(body, robe, cape);
  addFace(body, kind);
  addHood(body, cape);
  addDetails(body, kind);

  const arm = new Clay();
  addSleeve(arm, robe, 0.05);
  const left = new Clay();
  addSleeve(left, robe, -0.05);

  const ball = new Clay();
  const candle = new Clay();
  if (kind !== 'fast') {
    ball.ball(snow, [0.06, 0.05, -0.66], [0.3, 0.3, 0.3], { rough: 0.12 });
    candle.limb(wax, [0.06, -0.06, -0.66], [0.06, 0.28, -0.66], 0.07, 0.06);
    candle.tube(
      wax,
      [
        [0.12, 0.27, -0.66],
        [0.135, 0.18, -0.67],
        [0.13, 0.08, -0.66],
      ],
      0.02,
      0.028,
    );
    candle.ball(flame, [0.06, 0.45, -0.66], [0.1, 0.2, 0.1], { detail: 8 });
  }
  const make = (clay) => clay.into(new THREE.Group());
  return {
    body: make(body),
    arm: make(arm),
    left: make(left),
    ball: make(ball),
    candle: make(candle),
  };
}

function addRobe(clay, robe, cape) {
  clay.ball(snow, [0, 0.08, 0], [1.22, 0.26, 1.22], { rough: 0.08, detail: 18 }); // lunta helmassa
  clay.turned(
    robe,
    [
      [0.6, 0.08],
      [0.57, 0.18],
      [0.51, 0.4],
      [0.46, 0.6],
      [0.43, 0.74],
      [0.47, 0.9],
      [0.44, 1.06],
      [0.3, 1.2],
    ],
    { folds: 9, depth: 0.075, detail: 45 },
  );
  // Köysivyö solmuineen
  const belt = [];
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    belt.push([Math.sin(angle) * 0.46, 0.73 + Math.sin(angle * 2) * 0.012, Math.cos(angle) * 0.46]);
  }
  clay.tube(rope, belt, 0.036, 0.036, { isClosed: true, steps: 36 });
  clay.ball(rope, [0.13, 0.73, -0.46], [0.13, 0.12, 0.1], { detail: 8 });
  clay.tube(
    rope,
    [
      [0.13, 0.72, -0.48],
      [0.17, 0.52, -0.54],
      [0.15, 0.34, -0.57],
    ],
    0.028,
  );
  clay.tube(
    rope,
    [
      [0.12, 0.72, -0.48],
      [0.08, 0.58, -0.53],
      [0.09, 0.44, -0.55],
    ],
    0.028,
  );
  clay.ball(rope, [0.15, 0.33, -0.57], [0.09, 0.1, 0.09], { detail: 8 });
  clay.ball(rope, [0.09, 0.43, -0.55], [0.09, 0.1, 0.09], { detail: 8 });
  // Hartiaviitta
  clay.turned(
    cape,
    [
      [0.61, 0.9],
      [0.57, 1.0],
      [0.48, 1.12],
      [0.34, 1.22],
      [0.24, 1.26],
    ],
    { folds: 7, depth: 0.05, detail: 42 },
  );
}

function addFace(clay, kind) {
  clay.ball(snow, HEAD, [0.72, 0.7, 0.7], { rough: 0.03, detail: 20 });
  for (const side of [-1, 1]) {
    clay.ball(coal, [side * 0.14, 1.56, -0.335], [0.1, 0.115, 0.07], { detail: 10 });
    clay.ball(snow, [side * 0.125, 1.585, -0.37], [0.026, 0.026, 0.02], { detail: 6 });
    clay.ball(snow, [side * 0.2, 1.4, -0.29], [0.17, 0.13, 0.13], { detail: 10 }); // posket
  }
  clay.tube(
    carrot,
    [
      [0, 1.47, -0.3],
      [0, 1.47, -0.5],
      [0.015, 1.44, -0.72],
    ],
    0.075,
    0.012,
    { detail: 8 },
  );
  // Hymy hiilenmuruista
  for (let i = -2; i <= 2; i++) {
    clay.ball(
      coal,
      [i * 0.062, 1.305 + i * i * 0.011, -0.325 + Math.abs(i) * 0.012],
      [0.042, 0.042, 0.04],
      {
        detail: 6,
      },
    );
  }
  if (kind !== 'big') return;
  for (const side of [-1, 1]) {
    clay.limb(coal, [side * 0.06, 1.635, -0.37], [side * 0.24, 1.71, -0.31], 0.026, 0.02);
  }
}

// Huppu on pallo, jonka edessä on aukko kasvoille. Kärki taipuu taakse.
function addHood(clay, cape) {
  const [x, y, z] = HEAD;
  const opening = 0.92;
  const shape = new THREE.SphereGeometry(0.46, 26, 16, 0, Math.PI * 2, opening, Math.PI - opening);
  shape.rotateX(-Math.PI / 2);
  const { position } = shape.attributes;
  for (let i = 0; i < position.count; i++) {
    const px = position.getX(i);
    const py = position.getY(i);
    const pz = position.getZ(i);
    const peak = Math.max(0, py / 0.46 - 0.35) * Math.max(0, 0.4 + pz) * (0.46 - Math.abs(px));
    const drape = Math.max(0, -py) * 0.35;
    position.setXYZ(i, px * (1 + drape), py + peak * 1.5, pz + peak * 1.5 + 0.03);
  }
  clay.add(cape, shape, { at: [x, y + 0.02, z] });
  // Paksu reunus aukon ympärillä
  const rim = [];
  const radius = Math.sin(opening) * 0.46;
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    const drape = 1 + Math.max(0, -Math.cos(angle)) * radius * 0.35;
    rim.push([
      Math.sin(angle) * radius * drape,
      y + 0.02 + Math.cos(angle) * radius,
      z + 0.03 - Math.cos(opening) * 0.46,
    ]);
  }
  clay.tube(cape, rim, 0.045, 0.045, { isClosed: true, steps: 42 });
}

// Risti rinnalla, ja isolla ukolla myös ketju
function addDetails(clay, kind) {
  const size = kind === 'big' ? 1.3 : 0.95;
  const y = 0.98;
  const z = -0.66;
  clay.limb(gold, [0, y - 0.15 * size, z - 0.02], [0, y + 0.08 * size, z + 0.05], 0.026 * size);
  clay.limb(gold, [-0.08 * size, y + 0.01, z], [0.08 * size, y + 0.01, z], 0.026 * size);
  const top = y + 0.1 * size;
  const chain = [
    [-0.25, 1.19, -0.4],
    [-0.14, 1.13, -0.53],
    [0, top, z + 0.06],
    [0.14, 1.13, -0.53],
    [0.25, 1.19, -0.4],
  ];
  clay.tube(gold, chain, 0.016);
}

// Leveä hiha ja lapanen
function addSleeve(clay, robe, lean) {
  const shape = new THREE.LatheGeometry(
    [
      [0.12, 0],
      [0.13, 0.15],
      [0.17, 0.34],
      [0.21, 0.46],
      [0.17, 0.44],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    16,
  );
  shape.rotateX(-Math.PI / 2);
  clay.add(robe, shape, { at: [lean, 0, 0.04] });
  clay.limb(snow, [lean, 0, -0.32], [lean * 1.2, 0, -0.5], 0.09, 0.115);
  clay.ball(snow, [lean - Math.sign(lean) * 0.1, 0.05, -0.5], [0.09, 0.09, 0.14], { detail: 8 });
}
