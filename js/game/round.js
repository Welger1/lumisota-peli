// Kierroksen kulku: aloitus, tauko, aallot ja loppu.
import { CFG } from '../config.js';
import { initAudio, sound } from '../core/audio.js';
import { quietMusic } from '../core/music.js';
import { lockMouse, releaseAll, unlockMouse } from '../core/input.js';
import { clamp } from '../core/math.js';
import { store } from '../core/store.js';
import { boss, resetBoss } from '../entities/boss/boss.js';
import { hideChest } from '../entities/chest.js';
import { closeDoors, openDoors } from '../entities/doors.js';
import { clearEnemies, remainingCount, startWave } from '../entities/enemies.js';
import { finishWaveForHanging, resetHanging } from '../entities/hanging.js';
import { resetHatch, revealKey } from '../entities/hatch.js';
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
import { storyBest } from './story.js';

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
  showWave(0);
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
  endRound();
  if (level.boss) sound.laugh();
  else sound.end();
  const best = game.isStory ? null : saveBest();
  showMenu({
    title: isFrozen ? 'Jäädyit!' : 'Aika loppui',
    lead: endMessage(best?.isNew, isFrozen),
    button: game.isStory ? 'Yritä uudelleen' : 'Uusi yritys',
    stats: [
      ['Pisteet', game.score],
      level.boss ? ['Kalman voimat', `${bossStrength()} %`] : ['Aalto', waveLabel(game.wave)],
      ...roundStats(),
      ...(best ? [['Ennätys', best.score]] : []),
    ],
  });
}

function endRound() {
  game.status = 'over';
  quietMusic(true);
  releaseAll();
  unlockMouse();
}

// Kalma on voitettu ja pelaaja pääsi ulos kellarista
export function showVictory() {
  endRound();
  sound.chest();
  const best = game.isStory ? storyBest() : saveBest().score;
  showMenu({
    title: 'Voitit!',
    lead: 'Kalma on kukistettu ja kaupunki on turvassa. Kaikki kentät ovat nyt valittavissa.',
    button: 'Pelaa uudelleen',
    stats: [['Pisteet', game.score], ...roundStats(), ['Ennätys', best]],
  });
}

const roundStats = () => [
  ['Hajotetut lumiukot', game.smashed],
  ['Osumatarkkuus', `${accuracy()} %`],
];

function saveBest() {
  const { bestScoreKey } = game.homeLevel;
  const old = store.getNumber(bestScoreKey, 0);
  const isNew = game.score > old;
  if (isNew) store.set(bestScoreKey, game.score);
  return { isNew, score: Math.max(old, game.score) };
}

const bossStrength = () => Math.ceil((boss.health / CFG.boss.health) * 100);

function endMessage(isRecord, isFrozen) {
  if (isRecord) return 'Uusi ennätys! Hienosti heitetty.';
  if (isFrozen && level.boss) return 'Kalma voitti tällä kertaa. Hyppää shokkiaallon yli!';
  if (isFrozen) return 'Pysy liikkeessä ja hae suojaa lumivalleista.';
  return 'Hyvä kierros. Pystytkö parempaan?';
}

const accuracy = () => (game.thrown ? Math.round((game.hits / game.thrown) * 100) : 0);

// ---- Aallot ----

// Tarinassa kentässä on tietty määrä aaltoja, vapaassa pelissä ne eivät lopu
const lastWave = () => (game.isStory ? (level.exit?.afterWave ?? null) : null);
const waveLabel = (wave) => (lastWave() ? `${wave}/${lastWave()}` : wave);

// Myöhemmissä kentissä aallot ovat vaikeampia
const difficulty = (wave) => wave + (game.isStory ? (level.extraWaves ?? 0) : 0);

export function showWave(left) {
  hud.wave(Math.max(1, game.wave), left, lastWave());
}

export function startNextWave() {
  game.wave += 1;
  startWave(difficulty(game.wave));
  sound.wave();
  hud.banner(`Aalto ${waveLabel(game.wave)}`, waveMessage(difficulty(game.wave)));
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
  game.wavesWon = game.wave;
  finishWaveForHanging();
  sound.waveDone();
  const exitNews = openExitAfter(game.wave - game.wavesBefore);
  if (game.wave === lastWave()) {
    clearLevel(exitNews);
    return;
  }
  const bonus = CFG.wave.bonusSeconds(difficulty(game.wave));
  game.timeLeft = clamp(game.timeLeft + bonus, 0, CFG.round.maxSeconds);
  game.restTime = CFG.wave.pause;
  if (exitNews) hud.banner(exitNews, `Aalto voitettu, +${bonus} sekuntia`);
  else hud.banner('Aalto voitettu', `+${bonus} sekuntia`);
}

// Palauttaa ilmoituksen, jos tämän aallon voittaminen avasi reitin seuraavaan kenttään
function openExitAfter(wave) {
  const { exit } = level;
  if (!exit?.afterWave || wave < exit.afterWave) return null;
  const isNew = exit.kind === 'hatch' ? revealKey() : openDoors();
  return isNew ? exit.news : null;
}

// Tarinan kenttä on voitettu: kello pysähtyy, ja pelaaja saa kulkea rauhassa uloskäynnille
function clearLevel(news) {
  game.isCleared = true;
  hud.time(null);
  hud.goal(level.exit.goal);
  hud.banner(news ?? 'Kenttä voitettu', level.exit.goal);
}
