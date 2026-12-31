// Kellarin zombi: puoliksi sulanut lumiukko, jonka kyljestä näkyvät luut ja selästä kasvaa jää.
import * as THREE from 'three';
import { Clay, glossy, matte } from '../core/clay.js';

const snow = matte(0xa9bfd6, 0.12);
const slush = matte(0x7d97b4, 0.12);
const ice = glossy(0x5fb4e8, 0.3);
const flesh = matte(0x4c665c, 0.12);
const bone = matte(0xd2c9ae, 0.16);
const coal = matte(0x0d1119);
const carrot = matte(0xb8622c, 0.2);
const stick = matte(0x3a2c26, 0.12);
const eye = new THREE.MeshBasicMaterial({ color: 0x7ff4ff, fog: false });
const wool = {
  normal: matte(0x8c3a3a, 0.14, true),
  fast: matte(0x2c7a62, 0.14, true),
  big: matte(0x333a55, 0.16, true),
};
const cache = new Map();

export function createZombie(kind) {
  if (!cache.has(kind)) cache.set(kind, sculpt(kind));
  const parts = cache.get(kind);
  return Object.fromEntries(Object.entries(parts).map(([name, group]) => [name, group.clone()]));
}

function sculpt(kind) {
  const body = new Clay();
  addBody(body, wool[kind]);
  addHead(body);
  addIce(body);
  const arm = new Clay();
  addArm(arm, 1);
  const left = new Clay();
  addArm(left, -1);
  const ball = new Clay();
  if (kind !== 'fast')
    ball.ball(ice, [0.06, 0.05, -0.68], [0.3, 0.3, 0.3], {
      rough: 0.3,
      detail: 7,
      isFaceted: true,
    });
  const make = (clay) => clay.into(new THREE.Group());
  return {
    body: make(body),
    arm: make(arm),
    left: make(left),
    ball: make(ball),
    candle: new THREE.Group(),
  };
}

function addBody(clay, sweater) {
  clay.ball(snow, [0, 0.36, 0], [1.1, 0.78, 1.08], { rough: 0.1, detail: 20 });
  clay.ball(slush, [0.1, 0.08, 0.04], [1.28, 0.2, 1.24], { rough: 0.2, detail: 18 });
  clay.ball(snow, [0, 0.93, 0], [0.84, 0.72, 0.8], { rough: 0.05, detail: 18 });
  // Risa villapaita, jonka helma on repeytynyt
  clay.turned(
    sweater,
    [
      [0.47, 0.66],
      [0.46, 0.78],
      [0.455, 0.94],
      [0.41, 1.1],
      [0.3, 1.22],
      [0.33, 1.27],
    ],
    { folds: 11, depth: 0.05, detail: 44, rough: 0.04 },
  );
  clay.cloth(sweater, { at: [0.2, 0.74, -0.44], width: 0.3, length: 0.34, ragged: 0.7, seed: 3 });
  clay.cloth(sweater, { at: [-0.3, 0.74, 0.4], width: 0.36, length: 0.4, ragged: 0.7, seed: 5 });
  // Revennyt kylki ja kylkiluut
  clay.ball(coal, [-0.2, 0.92, -0.32], [0.4, 0.44, 0.26], { detail: 12 });
  clay.tube(flesh, ring([-0.2, 0.92, -0.42], 0.2, 0.23), 0.04, 0.04, {
    isClosed: true,
    rough: 0.1,
  });
  for (let i = 0; i < 3; i++) {
    const y = 0.79 + i * 0.125;
    clay.tube(
      bone,
      [
        [-0.37, y + 0.03, -0.38],
        [-0.24, y, -0.475],
        [-0.06, y - 0.02, -0.46],
      ],
      0.028,
      0.02,
    );
  }
}

function ring([x, y, z], w, h) {
  return Array.from({ length: 10 }, (_, i) => {
    const angle = (i / 10) * Math.PI * 2;
    return [x + Math.sin(angle) * w, y + Math.cos(angle) * h, z + Math.abs(Math.sin(angle)) * 0.05];
  });
}

function addHead(clay) {
  clay.ball(snow, [0, 1.5, 0], [0.72, 0.68, 0.68], { rough: 0.07, detail: 20 });
  clay.ball(flesh, [0.22, 1.42, -0.14], [0.36, 0.42, 0.4], { rough: 0.14 });
  for (const side of [-1, 1]) {
    clay.ball(coal, [side * 0.155, 1.57, -0.3], [0.19, 0.18, 0.12], { detail: 12 });
    const size = side < 0 ? 0.12 : 0.08;
    clay.ball(eye, [side * 0.155, 1.57, -0.345], [size, size, 0.07], { detail: 10 });
    clay.limb(slush, [side * 0.05, 1.63, -0.36], [side * 0.27, 1.71, -0.28], 0.035, 0.03);
  }
  clay.tube(
    carrot,
    [
      [0, 1.48, -0.3],
      [-0.02, 1.47, -0.44],
      [-0.06, 1.41, -0.54],
    ],
    0.07,
    0.045,
    { detail: 8 },
  );
  // Ammottava suu ja jäähampaat
  clay.ball(coal, [0.02, 1.32, -0.28], [0.34, 0.17, 0.14], { detail: 12 });
  for (let i = -2; i <= 2; i++) {
    const x = 0.02 + i * 0.062;
    clay.crystal(ice, [x, 1.395, -0.335], [x, 1.3 - (i % 2) * 0.03, -0.35], 0.022, 4);
  }
  for (const [x, length] of [
    [-0.14, 0.2],
    [0.03, 0.3],
    [0.17, 0.16],
  ]) {
    clay.crystal(ice, [x, 1.24, -0.27], [x, 1.24 - length, -0.29], 0.035, 5);
  }
}

function addIce(clay) {
  for (const [start, end, radius] of [
    [[-0.14, 1.74, 0.04], [-0.3, 2.12, 0.06], 0.08],
    [[0.02, 1.78, 0], [0.02, 2.34, 0.05], 0.1],
    [[0.18, 1.74, 0.05], [0.36, 2.08, 0.1], 0.08],
    [[0, 1.7, 0.22], [0.02, 2.05, 0.5], 0.09],
    [[-0.38, 1.12, 0.1], [-0.74, 1.5, 0.2], 0.09],
    [[-0.3, 1.16, 0.2], [-0.5, 1.6, 0.36], 0.07],
    [[0.38, 1.12, 0.1], [0.68, 1.42, 0.22], 0.08],
    [[0.06, 1.0, 0.34], [0.1, 1.36, 0.72], 0.1],
    [[-0.12, 0.8, 0.38], [-0.2, 0.98, 0.76], 0.08],
  ]) {
    clay.crystal(ice, start, end, radius);
  }
}

// Oksakäsi, jossa on jäiset kynnet
function addArm(clay, side) {
  clay.tube(
    stick,
    [
      [side * -0.06, 0, 0.08],
      [side * 0.08, 0.05, -0.18],
      [side * 0.05, -0.02, -0.48],
    ],
    0.055,
    0.035,
  );
  for (const [x, y, z] of [
    [0.1, 0.1, -0.62],
    [0, 0.02, -0.68],
    [-0.09, 0.08, -0.6],
  ]) {
    const start = [side * 0.05, -0.02, -0.46];
    const end = [side * (0.05 + x), y, z];
    clay.tube(stick, [start, [(start[0] + end[0]) / 2, y * 0.3, -0.55], end], 0.026, 0.016);
    clay.crystal(ice, end, [end[0], end[1] - 0.05, end[2] - 0.14], 0.024, 4);
  }
}
