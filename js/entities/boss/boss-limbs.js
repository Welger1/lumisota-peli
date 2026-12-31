// Kalman jalat ja kädet. Vasen käsi on paljasta luuta, ja oikea on kasvanut jäänuijaksi.
import { Clay } from '../../core/clay.js';
import * as skin from './boss-materials.js';

const { flesh, paleFlesh, rot, raw, bone, ice, darkIce, vein, cloth, iron } = skin;

export function buildLeg(thigh, shin, side) {
  const upper = new Clay();
  const hide = side < 0 ? flesh : rot;
  upper.limb(hide, [0, -0.1, 0], [0, -1.25, -0.02], 0.55, 0.38, { rough: 0.06, detail: 16 });
  upper.ball(hide, [side * 0.18, -0.55, 0.1], [0.75, 1.1, 0.85], { rough: 0.08 });
  upper.tube(
    vein,
    [
      [side * 0.4, -0.2, -0.38],
      [side * 0.3, -0.6, -0.44],
      [side * 0.38, -1.0, -0.3],
    ],
    0.026,
    0.012,
  );
  upper.crystal(ice, [side * 0.35, -0.35, -0.2], [side * 0.85, 0.05, -0.55], 0.17);
  upper.crystal(darkIce, [side * 0.4, -0.65, -0.1], [side * 0.85, -0.45, -0.3], 0.13);
  upper.into(thigh);
  buildShin(shin);
}

function buildShin(shin) {
  const lower = new Clay();
  lower.ball(bone, [0, 0.02, -0.14], [0.66, 0.6, 0.62], { rough: 0.05 }); // polvilumpio
  lower.tube(
    iron,
    [
      [-0.42, 0.02, 0.1],
      [-0.36, 0.05, -0.36],
      [0, 0.1, -0.52],
      [0.36, 0.05, -0.36],
      [0.42, 0.02, 0.1],
    ],
    0.08,
  );
  lower.limb(bone, [-0.1, 0, -0.02], [-0.08, -1.24, -0.04], 0.15, 0.15, { rough: 0.05 });
  lower.limb(bone, [0.18, -0.05, 0.08], [0.16, -1.2, 0.04], 0.08, 0.08);
  lower.ball(flesh, [0, -0.45, 0.2], [0.68, 0.98, 0.6], { rough: 0.12 });
  lower.tube(
    raw,
    [
      [0.05, -0.7, 0.26],
      [0.04, -1.0, 0.2],
      [0, -1.3, 0.16],
    ],
    0.1,
    0.05,
  );
  // Jalkaterä, varpaat ja kynnet
  lower.ball(rot, [0, -1.32, -0.14], [0.86, 0.5, 1.15], { rough: 0.08, detail: 16 });
  for (const toe of [-0.32, -0.02, 0.29]) {
    const tip = -0.88 + Math.abs(toe) * 0.4;
    lower.limb(rot, [toe * 0.8, -1.36, -0.5], [toe * 1.1, -1.4, tip], 0.17, 0.14, { rough: 0.05 });
    lower.limb(bone, [toe * 1.1, -1.38, tip - 0.06], [toe * 1.2, -1.5, tip - 0.4], 0.09, 0.015, {
      detail: 7,
    });
  }
  lower.into(shin);
}

export function buildBoneArm(arm, elbow) {
  buildUpperBoneArm(arm);
  buildClaw(elbow);
}

function buildUpperBoneArm(arm) {
  const upper = new Clay();
  upper.ball(flesh, [0, -0.22, 0], [1, 1.15, 1.02], { rough: 0.08, detail: 18 });
  upper.limb(bone, [0, -0.5, 0], [0, -1.75, 0], 0.17, 0.15, { rough: 0.04 });
  upper.tube(
    raw,
    [
      [-0.2, -0.5, -0.18],
      [-0.16, -0.9, -0.2],
      [-0.08, -1.35, -0.12],
    ],
    0.13,
    0.03,
  );
  upper.tube(
    raw,
    [
      [0.2, -0.55, 0.1],
      [0.17, -0.95, 0.12],
      [0.08, -1.5, 0.08],
    ],
    0.12,
    0.03,
  );
  for (const [x, turn, seed] of [
    [-0.3, 0.7, 1],
    [0.25, -0.5, 4],
    [0, 3, 7],
  ]) {
    upper.cloth(cloth, {
      at: [x, -0.2, Math.cos(turn) * -0.45],
      width: 0.75,
      length: 0.85,
      ragged: 0.7,
      turn: [0, turn, 0],
      seed,
    });
  }
  upper.into(arm);
}

function buildClaw(elbow) {
  const lower = new Clay();
  lower.ball(bone, [0, 0, 0], [0.52, 0.44, 0.5], { rough: 0.06 });
  lower.tube(
    bone,
    [
      [-0.14, -0.1, 0],
      [-0.21, -0.9, 0.03],
      [-0.13, -1.75, 0],
    ],
    0.12,
    0.1,
    { detail: 8 },
  );
  lower.tube(
    bone,
    [
      [0.14, -0.1, 0],
      [0.22, -0.9, -0.03],
      [0.13, -1.75, 0],
    ],
    0.09,
    0.09,
    { detail: 8 },
  );
  lower.tube(
    raw,
    [
      [0, -0.2, -0.08],
      [-0.02, -0.9, -0.12],
      [0.02, -1.6, -0.06],
    ],
    0.06,
    0.03,
  );
  lower.tube(
    iron,
    [
      [-0.3, -1.5, 0],
      [0, -1.48, -0.24],
      [0.3, -1.5, 0],
      [0, -1.52, 0.24],
    ],
    0.07,
    0.07,
    { isClosed: true, steps: 24 },
  );
  lower.ball(rot, [0, -1.95, 0], [0.72, 0.6, 0.42], { rough: 0.1 });
  for (const [x, length, bend] of [
    [-0.3, 0.8, -0.1],
    [-0.1, 1.05, 0],
    [0.12, 1.05, 0.02],
    [0.32, 0.85, 0.1],
  ]) {
    addFinger(lower, [x, -2.12, -0.05], [x + bend, -2.12 - length, -0.28]);
  }
  addFinger(lower, [0.32, -1.85, -0.12], [0.62, -2.35, -0.4]);
  lower.into(elbow);
}

// Sormessa on kaksi luuta, nivelet ja jäinen kynsi
function addFinger(clay, start, end) {
  const middle = start.map((value, i) => (value + end[i]) / 2 + (i === 2 ? 0.12 : 0));
  clay.limb(bone, start, middle, 0.075, 0.06, { detail: 8 });
  clay.ball(bone, middle, [0.18, 0.18, 0.18], { detail: 8 });
  clay.limb(bone, middle, end, 0.06, 0.045, { detail: 8 });
  clay.crystal(ice, end, [end[0], end[1] - 0.42, end[2] - 0.14], 0.075, 5);
}

export function buildIceArm(arm, elbow) {
  buildUpperIceArm(arm);
  buildClub(elbow);
}

function buildUpperIceArm(arm) {
  const upper = new Clay();
  upper.ball(rot, [0, -0.25, 0], [1.3, 1.35, 1.25], { rough: 0.08, detail: 18 });
  upper.limb(flesh, [0, -0.5, 0], [0, -1.6, 0], 0.5, 0.44, { rough: 0.08, detail: 14 });
  upper.ball(paleFlesh, [-0.12, -0.95, -0.25], [0.7, 0.95, 0.6], { rough: 0.1 });
  upper.tube(
    vein,
    [
      [0.1, -0.3, -0.62],
      [0.24, -0.75, -0.55],
      [0.1, -1.2, -0.52],
      [0.2, -1.6, -0.46],
    ],
    0.04,
    0.03,
  );
  upper.tube(
    vein,
    [
      [-0.3, -0.7, -0.52],
      [-0.36, -1.1, -0.42],
      [-0.2, -1.5, -0.44],
    ],
    0.03,
    0.02,
  );
  upper.crystal(ice, [0.4, -0.5, 0.1], [1.15, -0.1, 0.35], 0.22);
  upper.crystal(darkIce, [0.42, -0.95, 0], [1.05, -0.7, 0.1], 0.18);
  upper.into(arm);
}

function buildClub(elbow) {
  const lower = new Clay();
  const lump = { rough: 0.2, detail: 8, isFaceted: true, speckle: 0.18 };
  lower.ball(darkIce, [0, -0.4, 0], [1.35, 1.35, 1.35], lump);
  lower.ball(ice, [0, -1.3, 0], [1.85, 1.75, 1.8], lump);
  lower.ball(darkIce, [0.08, -2.15, -0.05], [2.3, 1.7, 2.2], lump);
  // Rautavanne, joka on jäänyt jään sisään
  lower.tube(
    iron,
    [
      [-0.72, -0.72, 0],
      [0, -0.68, -0.74],
      [0.72, -0.76, 0],
      [0, -0.8, 0.74],
    ],
    0.09,
    0.09,
    { isClosed: true, steps: 28 },
  );
  for (const [start, end, radius] of [
    [[0.7, -1.2, 0], [1.75, -0.75, 0.1], 0.26],
    [[0.8, -2, 0.3], [1.85, -1.9, 0.7], 0.28],
    [[0.7, -2.4, -0.4], [1.55, -2.8, -0.9], 0.24],
    [[-0.8, -2, -0.2], [-1.75, -1.75, -0.4], 0.26],
    [[-0.6, -2.5, 0.3], [-1.3, -3.1, 0.6], 0.22],
    [[0.2, -2, -0.9], [0.35, -1.8, -1.95], 0.27],
    [[-0.4, -2.4, -0.7], [-0.8, -2.8, -1.6], 0.22],
    [[0.1, -1.4, 0.7], [0.15, -1.0, 1.6], 0.24],
    [[-0.3, -1.1, -0.6], [-0.6, -0.8, -1.35], 0.18],
    [[0, -2.7, 0], [0.1, -3.45, -0.1], 0.32],
    [[0.5, -2.6, 0.3], [0.8, -3.2, 0.5], 0.22],
  ]) {
    lower.crystal(ice, start, end, radius);
  }
  lower.into(elbow);
}
