// Kenttä: valtava puinen kirkkosali. Sisään tullaan torin kirkon ovista.
// Pelaaja aloittaa etelästä urkuparven alta, ja alttari on pohjoisessa.
import {
  arch,
  banner,
  candelabra,
  candleStand,
  candleTable,
  crate,
  pew,
  pillar,
  roseWindow,
  stainedWindow,
  textured,
  WOOD as W,
} from './church-pieces.js';
import { candlelit } from './themes.js';

// Salin mitat metreinä keskeltä mitattuna
const HALF_WIDTH = 34;
const HALF_LENGTH = 46;
const NAVE = 14; // keskilaivan puolikas
const PILLAR_Z = [-20, -8, 4, 16, 28];
const BAY = 12; // pylväsväli
const PILLAR_HEIGHT = 14;
const CLERESTORY = 18; // yläseinän alareuna
const NAVE_WALL_TOP = 26;
const RIDGE = 34;
const GALLERY = { y: 8, inner: 26, from: -26, to: 34 };
const CHOIR = { front: -27, steps: 5, height: 2 };
const LOFT = { y: 9, front: 37 };
const HATCH = { x: 0, y: CHOIR.height, z: -42 };

export const kirkko = {
  id: 'kirkko',
  name: 'Kirkkosali',
  intro:
    'Kaapu-ukot vartioivat kirkkoa ja heittelevät kynttilöitä. ' +
    'Heilahda koukulla kattokruunuihin, parville ja saarnatuoliin.',
  arrival: 'Elämäsi palautuivat. Kaapu-ukot heräävät!',
  hasBell: true,
  bestScoreKey: 'lumisota-ennatys-kirkko',
  extraWaves: 3,
  theme: candlelit,
  enemyStyle: 'monk',
  echo: 0.55, // kaiun voimakkuus 0..1
  halfSize: HALF_LENGTH,
  edge: HALF_LENGTH,
  playerStart: { x: 0, y: 0, z: 40 },
  spawns: [
    { x: 0, z: -35 }, // kuori
    { x: -9, z: -35 },
    { x: 9, z: -35 },
    { x: -20, z: -38 }, // sivulaivat
    { x: 20, z: -38 },
    { x: -20, z: -2 },
    { x: 20, z: -2 },
    { x: -20, z: 32 },
    { x: 20, z: 32 },
  ],
  pickups: [
    { x: 0, z: -14, from: 16 }, // kattokruunut
    { x: 0, z: 10, from: 16 },
    { x: 0, z: 30, from: 16 },
    { x: -30, z: -10, from: 12 }, // parvet
    { x: 30, z: 0, from: 12 },
    { x: -30, z: 20, from: 12 },
    { x: 30, z: 26, from: 12 },
    { x: 8, z: 40, from: 14 }, // urkuparvi
    { x: -8, z: 40, from: 14 },
    { x: -11.4, z: -8, from: 7 }, // saarnatuoli
    { x: 0, z: -33, from: 8 }, // alttarin edusta
  ],
  hanging: [
    { kind: 'chandelier', x: 0, y: 12, z: -14, radius: 4, ceiling: RIDGE, light: true },
    { kind: 'chandelier', x: 0, y: 12, z: 10, radius: 5, ceiling: RIDGE, light: true },
    { kind: 'chandelier', x: 0, y: 12, z: 30, radius: 3.4, ceiling: RIDGE, light: true },
    ...[-20, 20].flatMap((x) =>
      [-8, 16].map((z) => ({ kind: 'chandelier', x, y: 10.5, z, radius: 1.8, ceiling: 20.5 })),
    ),
  ],
  // Lukittu luukku kellariin. Avain on urkuparvella.
  exit: {
    to: 'kellari',
    kind: 'hatch',
    ...HATCH,
    width: 2.7,
    depth: 1.9,
    key: { x: 5.6, y: LOFT.y, z: 41 },
    afterWave: 3,
    news: 'Avain ilmestyi urkuparvelle',
    goal: 'Hae avain urkuparvelta',
    goalWithKey: 'Avaa luukku alttarin takana',
    lockedHint: 'Voita kolme aaltoa, niin avain ilmestyy',
    hint: 'Avain on urkuparvella',
  },
  menuCamera: {
    position: { x: 3, y: 5.5, z: 38, sway: 4 },
    target: { x: -3, y: 8.5, z: -20, sway: 2 },
  },
  menuCast: [
    { kind: 'normal', x: 2.2, z: 24, yaw: 3 },
    { kind: 'fast', x: 0.3, z: 29, yaw: 3.2 },
    { kind: 'big', x: 0.8, z: 9, yaw: 3.1 },
  ],

  build(kit) {
    floors(kit);
    outerWalls(kit);
    ceilings(kit);
    arcades(kit);
    galleries(kit);
    windows(kit);
    choir(kit);
    altar(kit);
    cellarHatch(kit);
    pulpit(kit);
    pews(kit);
    organLoft(kit);
    entrance(kit);
    sideAisles(kit);
  },
};

function floors(kit) {
  textured(kit, 'planks', () => kit.decor(0, -0.1, 0, NAVE * 2, 0.12, 92, 0x9a6d44));
  textured(kit, 'tiles', () => {
    for (const side of [-1, 1]) kit.decor(side * 24, -0.1, 0, 20, 0.12, 92, 0x8d8582);
  });
  // Käytävän matto kultareunoineen
  const length = HALF_LENGTH - CHOIR.front;
  const middle = (HALF_LENGTH + CHOIR.front) / 2;
  textured(kit, 'cloth', () => kit.decor(0, 0, middle, 3.4, 0.05, length, W.red));
  for (const side of [-1, 1]) kit.decor(side * 1.55, 0, middle, 0.16, 0.07, length, W.gold);
}

function outerWalls(kit) {
  const top = 42;
  for (const side of [-1, 1]) {
    textured(kit, 'planks', () => {
      kit.wall(side * (HALF_WIDTH + 2), 0, 0, 4, top, 100, W.oak);
      kit.wall(0, 0, side * (HALF_LENGTH + 2), 76, top, 4, W.oak);
    });
    textured(kit, 'stone', () => {
      kit.decor(side * (HALF_WIDTH - 0.15), 0, 0, 0.3, 1.6, 92, W.darkStone);
      kit.decor(0, 0, side * (HALF_LENGTH - 0.15), 68, 1.6, 0.3, W.darkStone);
    });
    // Seinähirret pylväiden kohdalla
    textured(kit, 'log', () => {
      for (const z of [-44, -32, ...PILLAR_Z, 40]) {
        kit.decor(side * (HALF_WIDTH - 0.35), 0, z, 0.7, 20, 1.2, W.walnut);
      }
    });
  }
}

function ceilings(kit) {
  textured(kit, 'planks', () => {
    // Sivulaivojen katto nousee portaittain keskilaivaa kohti
    for (let i = 0; i < 4; i++) {
      for (const side of [-1, 1]) {
        const x = side * (HALF_WIDTH - 2.5 - i * 5);
        kit.wall(x, 18 + i * 1.2, 0, 5, 24, 92, W.dark);
      }
    }
    // Keskilaivan seinät kaarien yläpuolella ja porrastettu harjakatto
    const steps = NAVE / 2;
    for (const side of [-1, 1]) {
      kit.wall(side * NAVE, CLERESTORY, 0, 1.6, 24, 92, W.honey);
      for (let i = 0; i < steps; i++) {
        const y = NAVE_WALL_TOP + ((RIDGE - NAVE_WALL_TOP) * i) / (steps - 1);
        kit.wall(side * (NAVE - 1 - i * 2), y, 0, 2, 42 - y, 92, i % 2 ? W.walnut : 0x8f6540);
      }
    }
  });
  // Kattopalkit, joille voi hypätä koukulla
  textured(kit, 'log', () => {
    for (const z of [-32, ...PILLAR_Z]) {
      kit.box(0, 23.6, z, NAVE * 2, 0.9, 0.9, W.dark);
      kit.decor(0, 24.5, z, 0.8, RIDGE - 24.5, 0.8, W.dark);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          kit.decor(side * (12.4 - i * 1.2), 20.4 + i * 0.8, z, 1.3, 0.9, 0.7, W.dark);
        }
      }
    }
  });
}

function arcades(kit) {
  for (const side of [-1, 1]) {
    const x = side * NAVE;
    for (const z of PILLAR_Z) pillar(kit, x, z, PILLAR_HEIGHT);
    pillar(kit, x, -32, PILLAR_HEIGHT);
    pillar(kit, x, 40, PILLAR_HEIGHT);
    for (const z of [-26, -14, -2, 10, 22, 34]) arch(kit, x, z, BAY - 2, PILLAR_HEIGHT);
    // Yläikkunat kaarien päällä
    for (const z of [-26, -14, -2, 10, 22, 34]) {
      for (const dz of [-1, 0, 1]) {
        const height = dz === 0 ? 3.4 : 2.7;
        kit.lamp(x - side * 0.85, 20, z + dz * 0.9, 0.1, height, 0.7, 0x7f9fe6);
      }
      textured(kit, 'stone', () => {
        kit.decor(x - side * 0.85, 19.6, z, 0.3, 0.4, 3.4, W.stone);
      });
    }
  }
  // Viirit pylväissä
  for (const z of [-20, 4, 28]) {
    banner(kit, -NAVE + 1.25, 11.5, z, 5.5, W.red, false);
    banner(kit, NAVE - 1.25, 11.5, z, 5.5, 0x2f5a8c, false);
  }
}

function galleries(kit) {
  const { y, inner, from, to } = GALLERY;
  const length = to - from;
  const middle = (from + to) / 2;
  const width = HALF_WIDTH - inner;
  for (const side of [-1, 1]) {
    const x = side * (inner + width / 2);
    const edge = side * inner;
    textured(kit, 'planks', () => {
      kit.box(x, y - 0.6, middle, width, 0.6, length, W.oak);
      kit.box(edge, y, middle, 0.25, 0.35, length, W.walnut);
      kit.box(edge, y + 0.35, middle, 0.12, 0.45, length, W.honey);
      kit.box(edge, y + 0.8, middle, 0.35, 0.14, length, W.dark);
    });
    textured(kit, 'log', () => {
      for (let z = from + 1; z <= to; z += 7.25) {
        kit.box(edge, 0, z, 0.8, y - 0.6, 0.8, W.walnut);
        kit.decor(edge, y - 1.4, z, 1.6, 0.8, 0.7, W.dark);
        kit.candle(edge - side * 0.5, 4, z, 0.4, 1.2);
        kit.decor(edge - side * 0.45, 3.85, z, 0.4, 0.15, 0.3, W.gold);
      }
      for (let z = from + 1.5; z < to; z += 1.5) {
        kit.decor(edge, y + 0.35, z, 0.2, 0.45, 0.2, W.dark);
      }
    });
    galleryStairs(kit, side);
    for (const z of [-14, 10]) banner(kit, edge - side * 0.25, y - 0.1, z, 3.4, W.red, false);
    for (const z of [-20, 4, 28]) candleStand(kit, side * 32, y, z);
    crate(kit, side * 31, y, -22, 1.4);
    crate(kit, side * 32.6, y, -22.4, 1);
    crate(kit, side * 32, y, 14, 1.2);
  }
}

// Portaat parvelle salin eteläpäästä
function galleryStairs(kit, side) {
  const count = 16;
  const depth = 0.72;
  textured(kit, 'planks', () => {
    for (let i = 0; i < count; i++) {
      const height = GALLERY.y - i * 0.5;
      const z = GALLERY.to + depth * (i + 0.5);
      kit.box(side * 31.4, 0, z, 3.2, height, depth, i % 2 ? W.honey : W.oak);
    }
  });
}

function windows(kit) {
  for (const z of [-26, -14, -2, 10, 22]) {
    for (const side of [-1, 1]) stainedWindow(kit, side, side * HALF_WIDTH, 9.4, z);
    // Kuunvalo tulee lännestä ja piirtää kiilat salin poikki
    for (const [y, strength] of [
      [16, 0.1],
      [13.5, 0.12],
      [11, 0.1],
    ]) {
      const from = { x: -HALF_WIDTH + 0.3, y, z };
      kit.shaft(from, { x: from.x + y * 1.45, y: 0.1, z: z - 2.5 }, 3, 0x8fb0ff, strength);
    }
    kit.glow(-15, 0.05, z - 2, 9, 0x5f7fe0);
  }
  roseWindow(kit, 0, 18, -HALF_LENGTH + 0.1, 5.6);
  for (const dx of [-2.4, 0, 2.4]) {
    const from = { x: dx, y: 18, z: -HALF_LENGTH + 0.6 };
    kit.shaft(from, { x: dx * 2, y: 2.2, z: -26 }, 0.1, 0xffd9a0, 0.05);
  }
}

// Korotettu kuori, jonne noustaan loivia askelmia
function choir(kit) {
  const { front, steps, height } = CHOIR;
  const rise = height / steps;
  for (let i = 0; i < steps; i++) {
    const south = front - i;
    const depth = south + HALF_LENGTH;
    textured(kit, 'stone', () => {
      kit.box(0, 0, south - depth / 2, NAVE * 2 - 3.2, rise * (i + 1), depth, W.stone);
    });
    textured(kit, 'cloth', () => {
      kit.decor(0, rise * (i + 1), south - 0.5, 3.4, 0.05, 1, W.red);
    });
  }
  const floorFront = front - steps + 1;
  textured(kit, 'cloth', () => kit.decor(0, height, floorFront - 3.4, 3.4, 0.05, 5.2, W.red));
  // Matala kaide askelmien molemmin puolin
  textured(kit, 'planks', () => {
    for (const side of [-1, 1]) {
      kit.box(side * 8.4, height, floorFront - 0.4, 6, 0.8, 0.3, W.oak);
      kit.box(side * 8.4, height + 0.8, floorFront - 0.4, 6.2, 0.14, 0.5, W.walnut);
    }
  });
  for (const side of [-1, 1]) {
    candelabra(kit, side * 4.4, height, floorFront - 1.2);
    for (const z of [-36, -40, -44]) candleStand(kit, side * 10.8, height, z, 2);
  }
}

function altar(kit) {
  const y = CHOIR.height;
  textured(kit, 'stone', () => {
    kit.box(0, y, -38, 6.4, 0.3, 3, W.darkStone);
    kit.box(0, y + 0.3, -38, 5, 1, 1.7, W.stone);
  });
  textured(kit, 'cloth', () => {
    kit.box(0, y + 1.3, -38, 5.4, 0.12, 2, W.cream);
    kit.decor(0, y + 0.5, -37.1, 2, 0.9, 0.08, W.red);
  });
  kit.decor(0, y + 0.7, -37.04, 0.18, 0.55, 0.08, W.gold);
  kit.decor(0, y + 0.95, -37.04, 0.5, 0.16, 0.08, W.gold);
  for (const side of [-1, 1]) candelabra(kit, side * 1.7, y + 1.42, -38, 2);

  // Kullattu alttarilaite
  textured(kit, 'carved', () => {
    kit.box(0, y, -45, 12, 1.2, 1.6, W.walnut);
    kit.box(0, y + 1.2, -45.2, 10.4, 6.4, 1.1, W.oak);
    kit.box(0, y + 7.6, -45.2, 11.4, 0.6, 1.4, W.gold);
    kit.box(0, y + 8.2, -45.2, 5, 1.4, 1, W.walnut);
    kit.decor(0, y + 9.6, -45.2, 5.6, 0.4, 1.2, W.gold);
  });
  textured(kit, 'log', () => {
    for (const x of [-4.9, -2.1, 2.1, 4.9]) {
      kit.decor(x, y + 1.2, -44.5, 0.6, 6.4, 0.6, W.gold);
    }
  });
  for (const x of [-3.5, 3.5]) {
    textured(kit, 'cloth', () => kit.decor(x, y + 1.8, -44.62, 1.8, 5, 0.1, 0x2f4f8c));
    kit.decor(x, y + 3, -44.55, 0.5, 2.6, 0.1, W.cream);
    kit.decor(x, y + 5.6, -44.55, 0.7, 0.7, 0.1, W.gold);
  }
  // Hohtava risti
  kit.decor(0, y + 1.6, -44.62, 3, 5.6, 0.1, W.dark);
  kit.lamp(0, y + 1.9, -44.5, 0.5, 4.9, 0.2, 0xffe7a8);
  kit.lamp(0, y + 4.8, -44.5, 2.2, 0.5, 0.2, 0xffe7a8);
  kit.light(0, y + 6, -40, 0xffc27a, 260, 34);
  kit.glow(0, y + 0.03, -40, 12, 0xffb060);
}

// Kellarin luukun kehys alttarin takana. Itse luukku on tiedostossa entities/hatch.js.
function cellarHatch(kit) {
  const { x, y, z } = HATCH;
  textured(kit, 'stone', () => {
    for (const side of [-1, 1]) {
      kit.decor(x + side * 1.55, y, z, 0.4, 0.14, 2.7, W.darkStone);
      kit.decor(x, y, z + side * 1.15, 3.5, 0.14, 0.4, W.darkStone);
    }
  });
  kit.decor(x, y, z, 2.7, 0.02, 1.9, 0x05070c);
}

// Saarnatuoli pylvään kyljessä
function pulpit(kit) {
  const x = -11.4;
  const z = -8;
  textured(kit, 'log', () => kit.box(x, 0, z, 0.9, 3.4, 0.9, W.walnut));
  textured(kit, 'carved', () => {
    kit.box(x, 3.4, z, 2.8, 0.4, 2.8, W.oak);
    kit.box(x + 1.3, 3.8, z, 0.2, 0.85, 2.8, W.oak);
    for (const side of [-1, 1]) kit.box(x, 3.8, z + side * 1.3, 2.8, 0.85, 0.2, W.oak);
  });
  kit.decor(x + 1.3, 4.65, z, 0.4, 0.1, 3, W.gold);
  textured(kit, 'planks', () => {
    kit.box(x, 7.4, z, 3.4, 0.35, 3.4, W.walnut);
    kit.box(x, 7.75, z, 2, 0.6, 2, W.walnut);
  });
  kit.decor(x, 8.35, z, 0.3, 0.9, 0.3, W.gold);
  kit.candle(x + 1.3, 4.75, z - 1, 0.35, 1);
  kit.candle(x + 1.3, 4.75, z + 1, 0.35, 1);
}

// Penkit ovat neljän metrin välein. Keskellä on leveämpi poikkikäytävä.
function pews(kit) {
  for (const z of [-17, -13, -9, -5, 9, 13, 17, 21, 25]) {
    for (const side of [-1, 1]) {
      const isUnderPulpit = side < 0 && (z === -9 || z === -5);
      const width = isUnderPulpit ? 5 : 7;
      const x = side * (3.2 + width / 2);
      pew(kit, x, z, width);
      if (z % 8 === 1 || z % 8 === -7) candleStand(kit, side * 2.4, 0, z, 1.3);
    }
  }
}

function organLoft(kit) {
  const { y, front } = LOFT;
  const depth = HALF_LENGTH - front;
  textured(kit, 'planks', () => {
    kit.box(0, y - 0.7, front + depth / 2, NAVE * 2 - 2.4, 0.7, depth, W.oak);
    kit.box(0, y, front, NAVE * 2 - 2.4, 0.8, 0.3, W.honey);
    kit.box(0, y + 0.8, front, NAVE * 2 - 2.4, 0.15, 0.5, W.dark);
  });
  textured(kit, 'log', () => {
    for (const x of [-9.5, -4.4, 4.4, 9.5]) kit.box(x, 0, front + 0.6, 0.9, y - 0.7, 0.9, W.walnut);
  });
  // Urut
  textured(kit, 'carved', () => {
    kit.box(0, y, 44.4, 17, 2.4, 2.6, W.walnut);
    kit.box(0, y, 42.7, 3.4, 1.1, 0.9, W.oak);
  });
  kit.decor(0, y + 1.1, 42.6, 3, 0.1, 0.6, W.cream);
  kit.decor(0, y + 2.4, 44.4, 17.4, 0.3, 2.9, W.gold);
  for (let i = -11; i <= 11; i++) {
    const wave = Math.abs(Math.cos((i / 11) * Math.PI * 1.5));
    const height = 4.2 + wave * 5.2;
    const color = i % 2 ? 0xc9ced9 : W.gold;
    kit.decor(i * 0.72, y + 2.7, 44.2, 0.56, height, 0.56, color);
    kit.decor(i * 0.72, y + 3.3, 43.94, 0.3, 0.35, 0.1, W.dark);
  }
  kit.solid(0, y + 2.4, 44.4, 17, 6, 2);
  textured(kit, 'carved', () => {
    for (const x of [-8.7, 8.7]) kit.box(x, y + 2.4, 44.4, 0.9, 10, 2, W.walnut);
  });
  for (const x of [-7, 7]) candelabra(kit, x, y, front + 1.6, 2);
}

function entrance(kit) {
  const z = HALF_LENGTH - 0.2;
  textured(kit, 'stone', () => {
    for (const side of [-1, 1]) kit.decor(side * 3.1, 0, z, 1, 6.6, 0.8, W.stone);
    kit.decor(0, 6.2, z, 7.4, 1, 0.8, W.stone);
  });
  textured(kit, 'planks', () => {
    for (const side of [-1, 1]) kit.decor(side * 1.3, 0, z, 2.5, 6.2, 0.4, W.walnut);
  });
  for (const side of [-1, 1]) {
    for (const y of [1.2, 3, 4.8]) kit.decor(side * 1.3, y, z - 0.12, 2.5, 0.22, 0.4, W.iron);
    kit.decor(side * 0.35, 2.4, z - 0.3, 0.16, 0.7, 0.16, W.gold);
    candelabra(kit, side * 5.6, 0, 43.5, 3);
  }
  kit.light(0, 6, 40, 0xffc48a, 140, 26);
}

// Suojia, kynttiläpöytiä ja rojua sivulaivoissa
function sideAisles(kit) {
  for (const side of [-1, 1]) {
    candleTable(kit, side * 20, -20);
    candleTable(kit, side * 20, 26);
    candleTable(kit, side * 31, 4);
    candleTable(kit, side * 21, -42, true);
    crate(kit, side * 22, 0, 6, 1.6);
    crate(kit, side * 23.7, 0, 6.4, 1.1);
    crate(kit, side * 22.1, 1.6, 6, 1);
    crate(kit, side * 30, 0, -16, 1.7);
    crate(kit, side * 18.5, 0, -30, 1.5);
    textured(kit, 'planks', () => {
      kit.box(side * 21, 0, 12, 5, 1.2, 0.5, W.oak);
      kit.box(side * 21, 0, -12, 5, 1.2, 0.5, W.oak);
      bookcase(kit, side * 32.8, -32);
      bookcase(kit, side * 32.8, -40);
    });
    candleStand(kit, side * 17, 0, -26, 1.6);
    candleStand(kit, side * 17, 0, 36, 1.6);
    candleStand(kit, side * 24, 0, 40, 1.6);
  }
}

function bookcase(kit, x, z) {
  kit.box(x, 0, z, 1.4, 5, 5, W.dark);
  const colors = [W.red, 0x2f5a8c, 0x3d7a4e, W.gold, 0x6d4a8a, W.cream];
  const front = x - Math.sign(x) * 0.72;
  for (let shelf = 0; shelf < 4; shelf++) {
    for (let i = 0; i < 9; i++) {
      const height = 0.6 + ((i * 7 + shelf * 3) % 4) * 0.1;
      const color = colors[(i * 5 + shelf * 2) % colors.length];
      kit.decor(front, 0.35 + shelf * 1.15, z - 2 + i * 0.5, 0.12, height, 0.36, color);
    }
  }
}
