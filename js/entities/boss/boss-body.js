// Kalman lantio, rintakehä ja viitta. Auki revenneiden kylkiluiden takana hehkuu sydän.
import * as THREE from 'three';
import { Clay } from '../../core/clay.js';
import * as skin from './boss-materials.js';

const { flesh, paleFlesh, rot, raw, bone, ice, darkIce, vein, cloth, lining, scarf, iron, coal } =
  skin;

export function buildHips(hips) {
  const clay = new Clay();
  clay.ball(rot, [0, -0.02, 0], [2, 0.95, 1.25], { rough: 0.06, detail: 20 });
  // Suoliluun harjat
  for (const side of [-1, 1]) {
    const crest = [
      [side * 0.2, 0.05, -0.62],
      [side * 0.72, 0.32, -0.6],
      [side * 1.02, 0.2, -0.1],
    ];
    clay.tube(bone, crest, 0.1, 0.13, { rough: 0.05 });
  }
  // Vyö, niitit ja kallosolki
  clay.tube(iron, ellipse(1.03, 0.68, 0.32), 0.13, 0.13, { isClosed: true, steps: 40 });
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 + 0.3;
    clay.ball(bone, [Math.sin(angle) * 1.15, 0.32, Math.cos(angle) * 0.8], [0.12, 0.12, 0.12], {
      detail: 7,
    });
  }
  clay.ball(bone, [0, 0.34, -0.82], [0.44, 0.42, 0.3], { detail: 12 });
  clay.ball(bone, [0, 0.15, -0.84], [0.26, 0.2, 0.2], { detail: 10 });
  for (const side of [-1, 1])
    clay.ball(coal, [side * 0.1, 0.35, -0.95], [0.12, 0.13, 0.08], { detail: 8 });
  // Repaleinen lannevaate kahdessa kerroksessa
  for (const [x, length, width, seed] of [
    [-0.62, 1.7, 0.7, 1],
    [0.05, 2.1, 0.72, 4],
    [0.66, 1.8, 0.66, 8],
  ]) {
    clay.cloth(cloth, { at: [x, 0.22, -0.72], width, length, ragged: 0.45, seed });
    clay.cloth(cloth, {
      at: [x, 0.22, 0.72],
      width,
      length: length * 0.95,
      ragged: 0.45,
      seed: seed + 2,
    });
  }
  clay.cloth(lining, { at: [0, 0.2, -0.64], width: 1.7, length: 1.5, ragged: 0.5, seed: 11 });
  clay.into(hips);
}

function ellipse(w, d, y, count = 14) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    return [Math.sin(angle) * w, y, Math.cos(angle) * d];
  });
}

export function buildTorso(torso, heart) {
  const clay = new Clay();
  addSpine(clay);
  addChest(clay);
  addRibs(clay);
  addShoulders(clay);
  addScarf(clay);
  clay.into(torso);
  return addHeart(torso, heart);
}

// Selkäranka näkyy vatsan läpi, ja sen ympärillä on jänteitä
function addSpine(clay) {
  for (let i = 0; i < 6; i++) {
    const y = 0.05 + i * 0.27;
    clay.ball(bone, [0, y, 0.22], [0.5, 0.24, 0.46], { rough: 0.05 });
    for (const side of [-1, 1])
      clay.limb(bone, [0, y, 0.24], [side * 0.36, y + 0.05, 0.3], 0.07, 0.04);
  }
  clay.ball(rot, [0, 0.24, 0.05], [1.6, 0.85, 1.05], { rough: 0.1, detail: 18 });
  clay.ball(flesh, [-0.56, 0.78, 0.08], [0.72, 1.1, 0.95], { rough: 0.1 });
  clay.ball(flesh, [0.62, 0.62, 0.12], [0.5, 0.8, 0.8], { rough: 0.12 });
  for (const [x, lean] of [
    [-0.28, 0.1],
    [0.02, -0.06],
    [0.24, 0.12],
    [0.42, 0.2],
  ]) {
    clay.tube(
      raw,
      [
        [x, 0.3, -0.42],
        [x + lean * 0.5, 0.75, -0.3],
        [x + lean, 1.2, -0.34],
      ],
      0.06,
      0.035,
    );
  }
  // Lumiukkoajan muisto: hiilinapit
  clay.ball(coal, [-0.02, 0.42, -0.52], [0.25, 0.25, 0.16], { rough: 0.15, detail: 10 });
  clay.ball(coal, [0.05, 0.1, -0.52], [0.23, 0.23, 0.16], { rough: 0.15, detail: 10 });
}

// Selkä ja kyljet jättävät rinnan auki
function addChest(clay) {
  clay.ball(flesh, [0, 2.05, 0.55], [3.3, 2.7, 1.3], { rough: 0.05, detail: 24 });
  clay.ball(flesh, [-1.32, 2.0, 0], [0.95, 2.3, 1.75], { rough: 0.08, detail: 18 });
  clay.ball(rot, [1.32, 2.0, 0], [0.95, 2.3, 1.75], { rough: 0.1, detail: 18 });
  clay.ball(coal, [0, 1.95, -0.02], [2.15, 1.95, 0.9], { detail: 20 });
  // Repeytyneen ihon reunat ja rintalihakset
  for (const side of [-1, 1]) {
    const edge = [
      [side * 0.6, 2.95, -0.62],
      [side * 1.02, 2.5, -0.82],
      [side * 1.12, 1.9, -0.84],
      [side * 0.98, 1.35, -0.72],
      [side * 0.6, 1.02, -0.5],
    ];
    clay.tube(raw, edge, 0.11, 0.09, { rough: 0.05, steps: 20 });
    clay.ball(paleFlesh, [side * 0.92, 2.72, -0.38], [1.05, 0.62, 0.95], { rough: 0.07 });
  }
  // Routasuonet hehkuvat ihon pinnassa
  for (const side of [-1, 1]) {
    clay.tube(
      vein,
      [
        [side * 1.3, 2.86, -0.72],
        [side * 1.55, 2.4, -0.7],
        [side * 1.58, 1.9, -0.72],
        [side * 1.7, 1.5, -0.5],
      ],
      0.028,
      0.012,
    );
    clay.tube(
      vein,
      [
        [side * 1.56, 2.3, -0.7],
        [side * 1.74, 2.1, -0.4],
        [side * 1.78, 1.8, -0.1],
      ],
      0.02,
      0.01,
    );
    clay.tube(
      vein,
      [
        [side * 0.7, 0.95, -0.36],
        [side * 0.86, 0.7, -0.34],
        [side * 0.8, 0.4, -0.38],
      ],
      0.024,
      0.01,
    );
  }
}

// Kylkiluut kaartuvat selästä eteen. Osa on katkennut.
function addRibs(clay) {
  for (let i = 0; i < 5; i++) {
    const y = 1.1 + i * 0.38;
    for (const side of [-1, 1]) {
      const isBroken = (side > 0 && i === 1) || (side < 0 && i === 3);
      const rib = [
        [side * 1.12, y + 0.24, -0.3],
        [side * 1.08, y + 0.14, -0.78],
        [side * 0.7, y, -1.02],
        // Alimmat ja ylimmät luut ylettyvät keskelle, ja sydämen kohdalla on aukko
        [side * (isBroken ? 0.66 : i === 0 || i === 4 ? 0.2 : 0.52), y - 0.04, -1.04],
      ];
      clay.tube(bone, rib, 0.105, isBroken ? 0.045 : 0.08, { rough: 0.02, detail: 8, steps: 14 });
    }
  }
  clay.limb(bone, [0, 2.5, -1.0], [0, 2.82, -0.9], 0.11, 0.17, { rough: 0.06 });
  for (const side of [-1, 1]) {
    clay.tube(
      bone,
      [
        [side * 0.1, 2.85, -0.88],
        [side * 0.8, 3.08, -0.78],
        [side * 1.6, 3.05, -0.42],
      ],
      0.11,
      0.09,
    );
  }
}

function addShoulders(clay) {
  clay.ball(paleFlesh, [0, 3.05, 0.2], [3.5, 0.95, 1.4], { rough: 0.06, detail: 22 });
  clay.limb(flesh, [0, 3.1, 0.1], [0, 3.85, -0.2], 0.62, 0.46, { rough: 0.05, detail: 16 });
  for (const side of [-1, 1]) {
    clay.tube(
      raw,
      [
        [side * 0.25, 3.75, -0.5],
        [side * 0.45, 3.4, -0.5],
        [side * 0.75, 3.1, -0.5],
      ],
      0.09,
      0.05,
    );
    clay.ball(paleFlesh, [side * 1.7, 2.98, 0], [1.15, 0.95, 1.2], { rough: 0.08, detail: 18 });
  }
  // Olkapäistä kasvava jää
  for (const [start, end, radius] of [
    [[-1.5, 3.25, 0.1], [-1.95, 4.35, 0.2], 0.22],
    [[-1.2, 3.35, 0.3], [-1.3, 4.1, 0.6], 0.17],
    [[-1.85, 3.15, 0.2], [-2.6, 3.9, 0.45], 0.17],
    [[1.35, 3.3, 0.2], [1.5, 4.6, 0.45], 0.24],
    [[1.75, 3.25, 0.1], [2.45, 5.0, 0.3], 0.3],
    [[2.05, 3.1, 0.1], [3.1, 4.25, 0.25], 0.24],
    [[1.6, 3.2, 0.5], [1.9, 4.2, 1.1], 0.2],
    [[2.15, 2.95, -0.2], [2.95, 3.5, -0.45], 0.15],
  ]) {
    clay.crystal(radius > 0.2 ? ice : darkIce, start, end, radius);
  }
}

function addScarf(clay) {
  const loop = Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * Math.PI * 2;
    return [
      Math.sin(angle) * 0.72,
      3.44 + Math.sin(angle * 2 + 1) * 0.07,
      -0.14 + Math.cos(angle) * 0.62,
    ];
  });
  clay.tube(scarf, loop, 0.2, 0.2, { isClosed: true, steps: 36, detail: 8, rough: 0.03 });
  clay.ball(scarf, [-0.5, 3.36, -0.74], [0.42, 0.4, 0.32], { rough: 0.08 });
  clay.cloth(scarf, {
    at: [-0.62, 3.3, -0.98],
    width: 0.42,
    length: 1.9,
    ragged: 0.4,
    seed: 2,
    turn: [0.06, 0, 0.1],
  });
  clay.cloth(scarf, {
    at: [-0.4, 3.3, -0.94],
    width: 0.36,
    length: 1.1,
    ragged: 0.5,
    seed: 6,
    turn: [0.04, 0, -0.08],
  });
}

// Sydän on oma verkkonsa, koska sen koko sykkii. Muoto on yhden yksikön kokoinen.
function addHeart(torso, heart) {
  const clay = new Clay();
  clay.ball(heart, [-0.16, 0.14, 0], [0.66, 0.68, 0.76], { rough: 0.08 });
  clay.ball(heart, [0.2, 0.16, 0], [0.58, 0.6, 0.7], { rough: 0.08 });
  clay.limb(heart, [0, 0.05, 0], [0.06, -0.4, -0.06], 0.38, 0.14, { rough: 0.05 });
  clay.tube(
    heart,
    [
      [-0.1, 0.35, 0],
      [-0.18, 0.62, 0.1],
      [-0.42, 0.72, 0.25],
    ],
    0.12,
    0.09,
  );
  clay.tube(
    heart,
    [
      [0.12, 0.35, 0],
      [0.16, 0.66, 0.1],
      [0.42, 0.78, 0.25],
    ],
    0.1,
    0.07,
  );
  const group = clay.into(new THREE.Group());
  group.position.set(0.04, 1.86, -0.62);
  group.scale.set(0.72, 0.8, 0.6);
  torso.add(group);
  return group;
}

export function buildCape(torso) {
  const clay = new Clay();
  clay.cloth(cloth, {
    at: [0, 3.2, 1.15],
    width: 3.7,
    length: 5,
    bend: 1.3,
    ragged: 0.4,
    sway: 0.12,
    seed: 1,
    turn: [-0.1, 0, 0],
  });
  clay.cloth(lining, {
    at: [0, 3.24, 1.05],
    width: 3.2,
    length: 4.3,
    bend: 1.2,
    ragged: 0.55,
    sway: 0.1,
    seed: 5,
    turn: [-0.07, 0, 0],
  });
  // Soljet ja niiden välissä roikkuva ketju
  for (const side of [-1, 1]) {
    clay.ball(iron, [side * 1.4, 3.12, -0.66], [0.56, 0.56, 0.22], { detail: 14 });
    clay.ball(vein, [side * 1.4, 3.12, -0.78], [0.2, 0.2, 0.1], { detail: 10 });
  }
  for (let i = 0; i <= 14; i++) {
    const share = i / 14;
    const x = -1.3 + share * 2.6;
    const y = 3.0 - Math.sin(share * Math.PI) * 0.62;
    const z = -0.8 - Math.sin(share * Math.PI) * 0.36;
    const link = new THREE.TorusGeometry(0.1, 0.03, 6, 10).scale(1.25, 1, 1);
    clay.add(iron, link, {
      at: [x, y, z],
      turn: [i % 2 ? Math.PI / 2 : 0, 0, (share - 0.5) * 1.4],
    });
  }
  clay.into(torso);
}
