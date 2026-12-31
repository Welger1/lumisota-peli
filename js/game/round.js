// Kierroksen kulku: aloitus, tauko, aallot ja loppu.
import { CFG } from '../config.js';
import { initAudio, sound } from '../core/audio.js';
import { quietMusic } from '../core/music.js';
import { lockMouse, releaseAll, unlockMouse } from '../core/input.js';
import { clamp } from '../core/math.js';
import { store } from '../core/store.js';
import { boss, resetBoss } from '../entities/boss/boss.js';
import { hideChest } from '../entities/chest.js';
import { closeDoors, openDoorsAfter } from '../entities/doors.js';
import { clearEnemies, remainingCount, startWave } from '../entities/enemies.js';
import { finishWaveForHanging, resetHanging } from '../entities/hanging.js';
import { resetHatch } from '../entities/hatch.js';
import { clearParticles } from '../entities/particles.js';
import { resetPickups } from '../entities/pickups.js';
import { player, resetPlayer } from '../entities/player.js';
import { clearSnowballs } from '../entities/snowballs.js';
import { clearWarnings } from '../entities/warnings.js';
import { resetWeapon } from '../entities/weapon.js';
import { level } from '../levels/active.js';
import { hud } from '../ui/hud.js';
import { hideMenu, showMenu } from '../ui/menu.js';
import { startBossIntro } from './cutscene.js';
import { game, isActive, resetGame } from './state.js';

// Tyhjentää kentän kaikesta, mikä jäi edellisestä kierroksesta
export function clearField() {
  clearSnowballs();
  clearParticles();
  clearWarnings();
  clearEnemies();
  resetPickups();
  resetWeapon();
  resetHanging();
  resetHatch();
  hideChest();
  resetBoss();
  hud.boss(null);
  resetPlayer();
}

export function start() {
  if (isActive()) return;
  initAudio();
  quietMusic(false);
  lockMouse();
  if (game.status === 'pause') {
    game.status = game.resumeTo;
    hideMenu();
  } else {
    startRound();
  }
}

function startRound() {
  releaseAll();
  clearField();
  resetGame();
  game.homeLevel = level;
  closeDoors();
  hud.reset(game, player.hearts);
  hideMenu();
  if (level.boss) startBossIntro();
}

export function pause() {
  if (!isActive()) return;
  game.resumeTo = game.status;
  game.status = 'pause';
  quietMusic(true);
  releaseAll();
  unlockMouse();
  showMenu({ title: 'Tauko', lead: 'Peli odottaa sinua.', button: 'Jatka', keepHud: true });
}

export function finish(isFrozen) {
  game.status = 'over';
  quietMusic(true);
  releaseAll();
  unlockMouse();
  if (level.boss) sound.laugh();
  else sound.end();

  const { bestScoreKey } = game.homeLevel;
  const oldBest = store.getNumber(bestScoreKey, 0);
  const isRecord = game.score > oldBest;
  if (isRecord) store.set(bestScoreKey, game.score);
  showMenu({
    title: isFrozen ? 'Jäädyit!' : 'Aika loppui',
    lead: endMessage(isRecord, isFrozen),
    button: 'Uusi yritys',
    stats: [
      ['Pisteet', game.score],
      level.boss ? ['Kalman voimat', `${bossStrength()} %`] : ['Aalto', game.wave],
      ['Hajotetut lumiukot', game.smashed],
      ['Osumatarkkuus', `${accuracy()} %`],
      ['Ennätys', Math.max(oldBest, game.score)],
    ],
  });
}

const bossStrength = () => Math.ceil((boss.health / CFG.boss.health) * 100);

function endMessage(isRecord, isFrozen) {
  if (isRecord) return 'Uusi ennätys! Hienosti heitetty.';
  if (isFrozen && level.boss) return 'Kalma voitti tällä kertaa. Hyppää shokkiaallon yli!';
  if (isFrozen) return 'Pysy liikkeessä ja hae suojaa lumivalleista.';
  return 'Hyvä kierros. Pystytkö parempaan?';
}

const accuracy = () => (game.thrown ? Math.round((game.hits / game.thrown) * 100) : 0);

export function startNextWave() {
  game.wave += 1;
  startWave(game.wave);
  sound.wave();
  hud.banner(`Aalto ${game.wave}`, waveMessage(game.wave));
}

// Kertoo uudesta lumiukkotyypistä silloin, kun se tulee mukaan ensimmäisen kerran
function waveMessage(wave) {
  const { counts } = CFG.wave;
  const isNew = (kind) => counts[kind](wave) > 0 && counts[kind](wave - 1) === 0;
  if (isNew('big')) return 'Varo isoa lumiukkoa';
  if (isNew('fast')) return 'Varo nopeita pikku-ukkoja';
  return `${remainingCount()} lumiukkoa`;
}

export function finishWave() {
  const bonus = CFG.wave.bonusSeconds(game.wave);
  game.timeLeft = clamp(game.timeLeft + bonus, 0, CFG.round.maxSeconds);
  game.restTime = CFG.wave.pause;
  game.wavesWon = game.wave;
  finishWaveForHanging();
  sound.waveDone();
  const doorNews = openDoorsAfter(game.wave);
  if (doorNews) hud.banner(doorNews, `Aalto voitettu, +${bonus} sekuntia`);
  else hud.banner('Aalto voitettu', `+${bonus} sekuntia`);
}
