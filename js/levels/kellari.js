// Kenttä: jäätynyt krypta kirkon alla. Tämä on pomon näyttämö.
// Pelaaja tulee etelästä, ja Kalman valtaistuin on pohjoisessa.
import { textured } from './church-pieces.js';
import {
  brokenPillar,
  chain,
  coldBrazier,
  CRYPT as C,
  hangingCage,
  ICE,
  iceSpike,
  icicle,
  sarcophagus,
  skullPile,
  vaultPillar,
} from './crypt-pieces.js';
import { steadyRandom } from './pieces.js';
import { frozenCrypt } from './themes.js';

const HALF = 32;
const POOL = 12.5; // jäätyneen altaan säde keskellä
const VAULT_BASE = 20;
const VAULT_TOP = 32;
const THRONE_Z = -23;

const PILLARS = [
  { x: -16, z: -9, height: 4 },
  { x: 16, z: -9, height: 6 },
  { x: -18, z: 6, height: 7 },
  { x: 18, z: 6, height: 3.4 },
  { x: -10, z: 19, height: 3.4 },
  { x: 10, z: 19, height: 5 },
];

export const kellari = {
  id: 'kellari',
  name: 'Jäätynyt krypta',
  intro:
    'Kirkon alla nukkuu Kalma, kellarin routakuningas. Lyö, kun sydän paljastuu, ' +
    'ja pudota katosta jääpuikot sen niskaan.',
  bestScoreKey: 'lumisota-ennatys-kellari',
  theme: frozenCrypt,
  enemyStyle: 'frost',
  echo: 0.8,
  halfSize: 33,
  edge: 33,
  playerStart: { x: 0, y: 0, z: 25 },
  boss: {
    throne: { x: 0, y: 1.6, z: THRONE_Z },
    arena: 8.5, // näin kauas keskustasta pomo kävelee
    chest: { x: 0, z: 0 },
  },
  spawns: [
    { x: -24, z: -4 },
    { x: 24, z: -4 },
    { x: -24, z: 12 },
    { x: 24, z: 12 },
    { x: -13, z: -20 },
    { x: 13, z: -20 },
  ],
  pickups: [
    ...PILLARS.map(({ x, z, height }) => ({ x: x - 0.4, z: z - 0.4, from: height + 3 })),
    { x: -13, z: -2, from: 14 }, // häkkien katot
    { x: 13, z: -2, from: 14 },
  ],
  hanging: [
    { kind: 'icicle', x: -6.5, y: 12.5, z: -4, radius: 1.9, ceiling: 28 },
    { kind: 'icicle', x: 6.5, y: 12.5, z: -4, radius: 1.9, ceiling: 28 },
    { kind: 'icicle', x: -6, y: 11.5, z: 6, radius: 1.9, ceiling: 28 },
    { kind: 'icicle', x: 6, y: 11.5, z: 6, radius: 1.9, ceiling: 28 },
  ],
  // Ovi ulos aukeaa, kun pomo on voitettu ja arkku tyhjä. Siitä peli päättyy voittoon.
  exit: {
    to: 'senaatintori',
    isEnding: true,
    goal: 'Poistu kellarista',
    x: 0,
    y: 0,
    z: 28.2,
    width: 3.2,
    height: 4.6,
    yaw: Math.PI,
  },
  menuCamera: {
    position: { x: 3, y: 4, z: 21, sway: 3 },
    target: { x: -3, y: 6.5, z: -20, sway: 1 },
  },
  menuCast: [],

  build(kit) {
    floor(kit);
    walls(kit);
    vault(kit);
    for (const x of [-22, 22]) for (const z of [-17, 17]) vaultPillar(kit, x, z, VAULT_BASE);
    for (const { x, z, height } of PILLARS) brokenPillar(kit, x, z, height);
    throne(kit);
    tombs(kit);
    ceilingIce(kit);
    details(kit);
    coldLight(kit);
    gate(kit);
  },
};

function floor(kit) {
  textured(kit, 'rubble', () => kit.decor(0, -0.1, 0, 68, 0.12, 68, C.darkStone));
  textured(kit, 'tiles', () => kit.decor(0, -0.08, 21, 7, 0.12, 18, C.stone));
  // Pyöreä allas metrin kaistaleina: tumma reuna ja sen sisällä jää
  for (let z = -POOL; z <= POOL; z += 1) {
    const rim = Math.sqrt(Math.max(0, (POOL + 1.4) ** 2 - z * z));
    const ice = Math.sqrt(Math.max(0, POOL * POOL - z * z));
    textured(kit, 'stone', () => kit.decor(0, 0, z, rim * 2, 0.05, 1, C.stone));
    if (ice > 0.5) textured(kit, 'ice', () => kit.decor(0, 0.02, z, ice * 2, 0.06, 1, ICE.blue));
  }
  // Riimukehä ja hohtavat halkeamat
  for (let i = 0; i < 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    const r = POOL + 0.7;
    const long = i % 4 === 0;
    const size = long ? 0.62 : 0.3;
    const color = long ? C.violet : ICE.glow;
    kit.lamp(Math.cos(angle) * r, 0.03, Math.sin(angle) * r, size, 0.05, size, color);
  }
  for (let arm = 0; arm < 7; arm++) {
    let angle = arm * 0.9 + 0.3;
    let x = 0;
    let z = 0;
    for (let i = 0; i < 15; i++) {
      angle += (steadyRandom(arm, i, 3) - 0.5) * 0.9;
      x += Math.cos(angle) * 0.7;
      z += Math.sin(angle) * 0.7;
      if (Math.hypot(x, z) > POOL - 0.5) break;
      kit.lamp(x, 0.06, z, 0.4, 0.04, 0.4, i % 3 ? 0x3f9fd0 : ICE.glow);
    }
  }
}

function walls(kit) {
  textured(kit, 'stone', () => {
    for (const side of [-1, 1]) {
      kit.wall(side * (HALF + 3), 0, 0, 6, 42, 76, C.stone);
      kit.wall(0, 0, side * (HALF + 3), 76, 42, 6, C.stone);
    }
    // Viistot kulmat portaittain, joten sali on kahdeksankulmainen
    for (const sideX of [-1, 1]) {
      for (const sideZ of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
          const depth = 12 - i * 2;
          const x = sideX * (HALF - 1 - i * 2);
          kit.wall(x, 0, sideZ * (HALF - depth / 2), 2, 42, depth, i % 2 ? C.stone : C.darkStone);
        }
      }
    }
  });
  textured(kit, 'rubble', () => {
    for (const side of [-1, 1]) {
      kit.decor(side * (HALF - 0.2), 0, 0, 0.5, 1.4, 40, C.darkStone);
      kit.decor(side * (HALF - 0.2), 11, 0, 0.6, 1, 40, C.darkStone);
      kit.decor(0, 11, side * (HALF - 0.2), 40, 1, 0.6, C.darkStone);
    }
  });
}

// Holvi nousee neliökehinä. Keskellä on aukko, josta kuunvalo ja lumi tulevat sisään.
function vault(kit) {
  const rings = 6;
  textured(kit, 'stone', () => {
    for (let i = 0; i < rings; i++) {
      const outer = HALF - i * 4;
      const y = VAULT_BASE + (i * (VAULT_TOP - VAULT_BASE)) / rings;
      const color = i % 2 ? C.darkStone : C.black;
      for (const side of [-1, 1]) {
        kit.wall(side * (outer - 2), y, 0, 4, 46 - y, outer * 2, color);
        kit.wall(0, y, side * (outer - 2), outer * 2 - 8, 46 - y, 4, color);
      }
    }
  });
  kit.lamp(0, 45, 0, 16, 0.4, 16, 0x9cc8ff);
  kit.solid(0, 45, 0, 16, 4, 16);
  for (const isAlongX of [false, true]) {
    for (const offset of [-4, 0, 4]) {
      const [dx, dz] = isAlongX ? [0, offset] : [offset, 0];
      const from = { x: dx, y: 40, z: dz };
      const to = { x: dx * 1.3, y: 0.1, z: dz * 1.3 };
      kit.shaft(from, to, 13, 0x8fd0ff, 0.075, isAlongX);
    }
  }
}

function throne(kit) {
  const z = THRONE_Z;
  textured(kit, 'stone', () => {
    for (let i = 0; i < 4; i++) {
      kit.box(0, 0, z - 1.5 + i * 0.1, 17 - i * 2, 0.4 * (i + 1), 12 - i * 2, C.stone);
    }
  });
  // Istuin ja selkänoja
  textured(kit, 'ice', () => {
    kit.box(0, 1.6, z - 2, 4.6, 1.5, 3, ICE.deep);
    kit.box(0, 1.6, z - 3.8, 6, 8.5, 1, ICE.deep);
    for (const side of [-1, 1]) {
      kit.box(side * 2.9, 1.6, z - 1.8, 1.1, 2.7, 3.4, ICE.blue);
      kit.decor(side * 2.9, 4.3, z - 0.4, 1.3, 0.5, 1, ICE.pale);
    }
  });
  // Piikkikruunu selkänojan päällä
  const spikes = [
    [0, 8, 1.8, 0],
    [-1.7, 6, 1.5, -1],
    [1.7, 6, 1.5, 1],
    [-3.2, 7.4, 1.6, -3],
    [3.2, 7.4, 1.6, 3],
    [-4.6, 5, 1.4, -4],
    [4.6, 5, 1.4, 4],
  ];
  for (const [x, height, width, lean] of spikes) {
    iceSpike(kit, x, Math.abs(x) > 3 ? 1.2 : 9.6, z - 4.2, height, width, lean, -0.6);
  }
  for (const side of [-1, 1]) {
    guardian(kit, side * 9.5, z - 3);
    coldBrazier(kit, side * 5.6, 1.6, z + 1.6, 1.5);
    skullPile(kit, side * 7.4, z + 5, 9);
  }
  kit.lamp(0, 7.4, z - 3.2, 1.5, 1.5, 0.1, C.violet);
  kit.lamp(0, 6.6, z - 3.2, 0.4, 3.1, 0.1, ICE.glow);
}

// Hupullinen kivivartija, joka nojaa miekkaan
function guardian(kit, x, z) {
  textured(kit, 'rubble', () => {
    kit.box(x, 0, z, 4, 1.2, 4, C.darkStone);
    kit.box(x, 1.2, z, 2.8, 4.4, 2.2, C.stone);
    kit.box(x, 5.6, z, 3.4, 2, 2.4, C.stone);
    kit.box(x, 7.6, z - 0.2, 1.9, 2.1, 2, C.darkStone);
    for (const side of [-1, 1]) kit.decor(x + side * 1.5, 4, z + 0.8, 0.8, 2.6, 1.4, C.stone);
  });
  kit.decor(x, 7.8, z + 0.75, 1.2, 1.4, 0.2, C.black);
  for (const side of [-1, 1]) kit.lamp(x + side * 0.28, 8.5, z + 0.88, 0.22, 0.14, 0.06, ICE.glow);
  kit.decor(x, 1.2, z + 1.7, 0.5, 4, 0.16, ICE.pale);
  kit.decor(x, 5.2, z + 1.7, 1.8, 0.3, 0.3, C.iron);
  kit.decor(x, 5.5, z + 1.7, 0.24, 1, 0.24, C.iron);
}

function tombs(kit) {
  for (const side of [-1, 1]) {
    const facing = side < 0 ? 'e' : 'w';
    for (const z of [-11, -5.5, 5.5, 11]) sarcophagus(kit, side * 30.4, z, facing);
    skullPile(kit, side * 27, 0, 10);
    skullPile(kit, side * 21, 24, 6);
    // Makaavat arkut antavat suojaa
    textured(kit, 'stone', () => {
      kit.box(side * 14.5, 0, 12, 2, 1.1, 4.4, C.darkStone);
      kit.box(side * 14.5, 1.1, 12.3, 2.3, 0.3, 4.4, C.stone);
      kit.box(side * 24, 0, 3, 4.4, 1.1, 2, C.darkStone);
      kit.box(side * 23.6, 1.1, 3, 4.4, 0.3, 2.3, C.stone);
    });
  }
  for (const [x, z, height] of [
    [-20.5, -5, 2.6],
    [21, -4, 3.2],
    [-5.5, 17, 2],
    [5, 16.4, 1.7],
    [-24, 9, 2.4],
    [24.5, 10, 2],
  ]) {
    iceSpike(kit, x, 0, z, height, 1.6, 0.4, 0.2);
    iceSpike(kit, x + 1.1, 0, z + 0.7, height * 0.6, 1, 0.5, 0.2);
  }
}

// Paljon pieniä jääpuikkoja holvin reunoissa
function ceilingIce(kit) {
  for (let i = 0; i < 90; i++) {
    const angle = i * 2.399;
    const r = 11 + steadyRandom(i, 1, 1) * 18;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const ring = Math.min(5, Math.floor((HALF - Math.max(Math.abs(x), Math.abs(z))) / 4));
    const top = VAULT_BASE + (ring * (VAULT_TOP - VAULT_BASE)) / 6;
    icicle(
      kit,
      x,
      top,
      z,
      1.4 + steadyRandom(i, 2, 5) * 4,
      0.2 + steadyRandom(i, 7, 3) * 0.4,
      false,
    );
  }
}

function details(kit) {
  for (const side of [-1, 1]) {
    hangingCage(kit, side * 13, 8, -2, 26);
    for (const z of [-14, 2, 14]) chain(kit, side * 25.5, 20, z, 7 + (z % 5));
    for (const z of [-8, 0, 8]) coldBrazier(kit, side * 28.6, 0, z + 0.2, 1.1);
    coldBrazier(kit, side * 4.6, 0, 22, 1.2);
    coldBrazier(kit, side * 14.5, 0, -14.5, 1.2);
    banner(kit, side * 13, -31.5);
  }
}

// Repaleinen viiri seinällä
function banner(kit, x, z) {
  textured(kit, 'cloth', () => {
    kit.decor(x, 6, z, 3, 8, 0.12, C.cloth);
    for (let i = 0; i < 5; i++) {
      kit.decor(x - 1.2 + i * 0.6, 6 - (0.5 + ((i * 7) % 4) * 0.5), z, 0.5, 2, 0.12, C.cloth);
    }
  });
  kit.decor(x, 14, z, 3.6, 0.2, 0.3, C.iron);
  kit.lamp(x, 9.4, z + 0.1, 1.2, 1.2, 0.05, C.violet);
  kit.decor(x, 9.8, z + 0.14, 0.5, 0.5, 0.06, C.black);
}

function coldLight(kit) {
  kit.light(0, 8, THRONE_Z + 5, 0x5fc8ff, 420, 40);
  kit.light(-20, 6, 2, 0x8a6cff, 260, 30);
  kit.light(20, 6, 2, 0x8a6cff, 260, 30);
  kit.light(0, 7, 14, 0x7fd0ff, 200, 34);
  kit.glow(0, 0.1, 0, 30, 0x4fa8e0);
  kit.glow(0, 1.7, THRONE_Z + 2, 14, 0x4f8fff);
}

// Eteläinen portti, josta pääsee ulos taistelun jälkeen
function gate(kit) {
  textured(kit, 'stone', () => {
    for (const side of [-1, 1]) kit.box(side * 2.6, 0, 28.8, 1.6, 6, 2, C.stone);
    kit.box(0, 5.2, 28.8, 6.8, 1.4, 2.2, C.darkStone);
    kit.box(0, 0, 30.6, 8, 8, 2.8, C.black);
  });
  kit.lamp(0, 0.2, 29.1, 3.4, 4.8, 0.1, 0xffd58a);
}
