// Lähiön rakennuspalikat: kerrostalot, autot, puut ja pihan kalusteet.
import { COLORS as C } from './kit.js';
import { houseWindow, steadyRandom } from './pieces.js';

const STOREY = 3; // kerroskorkeus
const PLINTH = 0.8; // kivijalka
const BALCONY = { width: 2.6, depth: 1.5, rail: 0.8 };

const S = {
  concrete: 0xd9d6cf,
  seam: 0xb3b0ab,
  steel: 0x7d8798,
  birch: 0xf2f0ea,
  bark: 0x5b4636,
  spruce: 0x2f5f4c,
};

const blockHeight = (storeys) => PLINTH + storeys * STOREY;

// Kerrostalo. facing on 's', 'e' tai 'w': sille sivulle tulevat ikkunat, parvekkeet ja rappukäytävät.
export function apartmentBlock(kit, { x, z, length, depth, storeys, color, facing }) {
  const side = wallOf({ x, z, length, depth, facing });
  const height = blockHeight(storeys);
  const [w, d] = side.isAlongX ? [length, depth] : [depth, length];

  kit.box(x, 0, z, w, height, d, S.concrete);
  kit.decor(x, 0, z, w + 0.2, PLINTH, d + 0.2, C.stone);
  kit.decor(x, height - 0.3, z, w + 0.3, 0.35, d + 0.3, color);
  kit.snowTop(x, height + 0.1, z, w + 0.1, d + 0.1, 0.16);
  for (let storey = 1; storey < storeys; storey++) {
    kit.decor(x, PLINTH + storey * STOREY - 0.05, z, w + 0.06, 0.1, d + 0.06, S.seam);
  }

  // Yksi rappu on 10 metriä: ovi ja porrasikkunat keskellä, parveke ja ikkuna kummallakin puolella
  const stairs = Math.max(1, Math.floor(length / 10));
  const gap = length / stairs;
  for (let i = 0; i < stairs; i++) {
    const middle = -length / 2 + (i + 0.5) * gap;
    stairwell(kit, side, middle, storeys, color);
    for (let storey = 0; storey < storeys; storey++) {
      flat(kit, side, middle, gap, storey, color);
    }
  }

  // Ilmanvaihto katolla
  for (let i = 0; i < stairs; i++) {
    const along = -length / 2 + (i + 0.5) * gap;
    const vent = side.at(along, -depth / 2);
    kit.box(vent.x, height, vent.z, 1.6, 1.3, 1.6, S.steel);
    kit.snowCap(vent.x, height + 1.3, vent.z, 1.5, 1.5);
  }
}

// Yhden kerroksen asunnot rapun molemmin puolin. Alimmassa kerroksessa ei ole parvekkeita.
function flat(kit, side, middle, gap, storey, color) {
  const floor = PLINTH + storey * STOREY;
  for (const direction of [-1, 1]) {
    const outer = middle + direction * 0.365 * gap;
    wallWindow(kit, side, middle + direction * 1.55, floor + 0.93);
    if (storey > 0) balcony(kit, side, outer, floor, color);
    else wallWindow(kit, side, outer, floor + 0.93);
  }
}

// Julkisivun koordinaatit: at(along, out) = kohta seinää pitkin ja siitä ulospäin
function wallOf({ x, z, length, depth, facing }) {
  const isAlongX = facing === 's' || facing === 'n';
  const outward = facing === 's' || facing === 'e' ? 1 : -1;
  const wall = (outward * depth) / 2;
  return {
    length,
    isAlongX,
    at: (along, out) =>
      isAlongX
        ? { x: x + along, z: z + wall + outward * out }
        : { x: x + wall + outward * out, z: z + along },
    // Leveys seinää pitkin ja syvyys ulospäin muutetaan x- ja z-mitoiksi
    size: (along, out) => (isAlongX ? [along, out] : [out, along]),
  };
}

function wallWindow(kit, side, along, y) {
  const { x, z } = side.at(along, 0.03);
  houseWindow(kit, x, y, z, side.isAlongX);
}

function stairwell(kit, side, along, storeys, color) {
  const door = side.at(along, 0.06);
  const [doorW, doorD] = side.size(1.4, 0.14);
  kit.decor(door.x, 0.1, door.z, doorW, 2.3, doorD, C.dark);
  const [glassW, glassD] = side.size(0.9, 0.2);
  kit.lamp(door.x, 0.6, door.z, glassW, 1.5, glassD);

  const roof = side.at(along, 0.9);
  const [roofW, roofD] = side.size(2.6, 1.8);
  kit.box(roof.x, 2.7, roof.z, roofW, 0.2, roofD, color);
  kit.snowTop(roof.x, 2.97, roof.z, roofW, roofD, 0.14);

  const [paneW, paneD] = side.size(0.7, 0.16);
  for (let storey = 1; storey < storeys; storey++) {
    const y = PLINTH + storey * STOREY + 0.3;
    const isLit = steadyRandom(door.x, door.z, y) < 0.5;
    if (isLit) kit.lamp(door.x, y, door.z, paneW, 1.9, paneD);
    else kit.decor(door.x, y, door.z, paneW, 1.9, paneD, C.dark);
  }
}

// Parvekkeelle pääsee koukulla. Katto on seuraavan parvekkeen lattia.
function balcony(kit, side, along, floor, color) {
  const { width, depth, rail } = BALCONY;
  const slab = side.at(along, depth / 2);
  const [slabW, slabD] = side.size(width, depth);
  kit.box(slab.x, floor - 0.15, slab.z, slabW, 0.15, slabD, S.seam);

  const front = side.at(along, depth - 0.06);
  const [frontW, frontD] = side.size(width, 0.12);
  kit.box(front.x, floor, front.z, frontW, rail, frontD, color);
  kit.snowTop(front.x, floor + rail + 0.05, front.z, frontW + 0.04, frontD + 0.08, 0.1);
  for (const end of [-1, 1]) {
    const post = side.at(along + end * (width / 2 - 0.05), (depth - 0.12) / 2);
    const [postW, postD] = side.size(0.1, depth - 0.12);
    kit.box(post.x, floor, post.z, postW, rail, postD, S.concrete);
  }

  wallWindow(kit, side, along, floor + 0.3);
}

// Rivi autotalleja. Matala katto on helppo hyppypaikka koukulla.
export function garages(kit, { x, z, count, facing, color }) {
  const unit = 3.6;
  const length = count * unit;
  const depth = 6;
  const height = 2.9;
  const side = wallOf({ x, z, length, depth, facing });
  const [w, d] = side.isAlongX ? [length, depth] : [depth, length];
  kit.box(x, 0, z, w, height, d, S.concrete);
  kit.decor(x, height - 0.3, z, w + 0.3, 0.3, d + 0.3, C.dark);
  kit.snowTop(x, height + 0.1, z, w + 0.2, d + 0.2, 0.2);
  for (let i = 0; i < count; i++) {
    const door = side.at(-length / 2 + (i + 0.5) * unit, 0.04);
    const [doorW, doorD] = side.size(2.8, 0.12);
    kit.decor(door.x, 0, door.z, doorW, 2.3, doorD, color);
    for (const y of [0.6, 1.2, 1.8]) {
      const [lineW, lineD] = side.size(2.8, 0.16);
      kit.decor(door.x, y, door.z, lineW, 0.05, lineD, C.dark);
    }
  }
}

// Lumen alle jäänyt auto. isAlongX kertoo, kumpaan suuntaan keula osoittaa.
export function snowyCar(kit, x, z, color, isAlongX = true) {
  const size = (length, width) => (isAlongX ? [length, width] : [width, length]);
  const [bodyW, bodyD] = size(4.2, 1.8);
  const [cabinW, cabinD] = size(2.3, 1.6);
  const [bandW, bandD] = size(2.34, 1.64);
  kit.box(x, 0.25, z, bodyW, 0.7, bodyD, color);
  kit.solid(x, 0, z, bodyW, 0.25, bodyD);
  kit.box(x, 0.95, z, cabinW, 0.6, cabinD, color);
  kit.decor(x, 1.02, z, bandW, 0.4, bandD, C.dark);
  kit.snowTop(x, 1.6, z, cabinW + 0.1, cabinD + 0.1, 0.22);
  for (const end of [-1, 1]) {
    const [offX, offZ] = size(end * 1.6, 0);
    const [hoodW, hoodD] = size(0.9, 1.7);
    kit.snowTop(x + offX, 1.0, z + offZ, hoodW, hoodD, 0.14);
    for (const wheel of [-1, 1]) {
      const [wheelX, wheelZ] = size(end * 1.3, wheel * 0.8);
      const [wheelW, wheelD] = size(0.7, 0.3);
      kit.decor(x + wheelX, 0, z + wheelZ, wheelW, 0.6, wheelD, C.dark);
    }
  }
}

export function spruce(kit, x, z, height = 7) {
  kit.box(x, 0, z, 0.5, height * 0.2, 0.5, S.bark);
  let y = height * 0.18;
  for (const share of [1, 0.78, 0.55, 0.32]) {
    const width = height * 0.46 * share;
    const layer = height * 0.21;
    kit.decor(x, y, z, width, layer, width, S.spruce);
    kit.snowTop(x, y + layer, z, width * 0.92, width * 0.92, 0.14);
    y += layer;
  }
}

export function birch(kit, x, z, height = 7) {
  kit.box(x, 0, z, 0.36, height, 0.36, S.birch);
  for (let y = 0.8; y < height; y += 1.1) kit.decor(x, y, z, 0.4, 0.14, 0.4, C.dark);
  // Kuuraiset oksat
  const branches = [
    { y: 0.5, dx: 0.9, dz: 0 },
    { y: 0.62, dx: -0.8, dz: 0.2 },
    { y: 0.72, dx: 0, dz: 0.9 },
    { y: 0.82, dx: 0.1, dz: -0.8 },
  ];
  for (const { y, dx, dz } of branches) {
    const branchW = Math.abs(dx) + 0.3;
    const branchD = Math.abs(dz) + 0.3;
    kit.decor(x + dx * 0.6, height * y, z + dz * 0.6, branchW, 0.14, branchD, S.birch);
    kit.decor(x + dx * 1.3, height * y, z + dz * 1.3, 1.1, 0.8, 1.1, C.snow);
  }
  kit.decor(x, height - 0.3, z, 1.5, 1.1, 1.5, C.snow);
}

export function bench(kit, x, z) {
  kit.box(x, 0.4, z, 2, 0.12, 0.6, C.wood);
  kit.decor(x, 0.6, z + 0.28, 2, 0.5, 0.1, C.wood);
  kit.snowTop(x, 0.56, z, 1.9, 0.5, 0.1);
  for (const end of [-0.8, 0.8]) kit.decor(x + end, 0, z, 0.12, 0.4, 0.5, C.dark);
}

// Mattoteline: jokaisen lähiön pihan peruskaluste
export function carpetRack(kit, x, z, carpetColor) {
  for (const end of [-1.8, 1.8]) kit.box(x + end, 0, z, 0.16, 2, 0.16, S.steel);
  for (const y of [1.2, 1.9]) kit.decor(x, y, z, 3.8, 0.1, 0.1, S.steel);
  kit.box(x - 0.5, 0.6, z, 1.5, 1.4, 0.14, carpetColor);
  for (const y of [0.8, 1.6]) kit.decor(x - 0.5, y, z, 1.52, 0.12, 0.18, C.cream);
}

// Jätekatos
export function binShelter(kit, x, z) {
  kit.box(x, 0, z - 1.4, 5, 2.2, 0.2, C.wood);
  for (const end of [-2.4, 2.4]) kit.box(x + end, 0, z, 0.2, 2.2, 3, C.wood);
  kit.box(x, 2.2, z, 5.6, 0.25, 3.6, C.dark);
  kit.snowTop(x, 2.55, z, 5.6, 3.6, 0.2);
  for (const [offset, color] of [
    [-1.4, 0x3d7a4e],
    [0, 0x4a5d86],
    [1.4, 0x8a6a3e],
  ]) {
    kit.box(x + offset, 0, z - 0.5, 1, 1.2, 0.9, color);
    kit.decor(x + offset, 1.2, z - 0.5, 1.1, 0.12, 1, C.dark);
  }
}

// Kaukana näkyvä metsä kentän ympärillä
export function forestRing(kit, count = 64, radius = 66) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const r = radius + ((i * 11) % 17);
    const height = 11 + ((i * 7) % 8);
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    kit.decor(x, 0, z, height * 0.5, height * 0.45, height * 0.5, S.spruce);
    kit.decor(x, height * 0.45, z, height * 0.34, height * 0.32, height * 0.34, S.spruce);
    kit.decor(x, height * 0.77, z, height * 0.16, height * 0.25, height * 0.16, C.snow);
  }
}

// Sienenmuotoinen vesitorni maamerkiksi
export function waterTower(kit, x, z) {
  kit.decor(x, 0, z, 5, 26, 5, S.concrete);
  let y = 22;
  for (const width of [9, 14, 18]) {
    kit.decor(x, y, z, width, 2, width, S.concrete);
    y += 2;
  }
  kit.decor(x, y, z, 20, 3, 20, 0xe9e6df);
  kit.decor(x, y + 1.1, z, 20.2, 0.7, 20.2, C.blue);
  kit.snowCap(x, y + 3, z, 19.6, 19.6);
}

// Tiiliportti kerrostalojen välissä. Puuovet tulevat tiedostosta doors.js.
export function yardGate(kit, { x, z }) {
  const brick = 0xa8573f;
  const middle = z - 0.5;
  for (const side of [-1, 1]) {
    // Matala muuri taloihin asti ja lyhtypylväs
    kit.box(x + side * 4.1, 0, middle, 1.8, 3, 0.9, brick);
    kit.snowCap(x + side * 4.1, 3, middle, 1.8, 0.9);
    kit.box(x + side * 2.45, 0, middle, 1.5, 4.8, 1.1, brick);
    kit.decor(x + side * 2.45, 0, middle, 1.7, 0.5, 1.3, C.stone);
    kit.decor(x + side * 2.45, 4.3, middle, 1.7, 0.3, 1.3, C.stone);
    kit.box(x + side * 2.45, 4.8, middle, 1.1, 0.7, 0.9, brick);
    kit.snowCap(x + side * 2.45, 5.5, middle, 1.1, 0.9);
    kit.decor(x + side * 2.45, 3, z + 0.18, 0.16, 0.16, 0.5, C.dark);
    kit.lamp(x + side * 2.45, 2.4, z + 0.4, 0.34, 0.5, 0.34);
    kit.glow(x + side * 2.45, 0.05, z + 1.6, 5);
  }
  // Palkki, kyltti ja harjakatto
  kit.box(x, 3.75, middle, 3.4, 1.05, 0.9, C.stone);
  kit.decor(x, 3.95, z + 0.02, 2.5, 0.66, 0.14, C.wood);
  kit.lamp(x, 4.06, z + 0.06, 0.12, 0.46, 0.1, 0xffd071);
  kit.lamp(x, 4.32, z + 0.06, 0.34, 0.1, 0.1, 0xffd071);
  for (let i = 0; i < 3; i++) {
    kit.decor(x, 4.8 + i * 0.4, middle, 3.8 - i * 1.2, 0.4, 1.2, C.wood);
    kit.snowTop(x, 5.2 + i * 0.4, middle, 3.9 - i * 1.2, 1.3, 0.12);
  }
  // Avoimesta portista näkyy lämmin valo
  kit.box(x, 0, z - 0.75, 3.4, 3.75, 0.4, C.dark);
  kit.lamp(x, 0, z - 0.52, 3.2, 3.7, 0.08, 0xffc070);
  for (let i = 0; i < 6; i++) {
    kit.decor(x + (i % 2 ? 0.4 : -0.4), 0, z + 2 + i * 2.1, 1.1, 0.05, 1.5, 0xc9d6ec);
  }
}
