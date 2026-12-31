// Kenttä: lähiön piha pakkasaamuna. Kerrostalot, pulkkamäki, kaukalo ja leikkipaikka.
// Pohjoinen on miinus-z. Pihalla on väljää, joten suojat ovat ryhmissä ja välissä on avointa.
import { COLORS as C } from './kit.js';
import { iceCube, snowWall, streetLamp } from './pieces.js';
import {
  apartmentBlock,
  bench,
  binShelter,
  birch,
  carpetRack,
  forestRing,
  garages,
  snowyCar,
  spruce,
  waterTower,
  yardGate,
} from './suburb-pieces.js';
import { frostyMorning } from './themes.js';

const MUSTARD = 0xe0a94a;
const TERRACOTTA = 0xc9694f;
const TEAL = 0x4f9a94;
const RED = 0xd2483f;

const RINK = { x: 17, z: -5, w: 26, d: 16 };
const HILL_STEPS = 10;
const HILL_TOP = HILL_STEPS * 0.4;

const GATE = { x: 5, z: -35.4 }; // z on muurin etupinta

export const lahio = {
  id: 'lahio',
  name: 'Lähiön piha',
  intro:
    'Lumiukot ovat vallanneet pihan. Voita kolme aaltoa, niin portti kirkon pihalle aukeaa. ' +
    'Parvekkeille ja katoille pääset koukulla.',
  bestScoreKey: 'lumisota-ennatys-lahio',
  theme: frostyMorning,
  halfSize: 40,
  edge: 46,
  playerStart: { x: 0, y: 0, z: 29 },
  // Portti kerrostalojen välissä
  exit: {
    to: 'senaatintori',
    afterWave: 3,
    news: 'Portti aukesi',
    goal: 'Mene portista kirkon pihalle',
    x: GATE.x,
    y: 0,
    z: GATE.z + 0.15,
    width: 3.4,
    height: 3.6,
  },
  spawns: [
    { x: -20, z: -20 }, // pulkkamäki
    { x: 3, z: -26 },
    { x: 31, z: -18 },
    { x: 32, z: 7 },
    { x: -31, z: 2 },
    { x: -30, z: 26 },
    { x: 17, z: -5 }, // kaukalo
    { x: -6, z: -14 },
  ],
  pickups: [
    { x: -28, z: -27, from: 9 }, // lumilinna mäen päällä
    { x: -18, z: 5, from: 4 }, // liukumäen torni
    { x: 14, z: 17, from: 6 }, // jätekatos
    { x: -19, z: 39, from: 8 }, // autotallit
    { x: 40, z: 28, from: 8 },
    { x: 19, z: 39, from: 9 }, // kioski
    { x: -41, z: 6, from: 12 }, // rivitalo
    { x: -41, z: 22, from: 12 },
    { x: -14, z: -41, from: 22 }, // kerrostalojen katot
    { x: 26, z: -41, from: 25 },
    { x: 42, z: -14, from: 22 },
    { x: 17, z: -5, from: 3 }, // kaukalon keskiympyrä
  ],
  menuCamera: {
    position: { x: 8, y: 6.5, z: 33, sway: 5 },
    target: { x: -8, y: 5, z: -14, sway: 3 },
  },
  menuCast: [
    { kind: 'normal', x: 5, z: 21, yaw: 2.9 },
    { kind: 'fast', x: 7.5, z: 26.5, yaw: 3.2 },
    { kind: 'big', x: 0, z: 12, yaw: 3 },
  ],

  build(kit) {
    buildings(kit);
    yardGate(kit, GATE);
    sleddingHill(kit);
    snowCastle(kit);
    iceRink(kit);
    playground(kit);
    snowLantern(kit, 0, 3);
    parking(kit);
    yardThings(kit);
    covers(kit);
    trees(kit);
    lamps(kit);
    waterTower(kit, 4, -78);
    forestRing(kit);
  },
};

function buildings(kit) {
  // Pohjoisen kerrostalot. Niiden välistä näkyy vesitorni.
  const north = { z: -41, depth: 12, facing: 's' };
  apartmentBlock(kit, { ...north, x: -20, length: 40, storeys: 4, color: MUSTARD });
  apartmentBlock(kit, { ...north, x: 25, length: 30, storeys: 5, color: TERRACOTTA });
  // Itä: kerrostalo ja autotallit
  apartmentBlock(kit, {
    x: 42,
    z: -8,
    length: 44,
    depth: 12,
    storeys: 4,
    color: TEAL,
    facing: 'w',
  });
  garages(kit, { x: 40, z: 28, count: 6, facing: 'w', color: MUSTARD });
  // Länsi: matala rivitalo
  apartmentBlock(kit, {
    x: -41,
    z: 13,
    length: 46,
    depth: 10,
    storeys: 2,
    color: RED,
    facing: 'e',
  });
  // Etelä: autotallit ja kioski
  garages(kit, { x: -19, z: 39, count: 8, facing: 'n', color: TEAL });
  kiosk(kit, 19, 39);
  // Lumikinokset sulkevat talojen välit
  kit.box(42, 0, -32.4, 10, 2.2, 4.6, C.snow);
  kit.box(5, 0, -39, 10, 1.4, 6, C.snow);
  kit.box(5, 1.4, -40, 8, 1.2, 4, C.snow);
}

function kiosk(kit, x, z) {
  const front = z - 3.5;
  kit.box(x, 0, z, 20, 3.6, 7, C.cream);
  kit.decor(x, 0, z, 20.2, 0.6, 7.2, C.stone);
  kit.decor(x, 3.1, z, 20.6, 0.6, 7.6, RED);
  kit.snowTop(x, 3.8, z, 20.4, 7.4, 0.22);
  // Näyteikkunat, luukku ja raidallinen markiisi
  for (const offset of [-7.4, -4.6, 4.6, 7.4]) {
    kit.lamp(x + offset, 0.9, front - 0.04, 2.3, 1.7, 0.1);
  }
  kit.lamp(x, 1.1, front - 0.04, 3.4, 1.4, 0.1);
  for (let i = 0; i < 8; i++) {
    const color = i % 2 ? C.white : RED;
    kit.decor(x - 2.45 + i * 0.7, 2.6, front - 0.6, 0.7, 0.14, 1.3, color);
  }
  kit.box(x, 0, front - 0.35, 4, 1, 0.6, C.wood);
  // Jäätelötötterö katolla
  kit.decor(x + 7, 3.9, z, 0.5, 0.8, 0.5, C.wood);
  kit.decor(x + 7, 4.7, z, 0.9, 0.7, 0.9, C.orange);
  kit.decor(x + 7, 5.4, z, 1.3, 1, 1.3, C.pink);
  kit.decor(x + 7, 6.4, z, 0.8, 0.6, 0.8, C.white);
}

// Metrin syvät askelmat, joita pitkin lumiukotkin pääsevät huipulle
function sleddingHill(kit) {
  const west = -36;
  const north = -36;
  for (let i = 0; i < HILL_STEPS; i++) {
    const east = -9 - i;
    const south = -11 - i;
    const w = east - west;
    const d = south - north;
    const color = i % 2 ? C.snow : 0xdfe8fa;
    kit.box(west + w / 2, 0, north + d / 2, w, 0.4 * (i + 1), d, color);
  }
  // Pulkat rinteessä ja mäen juurella
  sled(kit, -14, 1.6, -18, RED);
  sled(kit, -7, 0, -17, TEAL);
  sled(kit, -24, 0, -8.5, MUSTARD);
}

function sled(kit, x, y, z, color) {
  kit.decor(x, y, z, 0.8, 0.12, 1.6, color);
  for (const side of [-0.36, 0.36]) kit.decor(x + side, y + 0.12, z, 0.1, 0.16, 1.6, color);
}

// Lumilinna mäen huipulla. Aukot ovat etelässä ja idässä.
function snowCastle(kit) {
  const y = HILL_TOP;
  const wall = (x, z, w, d) => {
    kit.box(x, y, z, w, 1.3, d, C.snow);
    const isAlongX = w > d;
    const count = Math.floor((isAlongX ? w : d) / 1.4);
    for (let i = 0; i < count; i++) {
      const along = (i - (count - 1) / 2) * 1.4;
      const [px, pz] = isAlongX ? [x + along, z] : [x, z + along];
      kit.decor(px, y + 1.3, pz, 0.7, 0.45, 0.7, C.snow);
    }
  };
  wall(-32, -23, 6, 0.8);
  wall(-24.5, -23, 4, 0.8);
  wall(-22.5, -31.5, 0.8, 5);
  for (const [x, z] of [
    [-22.5, -23],
    [-22.5, -34],
    [-35, -23],
  ]) {
    kit.box(x, y, z, 1.8, 2.6, 1.8, C.ice);
    kit.box(x, y + 2.6, z, 2.2, 0.4, 2.2, C.snow);
  }
  // Lippu
  kit.decor(-22.5, y + 3, -23, 0.1, 2.4, 0.1, C.wood);
  kit.decor(-21.8, y + 4.6, -23, 1.3, 0.8, 0.06, RED);
}

function iceRink(kit) {
  const { x, z, w, d } = RINK;
  const boards = 1.05;
  kit.snowTop(x, 0.03, z, w, d, 0.05);
  kit.decor(x, 0.03, z, w - 0.4, 0.04, d - 0.4, 0xb9dcf5);
  // Viivat ja keskiympyrä
  kit.decor(x, 0.05, z, 0.25, 0.04, d - 0.4, RED);
  for (const side of [-1, 1]) {
    kit.decor(x + side * 4.5, 0.05, z, 0.25, 0.04, d - 0.4, 0x3f6fc0);
    kit.decor(x + side * 10.4, 0.05, z, 0.12, 0.04, d - 0.4, RED);
  }
  kit.decor(x, 0.06, z, 1, 0.04, 1, 0x3f6fc0);

  // Laidat. Neljän metrin portit ovat pitkillä sivuilla keskellä ja päädyissä.
  const longPart = (w - 4) / 2;
  const shortPart = (d - 4) / 2;
  for (const side of [-1, 1]) {
    for (const half of [-1, 1]) {
      const longX = x + half * (2 + longPart / 2);
      const shortZ = z + half * (2 + shortPart / 2);
      board(kit, longX, z + (side * d) / 2, longPart, 0.2, boards);
      board(kit, x + (side * w) / 2, shortZ, 0.2, shortPart, boards);
    }
    goal(kit, x + side * 10.8, z, side);
  }
}

function board(kit, x, z, w, d, h) {
  kit.box(x, 0, z, w, h, d, C.white);
  kit.decor(x, h, z, w + 0.06, 0.1, d + 0.06, RED);
  kit.decor(x, 0, z, w + 0.04, 0.2, d + 0.04, MUSTARD);
}

function goal(kit, x, z, side) {
  for (const end of [-1, 1]) kit.box(x, 0, z + end, 0.12, 1.3, 0.12, RED);
  kit.decor(x, 1.3, z, 0.12, 0.12, 2.12, RED);
  kit.box(x + side * 0.8, 0, z, 0.08, 1, 2, C.white);
  kit.decor(x + side * 0.4, 1.32, z, 0.9, 0.05, 2, C.white);
}

function playground(kit) {
  slideTower(kit, -18, 5);
  swings(kit, -11, 13);
  climbingFrame(kit, -10, 0);
  sandbox(kit, -19, 14);
  bench(kit, -14, 18);
  bench(kit, -23, 18);
}

// Torni ja liukumäki. Portaat takana ovat tarpeeksi matalat käveltäviksi.
function slideTower(kit, x, z) {
  kit.box(x, 0, z, 3, 2, 3, C.wood);
  kit.snowTop(x, 2.02, z, 2.9, 2.9, 0.06);
  for (const px of [-1.3, 1.3]) {
    for (const pz of [-1.3, 1.3]) kit.box(x + px, 2, z + pz, 0.2, 2.4, 0.2, RED);
  }
  kit.box(x, 4.4, z, 3.6, 0.3, 3.6, TEAL);
  kit.box(x, 4.7, z, 2.2, 0.5, 2.2, TEAL);
  kit.snowCap(x, 5.2, z, 1.8, 1.8);
  for (let i = 0; i < 4; i++) kit.box(x, 0, z + 2 + i, 2, 1.6 - i * 0.4, 1, C.wood);
  for (let i = 0; i < 8; i++) {
    const height = 1.75 - i * 0.22;
    kit.box(x + 1.75 + i * 0.5, 0, z, 0.5, height, 1.2, MUSTARD);
  }
  for (const side of [-0.7, 0.7]) kit.decor(x + 1.8, 1.75, z + side, 0.6, 0.35, 0.14, RED);
}

function swings(kit, x, z) {
  for (const end of [-2.6, 2.6]) {
    for (const lean of [-0.6, 0.6]) kit.box(x + end, 0, z + lean, 0.16, 2.9, 0.16, RED);
  }
  kit.box(x, 2.9, z, 5.6, 0.18, 0.18, RED);
  for (const [offset, color] of [
    [-1.2, TEAL],
    [1.2, MUSTARD],
  ]) {
    for (const rope of [-0.3, 0.3]) kit.decor(x + offset + rope, 0.7, z, 0.04, 2.2, 0.04, C.dark);
    kit.decor(x + offset, 0.6, z, 0.8, 0.1, 0.4, color);
  }
}

function climbingFrame(kit, x, z) {
  const posts = [-1.5, 0, 1.5];
  for (const px of posts) {
    for (const pz of posts) kit.box(x + px, 0, z + pz, 0.14, 2.6, 0.14, TEAL);
    for (const y of [0.9, 1.75, 2.55]) {
      kit.decor(x + px, y, z, 0.1, 0.1, 3.1, MUSTARD);
      kit.decor(x, y, z + px, 3.1, 0.1, 0.1, MUSTARD);
    }
  }
}

function sandbox(kit, x, z) {
  for (const side of [-1, 1]) {
    kit.box(x, 0, z + side * 2, 4.2, 0.35, 0.3, C.wood);
    kit.box(x + side * 2, 0, z, 0.3, 0.35, 4.2, C.wood);
  }
  kit.decor(x, 0, z, 3.8, 0.12, 3.8, C.cream);
  kit.decor(x + 0.8, 0.12, z - 0.6, 0.5, 0.5, 0.5, RED);
  kit.decor(x - 0.9, 0.12, z + 0.5, 0.9, 0.4, 0.9, C.snow);
}

// Jättikokoinen lumilyhty pihan keskellä: kerroksittain lumipalloja ja valo sisällä
function snowLantern(kit, x, z) {
  const rings = [
    { radius: 2.6, count: 12, size: 1.2 },
    { radius: 2.1, count: 10, size: 1.15 },
    { radius: 1.55, count: 8, size: 1.05 },
    { radius: 1, count: 6, size: 0.95 },
    { radius: 0.45, count: 4, size: 0.8 },
  ];
  let y = 0;
  rings.forEach(({ radius, count, size }, layer) => {
    for (let i = 0; i < count; i++) {
      const angle = ((i + (layer % 2) * 0.5) / count) * Math.PI * 2;
      const color = (i + layer) % 3 ? C.snow : C.ice;
      const ballX = x + Math.cos(angle) * radius;
      const ballZ = z + Math.sin(angle) * radius;
      kit.decor(ballX, y, ballZ, size * 0.95, size, size * 0.95, color);
    }
    kit.solid(x, y, z, radius * 2 + size * 0.7, size, radius * 2 + size * 0.7);
    y += size;
  });
  kit.lamp(x, 0.3, z, 2.6, 2.6, 2.6, 0xffb45a);
  kit.lamp(x, y, z, 0.5, 0.5, 0.5, 0xffb45a);
  kit.glow(x, 0.05, z, 14);
}

function parking(kit) {
  const cars = [
    { z: 13, color: RED },
    { z: 17, color: C.blue },
    { z: 25, color: MUSTARD },
    { z: 33, color: C.tram },
  ];
  for (const { z, color } of cars) snowyCar(kit, 32.5, z, color);
  for (let z = 11; z <= 35; z += 4) kit.decor(32, 0, z, 5.5, 0.05, 0.14, C.stone);
  snowyCar(kit, 23, 27, C.cream, false);
}

function yardThings(kit) {
  binShelter(kit, 14, 17);
  carpetRack(kit, -29, 13, RED);
  carpetRack(kit, -29, 17, TEAL);
  bench(kit, 10, 9);
  bench(kit, 20, 9);
}

function covers(kit) {
  snowWall(kit, -6, 21, 5, 1);
  snowWall(kit, 12, 24, 1, 5);
  snowWall(kit, -27, 23, 1, 5);
  snowWall(kit, 9, -18, 6, 1);
  snowWall(kit, 24, -20, 6, 1);
  snowWall(kit, -2, -9, 5, 1);
  snowWall(kit, -28, -3, 5, 1);
  iceCube(kit, 4, 0, 18, 1.6);
  iceCube(kit, 5.4, 0, 18.5, 1.1);
  iceCube(kit, 2, 0, -20, 2);
  iceCube(kit, 2.2, 2, -20, 1.2);
  iceCube(kit, -15, 0, 28, 1.6);
}

function trees(kit) {
  spruce(kit, -3, -29, 9);
  spruce(kit, 11, -30, 8);
  spruce(kit, -33, 31, 8);
  spruce(kit, 29, -28, 7);
  spruce(kit, 3, 38, 8);
  spruce(kit, -1, 41, 9);
  birch(kit, -4, -4, 7);
  birch(kit, 4, 11, 6.5);
  birch(kit, -24, 9, 7.5);
  birch(kit, 25, 12, 7);
  birch(kit, -21, 31, 6.5);
  birch(kit, -9, 32, 7);
}

function lamps(kit) {
  streetLamp(kit, -5, 9);
  streetLamp(kit, 9, 21);
  streetLamp(kit, -25, 28);
  streetLamp(kit, 27, 21);
  streetLamp(kit, 3, -15);
  streetLamp(kit, 32, -16);
  streetLamp(kit, -31, 8);
  // Kaukalon valot
  for (const x of [5, 29]) {
    for (const z of [-15, 5]) streetLamp(kit, x, z);
  }
}
