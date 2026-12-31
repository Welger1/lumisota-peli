// Lumiukon pyöreät kasvot. Samat kasvot ovat kaapu-ukoilla ja villapaitaukoilla.
import { matte } from '../core/clay.js';

export const snow = matte(0xeef3ff, 0.16);
export const coal = matte(0x171b28);
const carrot = matte(0xff7a1f, 0.3);

export const HEAD = [0, 1.47, -0.02];

export function addFace(clay, kind) {
  clay.ball(snow, HEAD, [0.72, 0.7, 0.7], { rough: 0.03, detail: 20 });
  for (const side of [-1, 1]) {
    clay.ball(coal, [side * 0.14, 1.56, -0.335], [0.1, 0.115, 0.07], { detail: 10 });
    clay.ball(snow, [side * 0.125, 1.585, -0.37], [0.026, 0.026, 0.02], { detail: 6 });
    clay.ball(snow, [side * 0.2, 1.4, -0.29], [0.17, 0.13, 0.13], { detail: 10 }); // posket
  }
  clay.tube(
    carrot,
    [
      [0, 1.47, -0.3],
      [0, 1.47, -0.5],
      [0.015, 1.44, -0.72],
    ],
    0.075,
    0.012,
    { detail: 8 },
  );
  // Hymy hiilenmuruista
  for (let i = -2; i <= 2; i++) {
    clay.ball(
      coal,
      [i * 0.062, 1.305 + i * i * 0.011, -0.325 + Math.abs(i) * 0.012],
      [0.042, 0.042, 0.04],
      {
        detail: 6,
      },
    );
  }
  if (kind !== 'big') return;
  for (const side of [-1, 1]) {
    clay.limb(coal, [side * 0.06, 1.635, -0.37], [side * 0.24, 1.71, -0.31], 0.026, 0.02);
  }
}
