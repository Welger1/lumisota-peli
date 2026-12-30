// Kirkon rakennuspalikat: pylväät, penkit, kattokruunut, ikkunat ja kynttilänjalat.
import { steadyRandom } from './pieces.js';

export const WOOD = {
  oak: 0xb98a55,
  honey: 0xd0a066,
  walnut: 0x7d5534,
  dark: 0x54382a,
  stone: 0xa39c98,
  darkStone: 0x6f6a70,
  iron: 0x3b3d49,
  gold: 0xe8b64c,
  red: 0xa83232,
  cream: 0xf0e4c8,
};
const W = WOOD;

// Suorittaa rakennusfunktion niin, että kaikki sen laatikot saavat saman pinnan
export function textured(kit, texture, build) {
  const before = kit.texture;
  kit.texture = texture;
  build();
  kit.texture = before;
}

// Pylväs, jossa on kivijalka, hirsivarsi ja kaiverrettu yläosa
export function pillar(kit, x, z, height) {
  textured(kit, 'stone', () => {
    kit.box(x, 0, z, 3.2, 0.9, 3.2, W.stone);
    kit.box(x, 0.9, z, 2.7, 0.4, 2.7, W.darkStone);
  });
  textured(kit, 'log', () => {
    kit.box(x, 1.3, z, 2, height - 2.5, 2, W.oak);
    for (const [dx, dz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      kit.decor(x + dx * 0.95, 1.3, z + dz * 0.95, 0.42, height - 2.5, 0.42, W.walnut);
    }
  });
  textured(kit, 'carved', () => {
    kit.box(x, height - 1.2, z, 2.7, 0.5, 2.7, W.gold);
    kit.box(x, height - 0.7, z, 3.3, 0.7, 3.3, W.walnut);
  });
  for (const y of [3.4, 7.2]) kit.decor(x, y, z, 2.3, 0.18, 2.3, W.iron);
}

// Porrastettu kaari kahden pylvään välissä pitkin z-akselia
export function arch(kit, x, z, span, y) {
  textured(kit, 'planks', () => {
    const steps = [
      { reach: 0.9, height: 1 },
      { reach: 2, height: 0.9 },
      { reach: 3.4, height: 0.8 },
    ];
    let level = y;
    for (const { reach, height } of steps) {
      for (const side of [-1, 1]) {
        kit.box(x, level, z + side * (span / 2 - reach / 2), 1.5, height, reach, W.walnut);
      }
      level += height;
    }
    kit.box(x, level, z, 1.7, 1.1, span, W.dark);
  });
}

// Kirkonpenkki. Istuma katsoo pohjoiseen alttarille.
export function pew(kit, x, z, width) {
  textured(kit, 'planks', () => {
    kit.box(x, 0, z, width, 0.48, 0.9, W.oak);
    kit.box(x, 0.48, z + 0.42, width, 0.75, 0.16, W.honey);
    kit.decor(x, 1.23, z + 0.42, width + 0.1, 0.1, 0.26, W.walnut);
    for (const side of [-1, 1]) {
      kit.box(x + side * (width / 2 + 0.08), 0, z + 0.05, 0.18, 1.35, 1.1, W.walnut);
    }
  });
}

// Lattialla seisova kynttilänjalka
export function candleStand(kit, x, y, z, height = 1.5) {
  kit.decor(x, y, z, 0.6, 0.1, 0.6, W.iron);
  kit.decor(x, y, z, 0.1, height, 0.1, W.iron);
  kit.decor(x, y + height, z, 0.4, 0.08, 0.4, W.gold);
  kit.candle(x, y + height + 0.08, z, 0.45, 1.2);
}

// Monihaarainen kynttelikkö: keskimmäinen kynttilä on korkein
export function candelabra(kit, x, y, z, arms = 3) {
  kit.decor(x, y, z, 0.7, 0.15, 0.7, W.gold);
  kit.decor(x, y, z, 0.14, 1.8, 0.14, W.gold);
  kit.candle(x, y + 1.8, z, 0.5, 1.2);
  for (let i = 1; i <= arms; i++) {
    const height = 1.5 - i * 0.22;
    kit.decor(x, y + height, z, i * 0.76, 0.1, 0.1, W.gold);
    for (const side of [-1, 1]) {
      kit.decor(x + side * i * 0.38, y + height, z, 0.1, 0.3, 0.1, W.gold);
      kit.candle(x + side * i * 0.38, y + height + 0.3, z, 0.4, 1);
    }
  }
}

// Kattokruunu: puinen pyörä, jonka päällä voi seistä. ceiling on katon korkeus.
export function chandelier(kit, x, y, z, radius, ceiling) {
  kit.decor(x, y, z, 0.14, ceiling - y, 0.14, W.iron);
  textured(kit, 'planks', () => {
    kit.box(x, y, z, radius * 2, 0.3, 0.7, W.walnut);
    kit.box(x, y, z, 0.7, 0.3, radius * 2, W.walnut);
    kit.box(x, y - 0.15, z, 1.5, 0.6, 1.5, W.dark);
  });
  ring(kit, x, y, z, radius, Math.round(radius * 4.6), 0.9);
  ring(kit, x, y + 2, z, radius * 0.5, Math.round(radius * 2.4), 0.7);
  // Ketjut ylemmästä renkaasta alempaan
  for (const [dx, dz] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    kit.decor(x + dx * radius * 0.5, y + 0.3, z + dz * radius * 0.5, 0.08, 1.8, 0.08, W.iron);
  }
}

function ring(kit, x, y, z, radius, count, size) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const px = x + Math.cos(angle) * radius;
    const pz = z + Math.sin(angle) * radius;
    textured(kit, 'planks', () => kit.box(px, y, pz, size, 0.32, size, W.walnut));
    kit.decor(px, y + 0.06, pz, size + 0.06, 0.12, size + 0.06, W.gold);
    kit.candle(px, y + 0.32, pz, 0.45, 1.25);
  }
}

const GLASS = [0x3f6fd0, 0x2f8fb8, 0x7a4fc0, 0xc8404a, 0xe0a23c, 0x3f9c6a];
const GLASS_PALE = 0xffe9b0;

// Lasimaalaus sivuseinällä. side on -1 lännessä ja 1 idässä.
export function stainedWindow(kit, side, wallX, y, z) {
  const pane = 0.5;
  const columns = 7;
  const rows = 17;
  const face = wallX - side * 0.06;
  textured(kit, 'stone', () => {
    kit.decor(face, y - 0.4, z, 0.5, 0.4, columns * pane + 1, W.stone);
    for (const edge of [-1, 1]) {
      const frameZ = z + edge * (columns * pane * 0.5 + 0.2);
      kit.decor(face, y, frameZ, 0.4, rows * pane - 0.9, 0.4, W.stone);
    }
  });
  kit.decor(face, y, z, 0.1, rows * pane - 0.5, columns * pane, W.iron);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const fromMiddle = Math.abs(column - 3);
      const isAboveArch = row + fromMiddle * 1.2 > rows - 1.5;
      if (isAboveArch) continue;
      const paneZ = z + (column - 3) * pane;
      const color = glassColor(row, fromMiddle, z);
      kit.lamp(face - side * 0.06, y + row * pane + 0.03, paneZ, 0.06, 0.44, 0.44, color);
    }
  }
}

// Symmetrinen kuvio: vaalea risti ja sen ympärillä värillistä lasia
function glassColor(row, fromMiddle, z) {
  const isCross = fromMiddle === 0 || (row >= 9 && row <= 10 && fromMiddle <= 2);
  if (isCross && row > 2 && row < 14) return GLASS_PALE;
  const pick = steadyRandom(row * 1.3, fromMiddle * 5.1, z);
  return GLASS[Math.floor(pick * GLASS.length)];
}

// Pyöreä ruusuikkuna päätyseinällä
export function roseWindow(kit, x, y, z, radius) {
  const pane = 0.62;
  const count = Math.ceil(radius / pane);
  textured(kit, 'stone', () => {
    for (let i = 0; i < 28; i++) {
      const angle = (i / 28) * Math.PI * 2;
      const edgeX = x + Math.cos(angle) * (radius + 0.5);
      const edgeY = y + Math.sin(angle) * (radius + 0.5);
      kit.decor(edgeX, edgeY - 0.6, z, 1.3, 1.2, 0.7, W.stone);
    }
  });
  for (let row = -count; row <= count; row++) {
    for (let column = -count; column <= count; column++) {
      const distance = Math.hypot(row, column) * pane;
      if (distance > radius) continue;
      const color = roseColor(distance / radius, Math.atan2(row, column));
      const paneX = x + column * pane;
      kit.lamp(paneX, y + row * pane - 0.27, z + 0.1, 0.55, 0.55, 0.1, color);
    }
  }
}

// Kuusisakarainen lumihiutale keskellä ja värirenkaat sen ympärillä
function roseColor(share, angle) {
  const petal = Math.abs(Math.sin(angle * 3));
  if (share < 0.16) return 0xffffff;
  if (share < 0.86 && petal > 0.9) return GLASS_PALE;
  const rings = [0x7a4fc0, 0x3f6fd0, 0xc8404a, 0x2f8fb8, 0xe0a23c];
  return rings[Math.min(rings.length - 1, Math.floor(share * rings.length))];
}

// Kangasviiri, joka roikkuu y-korkeudelta alaspäin
export function banner(kit, x, y, z, height, color, isAlongX) {
  const [w, d] = isAlongX ? [1.8, 0.1] : [0.1, 1.8];
  const [trimW, trimD] = isAlongX ? [1.84, 0.14] : [0.14, 1.84];
  const [markW, markD] = isAlongX ? [0.5, 0.16] : [0.16, 0.5];
  textured(kit, 'cloth', () => kit.decor(x, y - height, z, w, height, d, color));
  kit.decor(x, y - 0.25, z, trimW, 0.25, trimD, W.gold);
  kit.decor(x, y - height, z, trimW, 0.2, trimD, W.gold);
  kit.decor(x, y - height * 0.6, z, markW, height * 0.28, markD, W.gold);
  const [crossW, crossD] = isAlongX ? [1.1, 0.16] : [0.16, 1.1];
  kit.decor(x, y - height * 0.45, z, crossW, 0.35, crossD, W.gold);
}

export function crate(kit, x, y, z, size) {
  textured(kit, 'planks', () => kit.box(x, y, z, size, size, size, W.honey));
  kit.decor(x, y + size * 0.42, z, size + 0.04, size * 0.16, size + 0.04, W.dark);
}

// Pitkä pöytä, jolla palaa kynttilöitä
export function candleTable(kit, x, z, isAlongX = false) {
  const [w, d] = isAlongX ? [4, 1.4] : [1.4, 4];
  textured(kit, 'planks', () => kit.box(x, 0, z, w, 1, d, W.walnut));
  textured(kit, 'cloth', () => kit.decor(x, 1, z, w + 0.1, 0.05, d + 0.1, W.cream));
  for (let i = 0; i < 7; i++) {
    const along = (i - 3) * 0.52;
    const across = (i % 2 ? 1 : -1) * 0.25;
    const [px, pz] = isAlongX ? [x + along, z + across] : [x + across, z + along];
    kit.candle(px, 1.05, pz, 0.25 + ((i * 5) % 4) * 0.12, 1);
  }
}
