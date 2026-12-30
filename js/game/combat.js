// Osumat, pisteet ja kerättävien esineiden vaikutukset.
import { CFG } from '../config.js';
import { sound } from '../core/audio.js';
import { input } from '../core/input.js';
import { aimRay, eyeHeight, look, updateLook } from '../entities/aim.js';
import { damageEnemy, enemies } from '../entities/enemies.js';
import { player } from '../entities/player.js';
import { throwBall } from '../entities/snowballs.js';
import { hud } from '../ui/hud.js';
import { finish } from './round.js';
import { game } from './state.js';

// Linko laukeaa: pallo lähtee kiskon kärjestä kohti tähtäintä
export function launchBall(isGiant) {
  const settings = isGiant ? CFG.giant : CFG.ball;
  if (!isGiant) game.thrown += 1;
  sound.launch(isGiant);
  updateLook();

  const eyeY = eyeHeight();
  const distance = aimRay(40).t;
  const start = { x: player.x, y: eyeY, z: player.z };
  const hasRoom = distance >= 2; // aivan seinän vieressä pallo lähtee silmien kohdalta
  if (hasRoom) {
    start.x += Math.cos(input.yaw) * 0.14 + look.x * 0.7;
    start.y += look.y * 0.7 - 0.16;
    start.z += look.z * 0.7 - Math.sin(input.yaw) * 0.14;
  }

  const aim = Math.max(distance, 6);
  const dx = player.x + look.x * aim - start.x;
  const dy = eyeY + look.y * aim - start.y;
  const dz = player.z + look.z * aim - start.z;
  const speed = settings.speed / Math.hypot(dx, dy, dz);
  throwBall({
    isMine: true,
    ...start,
    vx: dx * speed,
    vy: dy * speed + settings.lift,
    vz: dz * speed,
    gravity: settings.gravity,
    radius: settings.radius,
    splash: isGiant ? settings.splash : 0,
  });
}

// Lisää pisteet kombokertoimella ja palauttaa lopullisen määrän
function addPoints(points) {
  const total = points * game.combo;
  game.score += total;
  hud.score(game.score);
  return total;
}

function hurtEnemy(enemy, amount, isHeadshot) {
  const isSmashed = damageEnemy(enemy, amount);
  game.comboTime = CFG.combo.window;
  if (!isSmashed) {
    sound.hit();
    addPoints(CFG.points.hit);
    return;
  }
  game.smashed += 1;
  sound.smash(game.combo);
  const points = addPoints(isHeadshot ? enemy.type.headPoints : enemy.type.points);
  const label = isHeadshot && enemy.kind === 'normal' ? 'Pääosuma ' : '';
  hud.pop(`${label}+${points}`);
  game.combo = Math.min(CFG.combo.max, game.combo + 1);
}

export function onEnemyHit({ owner, isHead }) {
  if (game.status !== 'play' || !owner.alive) return;
  game.hits += 1;
  hud.hitMarker();
  hurtEnemy(owner, isHead ? owner.type.headDamage : 1, isHead);
}

// Jättipallo räjähtää kohdassa (x, y, z)
export function onSplash(ball, x, y, z) {
  if (game.status !== 'play') return;
  sound.boom();
  if (!ball.isMine) {
    const distance = Math.hypot(player.x - x, player.y + 0.9 - y, player.z - z);
    if (distance < ball.splash) onPlayerHit(ball.vx, ball.vz);
    return;
  }
  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    const middle = enemy.y + 0.8 * enemy.scale;
    const distance = Math.hypot(enemy.x - x, middle - y, enemy.z - z);
    if (distance >= ball.splash + 0.4 * enemy.scale) continue;
    hud.hitMarker();
    hurtEnemy(enemy, CFG.giant.damage, false);
  }
}

// (vx, vz) on suunta, johon osuma liikkui
export function onPlayerHit(vx, vz) {
  if (game.status !== 'play' || player.safe > 0) return;
  player.safe = CFG.player.invulnerable;
  player.hearts -= 1;
  game.shake = 1;
  game.combo = 1;
  sound.hurt();
  hud.hearts(player.hearts);
  hud.hurt(angleToSource(vx, vz));
  if (player.hearts <= 0) finish(true);
}

// Mistä suunnasta osuma tuli: 0 = edestä, positiivinen = oikealta
function angleToSource(vx, vz) {
  const sin = Math.sin(input.yaw);
  const cos = Math.cos(input.yaw);
  return Math.atan2(vz * sin - vx * cos, vx * sin + vz * cos);
}

const PICKUP_EFFECTS = {
  giant() {
    game.giants = Math.min(CFG.giant.max, game.giants + 1);
    hud.giants(game.giants);
    hud.pop('Jättilumipallo');
  },
  mug() {
    if (player.hearts < CFG.round.hearts) {
      player.hearts += 1;
      hud.hearts(player.hearts);
      hud.pop('Glögi: +1 elämä');
    } else {
      hud.pop(`Glögi +${addPoints(CFG.pickups.fullHeartPoints)}`);
    }
  },
};

export function onPickup(kind) {
  sound.pick();
  PICKUP_EFFECTS[kind]();
}
