// Reitinhaku: 1 metrin ruudukko, josta lasketaan etäisyys pelaajaan. Lumiukot kävelevät kohti pienempää lukua.
import { solids } from './physics.js';

const MIN = -36, N = 72, STEP = 0.5;
const height = new Float32Array(N * N), dist = new Int16Array(N * N), main = new Uint8Array(N * N), queue = new Int32Array(N * N);
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
const cell = v => Math.max(0, Math.min(N - 1, Math.floor(v - MIN)));
const index = (x, z) => cell(z) * N + cell(x);

function flood(start, out) {
  out.fill(-1); out[start] = 0; queue[0] = start;
  for (let head = 0, tail = 1; head < tail; head++) {
    const i = queue[head], x = i % N, z = (i / N) | 0;
    for (let k = 0; k < 4; k++) {
      const a = x + DX[k], b = z + DZ[k]; if (a < 0 || b < 0 || a >= N || b >= N) continue;
      const j = b * N + a;
      if (out[j] < 0 && Math.abs(height[j] - height[i]) <= STEP) { out[j] = out[i] + 1; queue[tail++] = j; }
    }
  }
}

export function buildNav(x, z) {
  const sorted = [...solids].sort((a, b) => a.y0 - b.y0), r = 0.4;
  for (let i = 0; i < N * N; i++) {
    const cx = MIN + i % N + 0.5, cz = MIN + ((i / N) | 0) + 0.5; let h = 0;
    for (const b of sorted) if (cx + r > b.x0 && cx - r < b.x1 && cz + r > b.z0 && cz - r < b.z1 && b.y0 < h + 2.1 && b.y1 > h) h = b.y1;
    height[i] = h;
  }
  flood(index(x, z), dist);
  for (let i = 0; i < N * N; i++) main[i] = dist[i] >= 0 ? 1 : 0;
}

export const groundAt = (x, z) => height[index(x, z)];
export const walkable = (x, z) => main[index(x, z)] === 1;
export const canStep = (x0, z0, x1, z1) => walkable(x1, z1) && Math.abs(groundAt(x1, z1) - groundAt(x0, z0)) <= STEP;

// Päivitä kartta. Jos pelaaja on katolla, tavoite on lähin ruutu, johon lumiukko pääsee.
export function updateNav(px, pz) {
  let start = index(px, pz);
  if (!main[start]) {
    let best = 1e9; const x = start % N, z = (start / N) | 0;
    for (let i = 0; i < N * N; i++) if (main[i]) { const d = (i % N - x) ** 2 + (((i / N) | 0) - z) ** 2; if (d < best) { best = d; start = i; } }
  }
  flood(start, dist);
}

// Suunta kohti pelaajaa kohdasta (x, z)
export function flow(x, z, out) {
  const i = index(x, z), cx = i % N, cz = (i / N) | 0; let best = dist[i], bk = -1;
  for (let k = 0; k < 8; k++) {
    const a = cx + DX[k], b = cz + DZ[k]; if (a < 0 || b < 0 || a >= N || b >= N) continue;
    const j = b * N + a; if (dist[j] < 0 || Math.abs(height[j] - height[i]) > STEP) continue;
    if (k > 3 && (dist[cz * N + a] < 0 || dist[b * N + cx] < 0)) continue; // ei oikaista kulmien läpi
    if (dist[j] < best) { best = dist[j]; bk = k; }
  }
  if (bk < 0) { out.x = out.z = 0; return; }
  const tx = MIN + cx + DX[bk] + 0.5 - x, tz = MIN + cz + DZ[bk] + 0.5 - z, l = Math.hypot(tx, tz) || 1;
  out.x = tx / l; out.z = tz / l;
}
