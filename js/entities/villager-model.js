// Pihojen lumiukko: neulottu villapaita, kaulahuivi, lapaset ja tyypin mukainen päähine.
import * as THREE from 'three';
import { Clay, matte } from '../core/clay.js';
import { addFace, coal, HEAD, snow } from './snow-face.js';

// Paidan väri, raitojen ja huivin väri. Tavallisilla ukoilla väri vaihtelee.
const CLOTHES = {
  normal: [
    [0xc93a34, 0xf3e6cf],
    [0x2c6fc0, 0xf2b43c],
    [0xdc8f26, 0x7a2f3a],
    [0x7a45b0, 0x8fe0c4],
  ],
  fast: [[0x2aa876, 0xf3e6cf]],
  big: [[0x343c56, 0xd2622c]],
};
const felt = matte(0x20263a, 0.1);
const fur = matte(0x8a6242, 0.16);
const leather = matte(0x4a3227, 0.12);
const berry = matte(0xd6322f, 0.35);
const holly = matte(0x2f8f4e, 0.2);
const cache = new Map(); // muodot tehdään kerran tyyppiä ja väriä kohti

// Päähineet erottavat tyypit toisistaan jo kaukaa. Uusi tyyppi tarvitsee tähän oman funktionsa.
const HATS = { normal: addTopHat, fast: addBeanie, big: addFurHat };

export function createVillager(kind, number) {
  const choice = number % CLOTHES[kind].length;
  const name = `${kind}-${choice}`;
  if (!cache.has(name)) cache.set(name, sculpt(kind, CLOTHES[kind][choice]));
  const parts = cache.get(name);
  return Object.fromEntries(Object.entries(parts).map(([part, group]) => [part, group.clone()]));
}

function sculpt(kind, [main, accent]) {
  const wool = matte(main, 0.18);
  const trim = matte(accent, 0.18, true);
  const body = new Clay();
  addBody(body, wool, trim);
  addScarf(body, trim);
  addFace(body, kind);
  HATS[kind](body, wool, trim);

  const arm = new Clay();
  addArm(arm, wool, trim, 0.05);
  const left = new Clay();
  addArm(left, wool, trim, -0.05);
  const ball = new Clay();
  if (kind !== 'fast') ball.ball(snow, [0.06, 0.05, -0.66], [0.3, 0.3, 0.3], { rough: 0.12 });

  const make = (clay) => clay.into(new THREE.Group());
  return {
    body: make(body),
    arm: make(arm),
    left: make(left),
    ball: make(ball),
    candle: new THREE.Group(),
  };
}

function addBody(clay, wool, trim) {
  clay.ball(snow, [0, 0.35, 0], [1.12, 0.78, 1.12], { rough: 0.04, detail: 22 });
  clay.ball(snow, [0, 0, 0], [1.24, 0.2, 1.24], { rough: 0.05, detail: 18 });
  const knit = { folds: 26, depth: 0.02, detail: 78 };
  clay.turned(
    wool,
    [
      [0.47, 0.62],
      [0.49, 0.72],
      [0.475, 0.9],
      [0.42, 1.06],
      [0.3, 1.18],
    ],
    knit,
  );
  // Resori helmassa ja raidat rinnan yli
  band(clay, trim, 0.63, 0.475, 0.05);
  band(clay, trim, 0.82, 0.482, 0.03);
  band(clay, trim, 0.91, 0.468, 0.03);
  for (const y of [0.735, 0.865, 0.99]) {
    const z = y > 0.95 ? -0.45 : -0.495;
    clay.ball(coal, [0, y, z], [0.075, 0.075, 0.05], { detail: 8 });
  }
}

function band(clay, material, y, radius, thickness) {
  const loop = Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * Math.PI * 2;
    return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
  });
  clay.tube(material, loop, thickness, thickness, { isClosed: true, steps: 36, detail: 6 });
}

function addScarf(clay, trim) {
  band(clay, trim, 1.17, 0.31, 0.095);
  clay.ball(trim, [0.17, 1.13, -0.36], [0.2, 0.18, 0.15], { detail: 10 });
  const end = { width: 0.17, ragged: 0.12, sway: 0.03 };
  clay.cloth(trim, { ...end, at: [0.2, 1.1, -0.48], length: 0.46, turn: [0.14, 0, 0.1], seed: 1 });
  clay.cloth(trim, { ...end, at: [0.1, 1.1, -0.5], length: 0.32, turn: [0.1, 0, -0.1], seed: 4 });
}

function addArm(clay, wool, trim, lean) {
  clay.limb(wool, [0, 0, 0.05], [lean, 0, -0.34], 0.12, 0.1, { rough: 0.03 });
  clay.limb(trim, [lean, 0, -0.36], [lean, 0, -0.4], 0.108);
  clay.ball(trim, [lean, 0, -0.52], [0.2, 0.18, 0.26], { rough: 0.04 });
  clay.ball(trim, [lean - Math.sign(lean) * 0.1, 0.05, -0.48], [0.09, 0.09, 0.15], { detail: 8 });
}

// Silinterihattu, jonka nauhassa on piikkipaatsamaa
function addTopHat(clay, wool, trim) {
  const tilt = [0.06, 0, -0.1];
  const at = [0.03, 1.76, 0.02];
  const brim = [
    [0.02, 0.0],
    [0.44, 0.01],
    [0.47, 0.045],
    [0.4, 0.06],
    [0.27, 0.06],
    [0.25, 0.12],
    [0.265, 0.42],
    [0.24, 0.46],
    [0.001, 0.47],
  ];
  clay.turned(felt, brim, { turn: tilt, at });
  clay.turned(
    trim,
    [
      [0.268, 0.07],
      [0.272, 0.15],
    ],
    { turn: tilt, at },
  );
  for (const side of [-1, 1]) {
    clay.ball(holly, [0.15 + side * 0.07, 1.89, -0.23], [0.13, 0.07, 0.05], { detail: 8 });
  }
  clay.ball(berry, [0.15, 1.9, -0.26], [0.065, 0.065, 0.065], { detail: 8 });
}

// Pipo ja iso tupsu
function addBeanie(clay, wool, trim) {
  const [, y] = HEAD;
  clay.turned(
    wool,
    [
      [0.385, 0.16],
      [0.36, 0.28],
      [0.27, 0.42],
      [0.13, 0.52],
      [0.001, 0.54],
    ],
    { folds: 20, depth: 0.03, detail: 60, at: [0, y, 0.02], turn: [0.1, 0, 0] },
  );
  const loop = Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * Math.PI * 2;
    return [Math.sin(angle) * 0.36, y + 0.17 - Math.cos(angle) * 0.035, Math.cos(angle) * 0.36];
  });
  clay.tube(trim, loop, 0.065, 0.065, { isClosed: true, steps: 36 });
  clay.ball(trim, [0, y + 0.62, 0.08], [0.27, 0.26, 0.27], { rough: 0.2, detail: 12 });
}

// Karvalakki, jonka korvaläpät roikkuvat
function addFurHat(clay) {
  clay.ball(leather, [0, 1.83, 0.02], [0.74, 0.42, 0.74], { detail: 18 });
  const loop = Array.from({ length: 14 }, (_, i) => {
    const angle = (i / 14) * Math.PI * 2;
    return [Math.sin(angle) * 0.35, 1.76, 0.02 + Math.cos(angle) * 0.35];
  });
  clay.tube(fur, loop, 0.11, 0.11, { isClosed: true, steps: 40, detail: 8, rough: 0.05 });
  clay.ball(fur, [0, 1.83, -0.36], [0.46, 0.24, 0.12], { rough: 0.12 });
  for (const side of [-1, 1]) {
    clay.ball(fur, [side * 0.39, 1.5, 0.04], [0.15, 0.5, 0.32], { rough: 0.1 });
  }
}
