// Kenttä: kirkon piha, tuomiokirkko, raitiovaunu ja tiilitorni.
// Pohjoinen on miinus-z eli kirkko on pelaajan edessä.
import { COLORS as C } from './kit.js';
import {
  christmasTree,
  house,
  iceCube,
  marketStall,
  skyline,
  snowWall,
  streetLamp,
} from './pieces.js';
import { winterDusk } from './themes.js';

export const senaatintori = {
  id: 'senaatintori',
  name: 'Kirkon piha',
  intro:
    'Lumiukot vartioivat kirkkoa. Voita kolme aaltoa, niin ovet aukeavat. ' +
    'Hae katoilta glögiä ja jättipalloja.',
  arrival: 'Voita kolme aaltoa, niin kirkon ovet aukeavat',
  extraWaves: 2, // tarinassa aallot ovat näin paljon vaikeampia kuin ensimmäisessä kentässä
  bestScoreKey: 'lumisota-ennatys-2',
  theme: winterDusk,
  halfSize: 36, // lumiukkojen liikkumisalue keskipisteestä metreinä
  edge: 39.5, // näin kauas pelaaja pääsee
  playerStart: { x: 0, y: 0, z: 27 },
  // Kirkon ovet pylväikön takana
  exit: {
    to: 'kirkko',
    afterWave: 3,
    news: 'Kirkon ovet aukesivat',
    goal: 'Mene kirkkoon',
    x: 0,
    y: 4.4,
    z: -27.3,
    width: 2,
    height: 3.8,
  },
  spawns: [
    { x: -26, z: 13 },
    { x: 26, z: 12 },
    { x: -20, z: -10 },
    { x: 20, z: -10 },
    { x: -10, z: -23 },
    { x: 10, z: -23 },
    { x: -26, z: 26 },
    { x: 27, z: 27 },
  ],
  // Kerättävien paikat. Esine laskeutuu korkeudesta from ensimmäiselle pinnalle.
  pickups: [
    { x: -14, z: 14, from: 6 }, // raitiovaunu
    { x: -6, z: 14, from: 6 },
    { x: 19, z: 3, from: 14 }, // torni
    { x: 9, z: 21, from: 6 }, // torikojut
    { x: -22, z: 4, from: 6 },
    { x: 32.5, z: 6, from: 14 }, // talojen katot
    { x: 0, z: 33, from: 10 },
    { x: -32.5, z: 8, from: 14 },
    { x: 18, z: 33, from: 14 },
    { x: 0, z: -24.5, from: 9 }, // kirkon portaiden yläpää
    { x: -32.5, z: 23, from: 14 },
    { x: 32.5, z: 22, from: 14 },
  ],
  // Alkuvalikon kamera heiluu hitaasti sivulta toiselle (sway)
  menuCamera: {
    position: { x: 4, y: 6.5, z: 29, sway: 5 },
    target: { x: -5, y: 6, z: -12, sway: 2 },
  },
  menuCast: [
    { kind: 'normal', x: 5, z: 10, yaw: 2.9 },
    { kind: 'fast', x: 5.5, z: 17, yaw: 3.3 },
    { kind: 'big', x: 2, z: 5, yaw: 3.1 },
  ],

  build(kit) {
    cathedral(kit);
    tram(kit);
    tower(kit, 19, 3);
    reindeerStatue(kit);
    christmasTree(kit, -15, -4);
    stalls(kit);
    covers(kit);
    lamps(kit);
    surroundings(kit);
  },
};

function cathedral(kit) {
  // Kymmenen askelmaa, joita pitkin myös lumiukot pääsevät ylös
  for (let i = 0; i < 10; i++) {
    kit.box(0, 0, -17.5 - i * 0.5, 40, 0.4 * (i + 1), 11 - i, C.granite);
  }
  kit.box(0, 0, -30, 64, 4, 16, C.granite);
  kit.snowTop(0, 4.01, -30, 64, 16, 0.06);
  for (const side of [-1, 1]) {
    kit.box(side * 21, 0, -17, 2, 4.6, 10, C.stone);
    kit.snowCap(side * 21, 4.6, -17, 2, 10);
  }

  // Runko, pylväikkö ja päätykolmio
  kit.box(0, 4, -32, 22, 9, 9, C.white);
  kit.box(0, 4, -26.9, 13, 0.4, 1.4, C.granite);
  for (let i = 0; i < 6; i++) kit.box(-5.5 + i * 2.2, 4.4, -26.9, 0.7, 6.4, 0.7, C.white);
  kit.box(0, 10.8, -27, 13.4, 0.9, 1.8, C.white);
  kit.box(0, 11.7, -27, 12.4, 0.45, 1.6, C.white);
  for (let i = 1; i < 5; i++) {
    const color = i === 4 ? C.gold : C.white;
    kit.decor(0, 11.7 + i * 0.45, -27, 12.4 - i * 2.5, 0.45, 1.6, color);
  }
  kit.snowCap(0, 13, -32, 22, 9);

  // Ovi ja ikkunat
  kit.lamp(0, 4.4, -27.46, 1.8, 3.6, 0.12);
  for (const x of [-9, -7.4, 7.4, 9]) kit.lamp(x, 6, -27.46, 0.8, 2.6, 0.12);

  dome(kit, 0, 13, -32, 2);
  dome(kit, -9, 13, -29.6, 0.8);
  dome(kit, 9, 13, -29.6, 0.8);
}

function dome(kit, x, y, z, scale) {
  const layers = [
    { width: 4, height: 0.5 },
    { width: 3.6, height: 0.9 },
    { width: 2.8, height: 0.7 },
    { width: 1.8, height: 0.5 },
    { width: 0.7, height: 0.7 },
  ];
  const s = scale;
  kit.box(x, y, z, 3.4 * s, 2.6 * s, 3.4 * s, C.white);
  for (const side of [-1, 0, 1]) {
    kit.lamp(x + side * s, y + 0.6 * s, z + 1.71 * s, 0.5 * s, 1.5 * s, 0.08);
  }
  let top = y + 2.6 * s;
  for (const { width, height } of layers) {
    kit.decor(x, top, z, width * s, height * s, width * s, C.dome);
    top += height * s;
  }
  // Risti
  kit.decor(x, y + 5.9 * s, z, 0.16 * s, 1.2 * s, 0.16 * s, C.gold);
  kit.decor(x, y + 6.5 * s, z, 0.7 * s, 0.16 * s, 0.16 * s, C.gold);
}

function tram(kit) {
  const z = 14;
  for (const rail of [-0.75, 0.75]) kit.decor(0, 0, z + rail, 60, 0.05, 0.12, C.dark);
  tramCar(kit, -15, z);
  tramCar(kit, -6.4, z);
  kit.box(-10.7, 0.5, z, 0.8, 2.2, 2, C.dark); // vaunujen välinen nivel
  // Jääaskelmat raitiovaunun katolle
  kit.box(-0.9, 0, z, 1.8, 1.1, 2.2, C.ice);
  kit.box(-1.5, 1.1, z, 1.2, 1.1, 2, C.ice);
}

function tramCar(kit, x, z) {
  kit.box(x, 0.35, z, 8, 1.35, 2.5, C.tram);
  kit.box(x, 1.7, z, 8, 1.1, 2.44, C.dark);
  kit.box(x, 2.8, z, 8, 0.45, 2.5, C.tramRoof);
  kit.snowTop(x, 3.28, z, 7.8, 2.3, 0.1);
  for (let i = 0; i < 5; i++) {
    for (const side of [-1, 1]) {
      kit.lamp(x - 3.1 + i * 1.55, 1.85, z + side * 1.21, 1.15, 0.8, 0.06);
    }
  }
  for (const wheels of [-2.5, 2.5]) kit.decor(x + wheels, 0, z, 1.4, 0.4, 2.1, C.dark);
  kit.solid(x, 0, z, 8, 0.35, 2.5); // vaunun alta ei pääse
}

function tower(kit, x, z) {
  // Jalusta ja askelma
  kit.box(x, 0, z, 8, 1.3, 8, C.stone);
  kit.snowCap(x, 1.2, z, 7.8, 7.8);
  kit.box(x - 4.6, 0, z, 1.4, 0.65, 3, C.ice);

  // Runko ja ikkunat
  kit.box(x, 1.3, z, 4.4, 10, 4.4, C.brick);
  for (const y of [4, 7]) {
    for (const side of [2.22, -2.22]) kit.lamp(x, y, z + side, 0.7, 1.5, 0.08);
    for (const side of [2.22, -2.22]) kit.lamp(x + side, y, z, 0.08, 1.5, 0.7);
  }

  // Tasanne ja katos
  kit.box(x, 11.3, z, 6, 0.5, 6, C.white);
  kit.snowTop(x, 11.82, z, 5.9, 5.9, 0.08);
  for (const sideZ of [-2.7, 2.7]) {
    for (const sideX of [-2.7, 2.7]) kit.box(x + sideX, 11.8, z + sideZ, 0.5, 3, 0.5, C.brick);
  }
  kit.box(x, 14.8, z, 6.6, 0.4, 6.6, C.dome);
  kit.box(x, 15.2, z, 4.4, 0.8, 4.4, C.dome);
  kit.snowCap(x, 16, z, 2.4, 2.4);
  kit.lamp(x, 14.1, z, 0.8, 0.7, 0.8);
}

function reindeerStatue(kit) {
  kit.box(0, 0, -1, 4, 0.9, 4, C.granite);
  kit.box(0, 0.9, -1, 2.4, 1.7, 3, C.granite);
  // Runko, jalat, kaula ja pää
  kit.box(0, 3.5, -1, 0.9, 0.9, 2, C.bronze);
  for (const x of [-0.3, 0.3]) {
    for (const z of [-0.8, 0.8]) kit.decor(x, 2.6, -1 + z, 0.2, 0.95, 0.2, C.bronze);
  }
  kit.decor(0, 4, 0.2, 0.5, 1, 0.5, C.bronze);
  kit.decor(0, 4.8, 0.5, 0.5, 0.5, 0.9, C.bronze);
  // Sarvet
  for (const side of [-1, 1]) {
    kit.decor(side * 0.35, 5.3, 0.3, 0.12, 0.9, 0.12, C.bronze);
    kit.decor(side * 0.7, 5.7, 0.3, 0.7, 0.12, 0.12, C.bronze);
    kit.decor(side, 5.7, 0.3, 0.12, 0.6, 0.12, C.bronze);
  }
}

function stalls(kit) {
  marketStall(kit, -22, 4, C.orange);
  marketStall(kit, -22, 9, C.white);
  marketStall(kit, 9, 21, C.orange);
  marketStall(kit, 15, 21, C.blue);
}

// Suojat lumipalloilta
function covers(kit) {
  snowWall(kit, -7, 5, 5, 1);
  snowWall(kit, 8, 6, 1, 5);
  snowWall(kit, 6, -7, 5, 1);
  snowWall(kit, -6, -8, 1, 3);
  snowWall(kit, -13, 24, 5, 1);
  snowWall(kit, 2, 21, 1, 4);
  snowWall(kit, 23, 15, 4, 1);
  snowWall(kit, 22, 25, 1, 4);
  snowWall(kit, -25, -7, 4, 1);
  snowWall(kit, 25, -7, 4, 1);

  iceCube(kit, 12, 0, -7, 2);
  iceCube(kit, 12.2, 2, -7, 1.3);
  iceCube(kit, -24, 0, 17, 2);
  iceCube(kit, -22.2, 0, 17.4, 1.2);
  iceCube(kit, 8, 0, 13, 1.6);
  iceCube(kit, -4, 0, 26, 1.4);
  iceCube(kit, 27, 0, 8, 2);
}

function lamps(kit) {
  streetLamp(kit, -5.5, -11);
  streetLamp(kit, 5.5, -11);
  streetLamp(kit, -10, 1);
  streetLamp(kit, 11, 1);
  streetLamp(kit, -19, 20);
  streetLamp(kit, 6, 25);
  streetLamp(kit, 26, 20);
  streetLamp(kit, -27, -2);
  streetLamp(kit, 27, -2);
  streetLamp(kit, -14, -24, 4); // kirkon tasanteella
  streetLamp(kit, 14, -24, 4);
}

function surroundings(kit) {
  // Itä
  house(kit, 35, -8, 10, 12, 9, C.yellow, 'w');
  house(kit, 35, 6, 10, 15, 11.5, C.pink, 'w');
  house(kit, 35, 22, 10, 16, 9, C.cream, 'w');
  // Länsi
  house(kit, -35, -7, 10, 14, 11.5, C.blue, 'e');
  house(kit, -35, 8, 10, 15, 9, C.yellow, 'e');
  house(kit, -35, 23, 10, 14, 11.5, C.brick, 'e');
  // Etelä
  house(kit, -20, 36, 20, 10, 9, C.cream, 'n');
  house(kit, 0, 36, 19, 10, 7, C.brick, 'n');
  house(kit, 20, 36, 20, 10, 11.5, C.yellow, 'n');
  // Kirkon molemmin puolin ja takana
  house(kit, -37, -30, 10, 17, 13, C.cream, 'e');
  house(kit, 37, -30, 10, 17, 13, C.blue, 'w');
  kit.box(0, 0, -40, 70, 9, 4, C.stone);
  kit.snowCap(0, 9, -40, 70, 4);

  skyline(kit);
}
