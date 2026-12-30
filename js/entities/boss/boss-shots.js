// Kalman ammukset: nuijasta lentävät jäälohkareet ja katosta satavat jääpuikot.
import { CFG } from '../../config.js';
import { sound } from '../../core/audio.js';
import { spread } from '../../core/math.js';
import { player } from '../player.js';
import { throwBall } from '../snowballs.js';
import { showWarning } from '../warnings.js';

const BOSS = CFG.boss;

// Heittää viuhkan jäälohkareita. Ne räjähtävät maahan osuessaan.
// (x, y, z) on nuijan paikka.
export function throwChunks({ x, y, z }, count) {
  const gravity = 14;
  for (let i = 0; i < count; i++) {
    const time = 1.2 + i * 0.2;
    const lead = i * 0.3;
    const targetX = player.x + player.vx * time * lead + spread(0.6 + i * 1.3);
    const targetZ = player.z + player.vz * time * lead + spread(0.6 + i * 1.3);
    const targetY = player.y + 0.2;
    throwBall({
      isMine: false,
      look: 'chunk',
      x,
      y,
      z,
      vx: (targetX - x) / time,
      vy: (targetY - y) / time + (gravity * time) / 2,
      vz: (targetZ - z) / time,
      gravity,
      radius: 0.5,
      splash: BOSS.chunkSplash,
    });
    showWarning(targetX, player.y + 0.6, targetZ, BOSS.chunkSplash, time);
  }
  sound.enemyThrow(4, true);
}

// Karjunta irrottaa katosta pieniä jääpuikkoja pelaajan ympärille
export function dropIcicle(number) {
  const isDirect = number % 3 === 1;
  const range = isDirect ? 0.8 : 5;
  const x = player.x + spread(range);
  const z = player.z + spread(range);
  const height = 15;
  const gravity = 16;
  const time = 1.15;
  const y = player.y + height;
  throwBall({
    isMine: false,
    look: 'icicle',
    x,
    y,
    z,
    vx: 0,
    vy: -height / time + (gravity * time) / 2,
    vz: 0,
    gravity,
    radius: 0.34,
    splash: BOSS.icicleSplash,
  });
  showWarning(x, player.y + 0.6, z, BOSS.icicleSplash, time);
}
