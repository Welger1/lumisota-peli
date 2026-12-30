// Katosta roikkuvien esineiden mallit: ehjä, romukasa ja lattialle lankeava hehku.
import { chandelier, textured, WOOD as W } from './church-pieces.js';
import { ICE, icicle } from './crypt-pieces.js';

export const HANGING_PIECES = {
  chandelier: {
    whole(kit, { x, y, z, radius, ceiling, light }) {
      chandelier(kit, x, y, z, radius, ceiling);
      if (light) kit.light(x, y - 1, z, 0xffc78e, 400, 46);
    },
    floor(kit, { x, z, radius, light }) {
      if (light) kit.glow(x, 0.08, z, radius * 5, 0xffa850);
    },
    wreck(kit, { x, z, radius }) {
      const r = radius;
      textured(kit, 'planks', () => {
        kit.box(x, 0, z, r * 1.7, 0.45, 0.8, W.walnut);
        kit.box(x - r * 0.2, 0.3, z, 0.8, 0.5, r * 1.5, W.dark);
        kit.box(x + r * 0.25, 0, z + r * 0.2, r * 0.7, 1.25, 0.6, W.walnut);
        kit.box(x - r * 0.4, 0, z - r * 0.35, 0.6, 1.1, r * 0.6, W.oak);
      });
      const count = Math.round(r * 4);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + 0.3;
        const distance = r * (0.65 + ((i * 7) % 5) * 0.1);
        const px = x + Math.cos(angle) * distance;
        const pz = z + Math.sin(angle) * distance;
        const height = 0.25 + ((i * 3) % 4) * 0.14;
        textured(kit, 'planks', () => kit.decor(px, 0, pz, 0.8, height, 0.6, W.walnut));
        kit.decor(px + 0.3, 0, pz + 0.4, 0.5, 0.13, 0.13, 0xf4ead2);
        if (i % 2) kit.decor(px, height, pz, 0.84, 0.08, 0.3, W.gold);
      }
      for (let i = 0; i < 5; i++)
        kit.decor(x + i * 0.5, 0.05, z - r * 0.7, 0.3, 0.16, 0.16, W.iron);
    },
  },

  icicle: {
    whole(kit, { x, y, z, radius, ceiling }) {
      icicle(kit, x, ceiling, z, ceiling - y, radius * 0.75, true);
      for (const [dx, dz] of [
        [1.2, 0.5],
        [-0.9, 1],
        [0.3, -1.3],
      ]) {
        icicle(kit, x + dx, ceiling, z + dz, (ceiling - y) * 0.45, radius * 0.3, false);
      }
      // Hohtavat raot erottavat pudotettavat puikot muista
      for (let i = 0; i < 4; i++) {
        const w = radius * (1.42 - i * 0.24);
        kit.lamp(x, ceiling - 4 - i * 2.4, z, w, 0.22, w, 0xb48cff);
      }
    },
    wreck(kit, { x, z, radius }) {
      textured(kit, 'ice', () => {
        kit.box(x, 0, z, radius * 0.9, 1.3, radius * 0.7, ICE.pale);
        kit.box(x + radius * 0.6, 0, z + radius * 0.3, 1, 0.8, 1.2, ICE.blue);
        kit.box(x - radius * 0.6, 0, z - radius * 0.3, 1.2, 0.6, 1, ICE.blue);
        for (let i = 0; i < 9; i++) {
          const angle = i * 0.7;
          const distance = radius * (0.7 + (i % 3) * 0.2);
          const size = 0.3 + (i % 4) * 0.12;
          const px = x + Math.cos(angle) * distance;
          kit.decor(px, 0, z + Math.sin(angle) * distance, size, size, size, ICE.pale);
        }
      });
    },
  },
};
