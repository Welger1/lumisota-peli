// Valmiita osia, joita voi käyttää missä tahansa kentässä.
import { COLORS as C } from './kit.js';

const WINDOW_GAP = 2.4;
const FLOOR_HEIGHT = 2.7;
const LIT_SHARE = 0.62;

// Näennäisesti satunnainen mutta aina sama luku 0..1, jotta samat ikkunat palavat joka kerta
export const steadyRandom = (a, b, c) =>
  Math.abs(Math.sin(a * 12.9 + b * 78.2 + c * 37.7) * 43758.5) % 1;

// Talo. facing kertoo, mille sivulle ikkunat tulevat: 'n', 's', 'e' tai 'w'.
export function house(kit, x, z, w, d, h, color, facing) {
  kit.box(x, 0, z, w, h, d, color);
  kit.decor(x, 0, z, w + 0.3, 0.9, d + 0.3, C.stone);
  kit.decor(x, h - 0.5, z, w + 0.5, 0.5, d + 0.5, C.white);
  kit.snowTop(x, h + 0.02, z, w + 0.5, d + 0.5, 0.16);

  const isAlongX = facing === 'n' || facing === 's';
  const outward = facing === 'n' || facing === 'w' ? -1 : 1;
  const length = isAlongX ? w : d;
  const count = Math.floor(length / WINDOW_GAP);
  for (let y = 1.7; y + 1.9 < h; y += FLOOR_HEIGHT) {
    for (let i = 0; i < count; i++) {
      const along = -length / 2 + (i + 0.5) * (length / count);
      const windowX = isAlongX ? x + along : x + outward * (w / 2 + 0.03);
      const windowZ = isAlongX ? z + outward * (d / 2 + 0.03) : z + along;
      houseWindow(kit, windowX, y, windowZ, isAlongX);
    }
  }
}

export function houseWindow(kit, x, y, z, isAlongX) {
  const isLit = steadyRandom(x, z, y) < LIT_SHARE;
  const [frameW, frameD] = isAlongX ? [1.45, 0.1] : [0.1, 1.45];
  const [glassW, glassD] = isAlongX ? [1.05, 0.2] : [0.2, 1.05];
  kit.blocks.push({ x, y: y + 0.75, z, w: frameW, h: 1.9, d: frameD, color: C.white });
  const glass = { x, y: y + 0.75, z, w: glassW, h: 1.5, d: glassD };
  if (isLit) kit.lamps.push({ ...glass, color: C.window });
  else kit.blocks.push({ ...glass, color: C.dark });
}

export function streetLamp(kit, x, z, y = 0) {
  kit.box(x, y, z, 0.24, 3.6, 0.24, C.dark);
  kit.lamp(x, y + 3.6, z, 0.55, 0.55, 0.55);
  kit.decor(x, y + 4.15, z, 0.7, 0.14, 0.7, C.snow);
  kit.glow(x, y + 0.04, z, 7);
}

export function marketStall(kit, x, z, color) {
  for (const sideX of [-1.6, 1.6]) {
    for (const sideZ of [-1.3, 1.3]) {
      kit.decor(x + sideX, 0, z + sideZ, 0.14, 2.5, 0.14, C.wood);
    }
  }
  kit.box(x, 0, z + 0.9, 3.2, 1.05, 0.7, C.wood);
  kit.box(x, 2.5, z, 3.9, 0.35, 3.3, color);
  kit.box(x, 2.85, z, 2.6, 0.3, 2, C.snow);
  kit.lamp(x, 2.2, z, 0.35, 0.3, 0.35);
  kit.glow(x, 0.05, z - 1, 5);
}

export function snowWall(kit, x, z, w, d, h = 1.2) {
  kit.box(x, 0, z, w, h, d, C.snow);
  kit.decor(x, 0, z, w + 0.5, 0.35, d + 0.5, C.snow);
}

export function iceCube(kit, x, y, z, size) {
  kit.box(x, y, z, size, size, size, C.ice);
}

export function christmasTree(kit, x, z) {
  const layers = [
    { width: 4.4, height: 1.2 },
    { width: 3.5, height: 1.2 },
    { width: 2.6, height: 1.2 },
    { width: 1.7, height: 1.1 },
    { width: 0.8, height: 0.9 },
  ];
  const bulbColors = [0xffd58a, 0xff8a5a, 0x9fe0ff];
  const bulbSpots = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
    [0, 1],
    [0, -1],
  ];
  kit.box(x, 0, z, 0.7, 1.2, 0.7, C.wood);
  let y = 1.2;
  layers.forEach(({ width, height }, layer) => {
    kit.box(x, y, z, width, height, width, C.tree);
    kit.snowTop(x, y + height + 0.02, z, width * 0.96, width * 0.96, 0.12);
    for (const [a, b] of bulbSpots) {
      const color = bulbColors[(layer + a + b + 3) % 3];
      kit.lamp(x + a * width * 0.5, y + 0.2, z + b * width * 0.5, 0.2, 0.2, 0.2, color);
    }
    y += height;
  });
  kit.lamp(x, y + 0.1, z, 0.6, 0.6, 0.6, C.gold);
  kit.glow(x, 0.05, z, 10);
}

// Taustalla näkyvät kattorivit kentän ympärillä
export function skyline(kit, count = 34, radius = 62) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const r = radius + ((i * 7) % 13);
    const h = 8 + ((i * 5) % 11);
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    kit.blocks.push({ x, y: h / 2, z, w: 13, h, d: 13, color: 0x64759c });
    kit.blocks.push({ x, y: h + 0.2, z, w: 13.4, h: 0.5, d: 13.4, color: 0xb9c8e6 });
  }
}
