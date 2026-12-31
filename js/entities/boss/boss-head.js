// Kalman pää: kallo, repeytynyt iho, mätä porkkana ja jääkruunu.
import { Clay } from '../../core/clay.js';
import * as skin from './boss-materials.js';

const { flesh, paleFlesh, rot, raw, bone, ice, darkIce, vein, iron, coal, carrot } = skin;

export function buildHead(head, eyes) {
  const clay = new Clay();
  addSkull(clay);
  addCheeks(clay);
  addVeins(clay);
  addEyes(clay, eyes);
  addNose(clay);
  addTeeth(clay);
  addCrown(clay);
  clay.into(head);
}

function addSkull(clay) {
  clay.ball(paleFlesh, [0, 1.2, 0.12], [1.72, 1.5, 1.75], { rough: 0.04, detail: 26 });
  clay.ball(paleFlesh, [0, 0.72, -0.3], [1.2, 0.62, 1.05], { rough: 0.05, detail: 18 }); // yläleuka
  clay.ball(flesh, [0.5, 1.2, 0.02], [0.86, 1.1, 1.4], { rough: 0.12, detail: 18 });
  // Paljas luu otsassa, revenneen ihon reunustamana
  clay.ball(bone, [-0.34, 1.52, -0.4], [0.72, 0.56, 0.62], { rough: 0.05 });
  const wound = [
    [-0.66, 1.5, -0.5],
    [-0.46, 1.74, -0.52],
    [-0.12, 1.66, -0.66],
    [-0.08, 1.42, -0.76],
  ];
  clay.tube(raw, wound, 0.05, 0.035);
}

function addCheeks(clay) {
  // Poskiluut, posken aukko ja korvien paikat
  for (const side of [-1, 1]) {
    clay.tube(
      bone,
      [
        [side * 0.3, 0.72, -0.76],
        [side * 0.62, 0.76, -0.6],
        [side * 0.82, 0.88, -0.1],
      ],
      0.12,
      0.09,
    );
    clay.ball(rot, [side * 0.84, 1.05, 0.12], [0.2, 0.36, 0.3], { rough: 0.15, detail: 10 });
    clay.tube(
      raw,
      [
        [side * 0.56, 0.68, -0.52],
        [side * 0.6, 0.4, -0.44],
        [side * 0.54, 0.12, -0.4],
      ],
      0.05,
      0.035,
    );
    clay.tube(
      raw,
      [
        [side * 0.66, 0.7, -0.36],
        [side * 0.68, 0.4, -0.3],
        [side * 0.6, 0.14, -0.28],
      ],
      0.05,
      0.035,
    );
  }
}

function addVeins(clay) {
  // Jäätyneet suonet ohimoilla
  clay.tube(
    vein,
    [
      [0.5, 1.72, -0.5],
      [0.72, 1.5, -0.42],
      [0.78, 1.2, -0.4],
      [0.7, 1.0, -0.5],
    ],
    0.024,
    0.01,
  );
  clay.tube(
    vein,
    [
      [0.74, 1.4, -0.42],
      [0.86, 1.3, -0.14],
      [0.88, 1.1, 0],
    ],
    0.018,
    0.008,
  );
  clay.tube(
    vein,
    [
      [-0.7, 1.3, -0.38],
      [-0.82, 1.1, -0.2],
      [-0.76, 0.9, -0.2],
    ],
    0.02,
    0.01,
  );
}

function addEyes(clay, eyes) {
  clay.ball(coal, [-0.37, 1.0, -0.66], [0.5, 0.44, 0.34], { detail: 16 });
  clay.ball(coal, [0.37, 1.0, -0.66], [0.44, 0.38, 0.34], { detail: 16 });
  clay.ball(eyes, [-0.36, 0.99, -0.79], [0.25, 0.23, 0.14], { detail: 14 });
  clay.ball(eyes, [0.37, 1.0, -0.79], [0.17, 0.16, 0.12], { detail: 12 });
  // Raskaat kulmat ja silmänaluset
  clay.tube(
    flesh,
    [
      [-0.72, 1.36, -0.58],
      [-0.42, 1.26, -0.82],
      [-0.08, 1.08, -0.86],
    ],
    0.1,
    0.12,
    { rough: 0.03 },
  );
  clay.tube(
    flesh,
    [
      [0.7, 1.38, -0.56],
      [0.4, 1.26, -0.82],
      [0.08, 1.08, -0.86],
    ],
    0.1,
    0.12,
    { rough: 0.03 },
  );
  clay.tube(
    rot,
    [
      [-0.62, 0.86, -0.7],
      [-0.38, 0.76, -0.82],
      [-0.16, 0.84, -0.84],
    ],
    0.05,
    0.04,
  );
  clay.tube(
    rot,
    [
      [0.6, 0.86, -0.7],
      [0.38, 0.79, -0.82],
      [0.17, 0.86, -0.84],
    ],
    0.05,
    0.04,
  );
}

// Mädäntynyt porkkana on taittunut keskeltä
function addNose(clay) {
  clay.ball(coal, [0, 0.8, -0.78], [0.32, 0.32, 0.2], { detail: 12 });
  clay.limb(carrot, [0, 0.82, -0.72], [0.02, 0.8, -1.12], 0.16, 0.115, { rough: 0.06, detail: 12 });
  clay.tube(
    carrot,
    [
      [0.02, 0.8, -1.1],
      [0.07, 0.7, -1.26],
      [0.1, 0.52, -1.32],
    ],
    0.105,
    0.03,
    { detail: 8 },
  );
  clay.ball(rot, [0.02, 0.86, -1.08], [0.2, 0.13, 0.2], { rough: 0.2, detail: 8 });
  for (let i = 0; i < 3; i++) {
    const z = -0.82 - i * 0.11;
    clay.tube(
      rot,
      [
        [-0.12, 0.86, z],
        [0, 0.95 - i * 0.02, z],
        [0.12, 0.86, z],
      ],
      0.014,
      0.014,
      { detail: 4 },
    );
  }
}

function addTeeth(clay) {
  clay.tube(
    raw,
    [
      [-0.5, 0.5, -0.42],
      [-0.3, 0.47, -0.74],
      [0.3, 0.47, -0.74],
      [0.5, 0.5, -0.42],
    ],
    0.045,
  );
  for (let i = 0; i < 9; i++) {
    if (i === 6) continue; // hammas puuttuu
    const angle = -1 + (i / 8) * 2;
    const x = Math.sin(angle) * 0.5;
    const z = -0.3 - Math.cos(angle) * 0.46;
    const length = i === 2 || i === 7 ? 0.36 : 0.2 + (i % 2) * 0.06;
    clay.limb(bone, [x, 0.48, z], [x * 0.96, 0.48 - length, z + 0.02], 0.058, 0.02, { detail: 7 });
  }
}

function addCrown(clay) {
  const band = Array.from({ length: 16 }, (_, i) => {
    const angle = (i / 16) * Math.PI * 2;
    return [Math.sin(angle) * 0.84, 1.66, 0.1 - Math.cos(angle) * 0.84];
  });
  clay.tube(iron, band, 0.13, 0.13, { isClosed: true, steps: 48, detail: 8 });
  for (let i = 0; i < 13; i++) {
    const angle = (i / 13) * Math.PI * 2;
    const height = i === 0 ? 1.55 : 0.6 + ((i * 5) % 6) * 0.17;
    const [x, z] = [Math.sin(angle), -Math.cos(angle)];
    const start = [x * 0.82, 1.62, 0.1 + z * 0.82];
    const end = [x * (0.92 + height * 0.14), 1.7 + height, 0.1 + z * (0.92 + height * 0.14)];
    clay.crystal(i % 3 === 1 ? darkIce : ice, start, end, 0.13 + height * 0.05);
    if (i % 3 === 0)
      clay.ball(vein, [x * 0.97, 1.65, 0.1 + z * 0.97], [0.15, 0.19, 0.15], { detail: 8 });
  }
}

export function buildJaw(jaw) {
  const clay = new Clay();
  const arch = [
    [-0.62, 0.3, 0.2],
    [-0.62, -0.06, -0.12],
    [-0.44, -0.16, -0.62],
    [0, -0.2, -0.86],
    [0.44, -0.16, -0.62],
    [0.62, -0.06, -0.12],
    [0.62, 0.3, 0.2],
  ];
  clay.tube(bone, arch, 0.13, 0.13, { steps: 34, detail: 9, rough: 0.02 });
  clay.ball(bone, [0, -0.24, -0.8], [0.52, 0.32, 0.34], { rough: 0.05 }); // leuankärki
  clay.ball(rot, [0, -0.22, -0.3], [0.95, 0.24, 0.95], { rough: 0.12 });
  clay.tube(
    raw,
    [
      [0, -0.1, -0.1],
      [0.02, 0.0, -0.45],
      [0.08, -0.06, -0.74],
    ],
    0.17,
    0.09,
    { rough: 0.05, detail: 9 },
  ); // kieli
  for (let i = 0; i < 8; i++) {
    if (i === 3) continue;
    const angle = -0.95 + (i / 7) * 1.9;
    const x = Math.sin(angle) * 0.5;
    const z = -0.38 - Math.cos(angle) * 0.44;
    const length = i === 1 || i === 6 ? 0.36 : 0.2;
    clay.limb(bone, [x, -0.06, z], [x, -0.06 + length, z - 0.02], 0.055, 0.02, { detail: 7 });
  }
  // Jääpuikkoparta
  for (const [x, length] of [
    [-0.46, 0.45],
    [-0.3, 0.75],
    [-0.12, 1.05],
    [0.06, 0.8],
    [0.22, 0.95],
    [0.4, 0.5],
  ]) {
    const z = -0.84 + Math.abs(x) * 0.5;
    clay.crystal(ice, [x, -0.24, z], [x * 0.92, -0.24 - length, z - 0.06], 0.085, 5);
  }
  clay.into(jaw);
}
