// Pomotaistelun kulku: osumat, elämäpalkki, voitto ja palkinto.
import { CFG } from '../config.js';
import { sound } from '../core/audio.js';
import { stopMusic } from '../core/music.js';
import { boss, BOSS_NAME, damageBoss, isBossRaging, updateBoss } from '../entities/boss/boss.js';
import { updateShockwave } from '../entities/boss/shockwave.js';
import { raiseChest, updateChest } from '../entities/chest.js';
import { openDoors } from '../entities/doors.js';
import { clearEnemies } from '../entities/enemies.js';
import { selectWeapon, unlockBow } from '../entities/weapon.js';
import { level } from '../levels/active.js';
import { hud } from '../ui/hud.js';
import { addPoints, onPlayerHit } from './combat.js';
import { game } from './state.js';
import { completeStory, unlockLevels } from './story.js';

const SPLASH_DAMAGE = 9;
const HINT_TIME = 14; // näin usein muistutetaan sydämestä, jos siihen ei osuta
let isWon = false;
let hintTimer = 0;

export function beginBossFight() {
  isWon = false;
  hintTimer = HINT_TIME;
  boss.takeHit = hitBoss;
  hud.time(null);
  hud.wave(null);
  showHealth();
}

const showHealth = () =>
  hud.boss({
    name: BOSS_NAME,
    share: boss.health / CFG.boss.health,
    isRaging: isBossRaging(),
  });

function hitBoss(target, ball) {
  const power = ball?.look === 'arrow' ? CFG.bow.damage : 1;
  dealDamage(power, target.name);
}

function dealDamage(power, partName) {
  const wasExposed = boss.isExposed && partName === 'heart';
  const damage = damageBoss(power, partName);
  game.comboTime = CFG.combo.window;
  addPoints(Math.round(damage * CFG.points.hit));
  if (wasExposed) {
    hintTimer = HINT_TIME;
    sound.bossHurt();
    hud.pop('Sydän!');
  } else {
    sound.hit();
  }
}

// Jättipallo räjähti lähellä
export function splashBoss(x, y, z, radius) {
  if (!boss.alive) return;
  if (Math.hypot(boss.x - x, boss.y + 3 - y, boss.z - z) < radius + 2.6) {
    dealDamage(SPLASH_DAMAGE, 'chest');
  }
}

export function updateBossFight(dt) {
  updateBoss(dt, onPlayerHit);
  updateShockwave(dt, onPlayerHit);
  if (game.status !== 'play') return;
  if (boss.action !== 'gone') {
    showHealth();
    giveHints(dt);
    return;
  }
  if (!isWon) win();
  updateChest(dt, game.clock, collectBow);
}

function giveHints(dt) {
  hintTimer -= dt;
  if (hintTimer > 0 || !boss.isExposed) return;
  hintTimer = HINT_TIME;
  hud.banner('Sydän on paljaana!', 'Ammu rintaan, kun nuija on jumissa');
}

function win() {
  isWon = true;
  stopMusic();
  clearEnemies();
  hud.boss(null);
  hud.pop(`Kalma kaatui +${addPoints(CFG.boss.points)}`);
  hud.banner('Kalma on kukistettu', 'Jään alta nousee jotain');
  raiseChest();
}

function collectBow() {
  unlockBow();
  selectWeapon('bow');
  hud.ownsBow(true);
  hud.banner('Jääpuikkojousi', 'Lävistää kaikki rivissä olevat. Vaihda asetta: 1 ja 2');
  hud.goal(level.exit.goal);
  if (game.isStory) completeStory(game.score);
  else unlockLevels();
  openDoors();
}
