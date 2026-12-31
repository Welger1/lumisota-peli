// Kentän vaihtaminen: valikosta, ovista ja uuden yrityksen alussa.
import { sound } from '../core/audio.js';
import { playMusic, prepareMusic, stopMusic } from '../core/music.js';
import { isMouseReady } from '../core/input.js';
import { store } from '../core/store.js';
import { showMenuCast } from '../entities/enemies.js';
import { player } from '../entities/player.js';
import { level } from '../levels/active.js';
import { findLevel, levels } from '../levels/index.js';
import { byId } from '../ui/dom.js';
import { hud } from '../ui/hud.js';
import { setLevelChoices, showMenu } from '../ui/menu.js';
import { loadLevel } from './load-level.js';
import { startBossIntro } from './cutscene.js';
import { pause, start } from './round.js';
import { game } from './state.js';

const FADE_TIME = 700; // sama kuin style.css:n #fade
const ARRIVAL_REST = 4;
const LEAST_TIME = 45; // uudessa kentässä on aina vähintään näin paljon aikaa

let stage = null;

export function initTravel(gameStage) {
  stage = gameStage;
}

const unlockKey = (id) => `lumisota-loytyi-${id}`;
const isDebugging = () => location.hash === '#debug';
const isFound = ({ id, isSecret }) =>
  !isSecret || isDebugging() || store.getNumber(unlockKey(id), 0) === 1;

function enter(next) {
  loadLevel(next, stage);
  stage.warmUp();
  setLevelChoices(levels.filter(isFound), level.id);
  prepareMusic(level.id);
  if (level.boss)
    stopMusic(); // pomon musiikki alkaa esittelyklipistä
  else playMusic(level.id);
}

// Näyttää kentän alkuvalikossa
export function openLevel(next) {
  enter(next);
  game.status = 'menu';
  showMenuCast();
  showMenu({ title: 'Lumisota', lead: next.intro, button: 'Pelaa' });
}

// Pelaa-nappi. Uusi yritys alkaa kentästä, josta edellinen kierros alkoi.
export function play() {
  const isElsewhere = game.status === 'over' && game.homeLevel !== level;
  if (isElsewhere) enter(game.homeLevel);
  start();
}

// Pelaaja astui ovesta: ruutu himmenee, kenttä vaihtuu ja kierros jatkuu
export function travelTo(id) {
  game.status = 'travel';
  byId('fade').classList.add('on');
  setTimeout(() => arrive(findLevel(id)), FADE_TIME);
}

function arrive(next) {
  store.set(unlockKey(next.id), 1);
  enter(next);
  hud.hearts(player.hearts); // uuden kentän löytäminen palauttaa elämät
  game.status = 'play';
  game.wave = game.wavesWon;
  game.restTime = ARRIVAL_REST;
  game.timeLeft = Math.max(game.timeLeft, LEAST_TIME);
  if (!next.boss) {
    hud.wave(game.wave + 1, 0);
    hud.banner(next.name, next.arrival ?? next.intro);
  }
  if (next.hasBell) sound.bell();
  byId('fade').classList.remove('on');
  if (next.boss) {
    startBossIntro();
    return;
  }
  // Pelaaja saattoi painaa Esc-näppäintä tai vaihtaa ikkunaa siirtymän aikana
  if (!isMouseReady() || document.hidden) pause();
}
