// Reitinhaku. Kenttä jaetaan metrin ruutuihin, ja jokaiselle ruudulle lasketaan etäisyys pelaajaan.
// Lumiukko pääsee perille astumalla aina ruutuun, jonka luku on pienempi.
import { solids } from './physics.js';

const MAX_STEP = 0.5; // korkein askelma, jonka lumiukko nousee
const BODY_RADIUS = 0.4;
const HEAD_ROOM = 2.1;

// Neljä ensimmäistä suuntaa ovat suoria, loput vinoja
const DIR_X = [1, -1, 0, 0, 1, 1, -1, -1];
const DIR_Z = [0, 0, 1, -1, 1, -1, 1, -1];

let half = 0; // kentän puolikas metreinä
let size = 0; // ruutuja sivulla
let height, distance, reachable, queue;
let startIndex = 0;

const toCell = (v) => Math.max(0, Math.min(size - 1, Math.floor(v + half)));
const toIndex = (x, z) => toCell(z) * size + toCell(x);
const colOf = (i) => i % size;
const rowOf = (i) => Math.floor(i / size);
const center = (cell) => cell - half + 0.5;
const isInside = (col, row) => col >= 0 && row >= 0 && col < size && row < size;
const isLevel = (i, j) => Math.abs(height[j] - height[i]) <= MAX_STEP;

// Rakentaa kartan. halfSize on kentän puolikas, ja (startX, startZ) on piste, josta pitää päästä kaikkialle.
export function buildNav(halfSize, startX, startZ) {
  half = halfSize;
  size = halfSize * 2;
  height = new Float32Array(size * size);
  distance = new Int16Array(size * size);
  reachable = new Uint8Array(size * size);
  queue = new Int32Array(size * size);

  const fromLowest = [...solids].sort((a, b) => a.y0 - b.y0);
  for (let i = 0; i < height.length; i++) {
    height[i] = floorHeight(center(colOf(i)), center(rowOf(i)), fromLowest);
  }
  startIndex = toIndex(startX, startZ);
  findReachable();
}

function findReachable() {
  flood(startIndex);
  for (let i = 0; i < height.length; i++) reachable[i] = distance[i] >= 0 ? 1 : 0;
}

// Laskee kartan uudelleen pisteen ympäriltä, kun este ilmestyi tai katosi
export function refreshNav(x, z, radius) {
  const nearby = solids
    .filter((b) => b.x1 > x - radius && b.x0 < x + radius && b.z1 > z - radius && b.z0 < z + radius)
    .sort((a, b) => a.y0 - b.y0);
  const reach = radius - 1;
  for (let row = toCell(z - reach); row <= toCell(z + reach); row++) {
    for (let col = toCell(x - reach); col <= toCell(x + reach); col++) {
      height[row * size + col] = floorHeight(center(col), center(row), nearby);
    }
  }
  findReachable();
}

// Korkein pinta ruudun kohdalla. Pään yläpuolella olevat katokset eivät ole lattiaa.
function floorHeight(x, z, boxes) {
  const r = BODY_RADIUS;
  let floor = 0;
  for (const b of boxes) {
    const covers = x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1;
    if (covers && b.y0 < floor + HEAD_ROOM && b.y1 > floor) floor = b.y1;
  }
  return floor;
}

// Levittää etäisyydet aloitusruudusta kaikkialle, minne pääsee kävellen
function flood(start) {
  distance.fill(-1);
  distance[start] = 0;
  queue[0] = start;
  for (let head = 0, tail = 1; head < tail; head++) {
    const i = queue[head];
    for (let k = 0; k < 4; k++) {
      const col = colOf(i) + DIR_X[k];
      const row = rowOf(i) + DIR_Z[k];
      if (!isInside(col, row)) continue;
      const j = row * size + col;
      if (distance[j] >= 0 || !isLevel(i, j)) continue;
      distance[j] = distance[i] + 1;
      queue[tail++] = j;
    }
  }
}

export const groundAt = (x, z) => height[toIndex(x, z)];
export const isWalkable = (x, z) => reachable[toIndex(x, z)] === 1;

export function canStep(fromX, fromZ, toX, toZ) {
  return isWalkable(toX, toZ) && isLevel(toIndex(fromX, fromZ), toIndex(toX, toZ));
}

// Päivittää etäisyydet. Jos pelaaja on katolla, tavoite on lähin ruutu, johon lumiukko pääsee.
export function updateNav(playerX, playerZ) {
  const start = toIndex(playerX, playerZ);
  flood(reachable[start] ? start : nearestReachable(start));
}

function nearestReachable(start) {
  let best = start;
  let bestDistance = Infinity;
  for (let i = 0; i < reachable.length; i++) {
    if (!reachable[i]) continue;
    const d = (colOf(i) - colOf(start)) ** 2 + (rowOf(i) - rowOf(start)) ** 2;
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  }
  return best;
}

// Kirjoittaa out-olioon suunnan, johon kohdasta (x, z) pitää kävellä
export function flowDirection(x, z, out) {
  const here = toIndex(x, z);
  const col = colOf(here);
  const row = rowOf(here);
  let best = distance[here];
  let bestDir = -1;
  for (let k = 0; k < 8; k++) {
    const nextCol = col + DIR_X[k];
    const nextRow = row + DIR_Z[k];
    if (!isInside(nextCol, nextRow)) continue;
    const next = nextRow * size + nextCol;
    if (distance[next] < 0 || !isLevel(here, next)) continue;
    const isDiagonal = k > 3;
    const cutsCorner = distance[row * size + nextCol] < 0 || distance[nextRow * size + col] < 0;
    if (isDiagonal && cutsCorner) continue;
    if (distance[next] < best) {
      best = distance[next];
      bestDir = k;
    }
  }
  if (bestDir < 0) {
    out.x = 0;
    out.z = 0;
    return;
  }
  const toX = center(col + DIR_X[bestDir]) - x;
  const toZ = center(row + DIR_Z[bestDir]) - z;
  const length = Math.hypot(toX, toZ) || 1;
  out.x = toX / length;
  out.z = toZ / length;
}
