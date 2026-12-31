// Yksi pelin askel. trace.step kertoo virheilmoituksessa, mikä osa oli menossa.
import { CFG } from '../config.js';
import { sound } from '../core/audio.js';
import { trace } from '../core/errors.js';
import { input, updateInput } from '../core/input.js';
import { updateLook } from '../entities/aim.js';
import { remainingCount, updateEnemies } from '../entities/enemies.js';
import { updateHanging } from '../entities/hanging.js';
import { updateHatch } from '../entities/hatch.js';
import { targets } from '../entities/targets.js';
import { updatePlayer } from '../entities/movement.js';
import { updateParticles } from '../entities/particles.js';
import { updatePickups } from '../entities/pickups.js';
import { player } from '../entities/player.js';
import { updateSnowballs } from '../entities/snowballs.js';
import { updateWarnings } from '../entities/warnings.js';
import {
  isWeaponReady,
  pullTrigger,
  selectWeapon,
  updateWeapon,
  weapon,
} from '../entities/weapon.js';
import { hud } from '../ui/hud.js';
import { updateDoors } from '../entities/doors.js';
import { level } from '../levels/active.js';
import { updateBossFight } from './boss-fight.js';
import {
  launchBall,
  onCrash,
  onEnemyHit,
  onPickup,
  onPlayerHit,
  onPropHit,
  onSplash,
} from './combat.js';
import { updateCutscene } from './cutscene.js';
import { finish, finishWave, showWave, startNextWave } from './round.js';
import { game, isActive } from './state.js';
import { leaveLevel } from './travel.js';

const playerBox = { x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0 };
const ballEvents = {
  enemyHit: onEnemyHit,
  playerHit: onPlayerHit,
  splash: onSplash,
  propHit: onPropHit,
};

export function updateGame(dt) {
  if (game.status === 'cutscene') {
    trace.step = 'esittelyklippi';
    updateCutscene(dt);
    return;
  }
  if (!isActive()) return;
  trace.step = 'ohjaus';
  updateInput(dt);
  if (game.status === 'count') updateCountdown(dt);
  else updatePlay(dt);
}

function updateCountdown(dt) {
  const before = Math.floor(game.countdown);
  game.countdown -= dt;
  const now = Math.floor(game.countdown);
  hud.countdown(now > 0 ? now : '');
  if (now !== before && now > 0) sound.tick();
  updateLook();
  if (now > 0) return;
  game.status = 'play';
  input.jump = 0;
  startNextWave();
}

function updatePlay(dt) {
  game.clock += dt;
  trace.step = 'kello';
  const hasWaves = !level.boss && !game.isCleared;
  if (hasWaves) updateClock(dt); // pomotaistelussa ja voitetussa kentässä ei ole kelloa
  trace.step = 'pelaaja';
  updatePlayer(dt);
  trace.step = 'lumiukot';
  updateEnemies(dt, onPlayerHit);
  if (game.status !== 'play') return; // osuma saattoi päättää kierroksen
  trace.step = 'pomo';
  if (level.boss) updateBossFight(dt);
  if (game.status !== 'play') return;
  trace.step = 'kerättävät';
  updatePickups(dt, game.clock, onPickup);
  trace.step = 'kombo';
  updateCombo(dt);
  trace.step = 'putoavat esineet';
  updateHanging(dt, game.clock, onCrash);
  if (game.status !== 'play') return;
  trace.step = 'ase';
  updateWeapon(dt, launchBall);
  handleTrigger();
  trace.step = 'lumipallot';
  movePlayerBox();
  updateWarnings(dt);
  updateSnowballs(dt, targets, playerBox, ballEvents);
  updateParticles(dt, player.x, playerBox.y1, player.z);
  if (game.status !== 'play') return;
  trace.step = 'aallot';
  if (hasWaves) updateWave();
  if (game.status !== 'play') return;
  trace.step = 'ovet';
  if (updateDoors(dt) || updateHatch(dt, game.clock)) leaveLevel();
}

// Kello seisoo aaltojen välissä
function updateClock(dt) {
  if (game.restTime > 0) {
    game.restTime -= dt;
    if (game.restTime <= 0) startNextWave();
  } else {
    game.timeLeft -= dt;
  }
  hud.time(Math.max(0, game.timeLeft));
}

function updateCombo(dt) {
  if (game.combo > 1) {
    game.comboTime -= dt;
    if (game.comboTime <= 0) game.combo = 1;
  }
  hud.combo(game.combo, game.comboTime / CFG.combo.window);
}

// Napautus ja Q muistetaan, jos linko on vielä virittymässä
function handleTrigger() {
  if (input.weapon) {
    const other = weapon.kind === 'bow' ? 'launcher' : 'bow';
    selectWeapon(input.weapon === 'swap' ? other : input.weapon);
    input.weapon = null;
  }
  const wantsGiant = input.giant && game.giants > 0;
  if (wantsGiant && weapon.kind === 'bow') selectWeapon('launcher'); // jättipallo lähtee vain lingosta
  if (!isWeaponReady()) return;
  if (wantsGiant) {
    game.giants -= 1;
    hud.giants(game.giants);
    pullTrigger(true);
  } else if (input.fire || input.tap) {
    pullTrigger(false);
  }
  input.giant = false;
  input.tap = false;
}

function movePlayerBox() {
  const { radius, height } = CFG.player;
  playerBox.x0 = player.x - radius;
  playerBox.x1 = player.x + radius;
  playerBox.y0 = player.y;
  playerBox.y1 = player.y + height;
  playerBox.z0 = player.z - radius;
  playerBox.z1 = player.z + radius;
}

function updateWave() {
  const left = remainingCount();
  showWave(left);
  if (left === 0 && game.restTime <= 0) finishWave();
  if (game.timeLeft <= 0) finish(false);
}
