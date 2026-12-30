// Jäätyneen kryptan rakennuspalikat: jääpuikot, murtuneet pylväät, sarkofagit, häkit ja soihdut.
import { textured } from './church-pieces.js';
import { steadyRandom } from './pieces.js';

export const ICE = {
  pale: 0xcdeeff,
  blue: 0x6fb2dc,
  deep: 0x2f5f8c,
  dark: 0x16293f,
  glow: 0x6fe8ff,
};
export const CRYPT = {
  stone: 0x66728a,
  darkStone: 0x3d4658,
  black: 0x1b2130,
  bone: 0xd6cfba,
  iron: 0x353b4a,
  flesh: 0x7f9a94,
  cloth: 0x3a2b4c,
  violet: 0x9b6cff,
};
const C = CRYPT;

// Porrastettu jääpuikko, joka kapenee alaspäin. top on tyven korkeus.
export function icicle(kit, x, top, z, length, width, isSolid) {
  const parts = Math.max(3, Math.round(length / 1.3));
  textured(kit, 'ice', () => {
    for (let i = 0; i < parts; i++) {
      const share = i / parts;
      const w = Math.max(0.12, width * 2 * (1 - share) ** 1.25);
      const height = length / parts;
      const y = top - (i + 1) * height;
      const shift = (steadyRandom(x + i, z, length) - 0.5) * w * 0.25;
      const color = i % 2 ? ICE.pale : ICE.blue;
      if (isSolid && w > 0.7) kit.box(x + shift, y, z - shift, w, height, w, color);
      else kit.decor(x + shift, y, z - shift, w, height, w, color);
    }
  });
}

// Maasta kasvava jääpiikki. lean kallistaa sitä sivulle.
export function iceSpike(kit, x, y, z, height, width, leanX = 0, leanZ = 0) {
  const parts = Math.max(3, Math.round(height / 0.9));
  textured(kit, 'ice', () => {
    for (let i = 0; i < parts; i++) {
      const share = i / parts;
      const w = Math.max(0.14, width * (1 - share));
      const px = x + leanX * share;
      const pz = z + leanZ * share;
      const layer = height / parts;
      const color = i % 2 ? ICE.pale : ICE.blue;
      if (i < parts / 2) kit.box(px, y + i * layer, pz, w, layer, w, color);
      else kit.decor(px, y + i * layer, pz, w, layer, w, color);
    }
  });
}

// Pylväs, joka on katkennut ja jäätynyt. Tasaisella huipulla voi seistä.
export function brokenPillar(kit, x, z, height) {
  textured(kit, 'stone', () => {
    kit.box(x, 0, z, 3.6, 0.7, 3.6, C.darkStone);
    kit.box(x, 0.7, z, 2.6, height - 1.1, 2.6, C.stone);
    kit.box(x, height - 0.4, z, 3.4, 0.4, 3.4, C.darkStone);
  });
  textured(kit, 'rubble', () => {
    kit.box(x + 1.2, height, z + 1.1, 0.8, 0.9, 0.9, C.stone);
    kit.decor(x - 1.1, height, z + 1.2, 0.7, 0.4, 0.6, C.stone);
    kit.box(x + 2.5, 0, z - 1.2, 1.3, 0.9, 1.2, C.stone);
  });
  textured(kit, 'ice', () => {
    kit.decor(x, 0.7, z, 2.76, height * 0.3, 2.76, ICE.blue);
    kit.decor(x, height - 0.36, z, 3.5, 0.18, 3.5, ICE.pale);
  });
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1;
    const along = (Math.floor(i / 2) - 1) * 1.1;
    icicle(kit, x + side * 1.6, height - 0.3, z + along, 0.7 + (i % 3) * 0.4, 0.12, false);
  }
}

// Holvin kantava pylväs, jossa on kylmä soihtu ja kaiverrettuja riimuja
export function vaultPillar(kit, x, z, height) {
  textured(kit, 'stone', () => {
    kit.box(x, 0, z, 4.2, 1.2, 4.2, C.darkStone);
    kit.box(x, 1.2, z, 3, height - 1.2, 3, C.stone);
  });
  textured(kit, 'rubble', () => {
    kit.decor(x, 8.4, z, 3.5, 0.7, 3.5, C.darkStone);
    kit.decor(x, height - 2, z, 4.4, 2, 4.4, C.darkStone);
  });
  const inwardX = -Math.sign(x);
  const inwardZ = -Math.sign(z);
  for (let i = 0; i < 4; i++) {
    const y = 2.4 + i * 1.3;
    const width = 0.24 + (i % 2) * 0.3;
    kit.lamp(x + inwardX * 1.52, y, z + ((i % 3) - 1) * 0.4, 0.06, 0.7, width, C.violet);
    kit.lamp(x + ((i % 3) - 1) * 0.4, y, z + inwardZ * 1.52, width, 0.7, 0.06, C.violet);
  }
  // Holvikaari keskustaa kohti
  textured(kit, 'stone', () => {
    for (let i = 0; i < 6; i++) {
      const reach = 1.4 + i * 1.9;
      const y = height - 1.6 + i * 1.15;
      kit.decor(
        x + inwardX * reach * 0.8,
        y,
        z + inwardZ * reach * 0.8,
        2.6,
        1.9,
        2.6,
        C.darkStone,
      );
    }
  });
}

// Seinäsoihtu tai jalusta, jossa palaa kylmä sininen liekki
export function coldBrazier(kit, x, y, z, size = 1) {
  kit.decor(x, y, z, 0.5 * size, 0.12, 0.5 * size, C.iron);
  kit.decor(x, y, z, 0.16 * size, 1.1 * size, 0.16 * size, C.iron);
  kit.decor(x, y + 1.1 * size, z, 0.9 * size, 0.3 * size, 0.9 * size, C.iron);
  for (const [dx, dz, scale] of [
    [0, 0, 3.6],
    [0.2, 0.12, 2.4],
    [-0.18, -0.14, 2.6],
  ]) {
    const top = y + 1.32 * size;
    kit.candle(x + dx * size, top, z + dz * size, 0.05, scale * size, 0x3fc8ff);
  }
}

// Pystyssä oleva sarkofagi, jossa on jään sisällä nukkuva zombi
export function sarcophagus(kit, x, z, facing) {
  const isAlongX = facing === 'n' || facing === 's';
  const outward = facing === 's' || facing === 'e' ? 1 : -1;
  const size = (along, out) => (isAlongX ? [along, out] : [out, along]);
  const at = (along, out) =>
    isAlongX ? [x + along, z + outward * out] : [x + outward * out, z + along];
  const put = (kind, along, y, out, w, h, d, color) => {
    const [px, pz] = at(along, out);
    const [sx, sz] = size(w, d);
    kit[kind](px, y, pz, sx, h, sz, color);
  };
  textured(kit, 'stone', () => {
    put('box', 0, 0, 0, 3, 0.4, 2, C.darkStone);
    put('box', 0, 0.4, -0.5, 2.6, 4.4, 0.5, C.black);
    for (const side of [-1, 1]) put('box', side * 1.25, 0.4, 0.05, 0.35, 4.4, 1.4, C.stone);
    put('box', 0, 4.8, 0, 3.1, 0.6, 1.7, C.darkStone);
  });
  textured(kit, 'carved', () => put('decor', 0, 5.4, 0, 2, 0.5, 1.3, C.stone));
  // Nukkuja: jalat, vartalo, ristissä olevat kädet ja pää
  put('decor', -0.28, 0.4, 0, 0.36, 1.2, 0.4, C.cloth);
  put('decor', 0.28, 0.4, 0, 0.36, 1.2, 0.4, C.cloth);
  put('decor', 0, 1.6, 0, 1.1, 1.3, 0.55, C.flesh);
  put('decor', 0, 2, 0.32, 1, 0.28, 0.24, C.bone);
  put('decor', 0, 3, 0, 0.8, 0.8, 0.7, C.flesh);
  for (const side of [-1, 1]) put('lamp', side * 0.18, 3.4, 0.37, 0.14, 0.12, 0.05, ICE.glow);
  put('decor', 0, 3.12, 0.36, 0.4, 0.1, 0.06, C.black);
  textured(kit, 'ice', () => {
    put('decor', 0, 0.4, 0.5, 2.1, 0.9, 0.3, ICE.blue);
    put('decor', -0.75, 1.3, 0.5, 0.6, 1.8, 0.26, ICE.pale);
    put('decor', 0.85, 3.4, 0.5, 0.4, 1.4, 0.26, ICE.pale);
  });
}

export function skullPile(kit, x, z, count = 7) {
  for (let i = 0; i < count; i++) {
    const layer = i < count * 0.6 ? 0 : 1;
    const angle = i * 2.4;
    const distance = layer ? 0.25 : 0.4 + (i % 3) * 0.28;
    const px = x + Math.cos(angle) * distance;
    const pz = z + Math.sin(angle) * distance;
    const y = layer * 0.42;
    kit.decor(px, y + 0.1, pz, 0.46, 0.38, 0.46, C.bone);
    kit.decor(px, y, pz, 0.32, 0.12, 0.34, 0xb8b09a);
    for (const [dx, dz] of [
      [0.12, 0.22],
      [-0.12, 0.22],
      [0.12, -0.22],
      [-0.12, -0.22],
    ]) {
      kit.decor(px + dx, y + 0.2, pz + dz, 0.12, 0.12, 0.06, C.black);
    }
  }
}

// Katosta roikkuva häkki. Sen katolla voi seistä.
export function hangingCage(kit, x, y, z, ceiling) {
  kit.decor(x, y + 3, z, 0.16, ceiling - y - 3, 0.16, C.iron);
  kit.box(x, y, z, 2.6, 0.25, 2.6, C.iron);
  kit.box(x, y + 2.8, z, 2.8, 0.3, 2.8, C.iron);
  for (const offset of [-1.2, -0.4, 0.4, 1.2]) {
    for (const side of [-1.2, 1.2]) {
      kit.decor(x + offset, y, z + side, 0.12, 2.9, 0.12, C.iron);
      kit.decor(x + side, y, z + offset, 0.12, 2.9, 0.12, C.iron);
    }
  }
  kit.solid(x, y + 0.25, z, 2.6, 2.6, 2.6);
  kit.decor(x + 0.3, y + 0.25, z, 0.9, 0.4, 0.5, C.bone);
  kit.decor(x - 0.5, y + 0.25, z + 0.3, 0.42, 0.42, 0.42, C.bone);
  for (const side of [-1, 1]) icicle(kit, x + side, y, z + side * 0.6, 1.1, 0.14, false);
}

// Ketju, joka roikkuu holvista
export function chain(kit, x, top, z, length) {
  for (let i = 0; i < length / 0.5; i++) {
    const [w, d] = i % 2 ? [0.3, 0.12] : [0.12, 0.3];
    kit.decor(x, top - (i + 1) * 0.5, z, w, 0.44, d, C.iron);
  }
}
