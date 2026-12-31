// Kentän vaihtaminen: tarina, vapaa valinta valikosta, ovet ja uuden yrityksen alku.
import { CFG } from '../config.js';
import { sound } from '../core/audio.js';
import { playMusic, prepareMusic, stopMusic } from '../core/music.js';
import { isMouseReady } from '../core/input.js';
import { showMenuCast } from '../entities/enemies.js';
import { player } from '../entities/player.js';
import { level } from '../levels/active.js';
import { findLevel, levels } from '../levels/index.js';
import { byId } from '../ui/dom.js';
import { hud } from '../ui/hud.js';
import { setLevelChoices, setStages, showMenu } from '../ui/menu.js';
import { loadLevel } from './load-level.js';
import { startBossIntro } from './cutscene.js';
import { pause, showVictory, start } from './round.js';
import { game } from './state.js';
import {
  isCompleted,
  resetStory,
  saveProgress,
  storyLevel,
  storyPosition,
  storyScore,
} from './story.js';

const FADE_TIME = 700; // sama kuin style.css:n #fade
const ARRIVAL_REST = 4;
const LEAST_TIME = 45; // vapaassa pelissä uudessa kentässä on vähintään näin paljon aikaa
const STORY = { id: 'tarina', name: 'Seikkailu alusta loppuun' };

let stage = null;

export function initTravel(gameStage) {
  stage = gameStage;
}

// Kentän saa valita vapaasti, kun peli on läpäisty
const canChoose = () => isCompleted() || location.hash === '#debug';

function enter(next) {
  loadLevel(next, stage);
  stage.warmUp();
  updateMenuChoices();
  prepareMusic(level.id);
  if (level.boss)
    stopMusic(); // pomon musiikki alkaa esittelyklipistä
  else playMusic(level.id);
}

function updateMenuChoices() {
  setLevelChoices(canChoose() ? [STORY, ...levels] : [], game.isStory ? STORY.id : level.id);
  setStages(levels, game.isStory ? storyPosition() : null, isCompleted());
}

// Valikosta valittiin tarina tai yksittäinen kenttä
export function choose(id) {
  if (id === STORY.id) openStory();
  else openLevel(findLevel(id));
}

export function openStory() {
  Object.assign(game, { isStory: true, startScore: storyScore() });
  const position = storyPosition();
  openMenu(storyLevel(), position > 0 ? 'Jatka seikkailua' : 'Aloita seikkailu');
}

export function restartStory() {
  resetStory();
  openStory();
}

// Vapaa peli: aallot jatkuvat niin kauan kuin aikaa ja sydämiä riittää
export function openLevel(next) {
  Object.assign(game, { isStory: false, startScore: 0 });
  openMenu(next, 'Pelaa');
}

function openMenu(next, button) {
  enter(next);
  game.status = 'menu';
  showMenuCast();
  showMenu({ title: 'Lumisota', lead: next.intro, button });
}

// Pelaa-nappi. Tarinassa uusi yritys alkaa samasta kentästä ja vapaassa pelissä
// kentästä, josta kierros alkoi.
export function play() {
  const isElsewhere = game.status === 'over' && game.homeLevel !== level;
  if (isElsewhere) enter(game.homeLevel);
  start();
}

// Pelaaja astui ovesta tai luukusta
export function leaveLevel() {
  if (level.exit.isEnding) fadeTo(celebrate);
  else travelTo(level.exit.to);
}

export function travelTo(id) {
  fadeTo(() => arrive(findLevel(id)));
}

function fadeTo(action) {
  game.status = 'travel';
  byId('fade').classList.add('on');
  setTimeout(() => {
    action();
    byId('fade').classList.remove('on');
  }, FADE_TIME);
}

// Kenttä vaihtuu ja kierros jatkuu. Uusi kenttä palauttaa elämät.
function arrive(next) {
  if (game.isStory) saveProgress(next, game.score);
  enter(next);
  hud.hearts(player.hearts);
  hud.key(false);
  game.status = 'play';
  game.isCleared = false;
  game.restTime = ARRIVAL_REST;
  if (game.isStory) beginStoryLevel(next);
  else continueRound();
  if (next.hasBell) sound.bell();
  if (next.boss) {
    startBossIntro();
    return;
  }
  hud.time(game.timeLeft);
  hud.wave(game.wave + 1, 0, game.isStory ? next.exit.afterWave : null);
  hud.banner(next.name, next.arrival ?? next.intro);
  // Pelaaja saattoi painaa Esc-näppäintä tai vaihtaa ikkunaa siirtymän aikana
  if (!isMouseReady() || document.hidden) pause();
}

function beginStoryLevel(next) {
  game.homeLevel = next;
  game.startScore = game.score;
  game.wave = 0;
  game.wavesWon = 0;
  game.wavesBefore = 0;
  game.timeLeft = CFG.round.seconds;
}

function continueRound() {
  game.wave = game.wavesWon;
  game.wavesBefore = game.wavesWon;
  game.timeLeft = Math.max(game.timeLeft, LEAST_TIME);
}

// Peli on läpäisty: takaisin ulos, ja valikosta voi nyt valita minkä tahansa kentän
function celebrate() {
  enter(findLevel(level.exit.to));
  if (game.isStory) setStages(levels, levels.length, true);
  showVictory();
  if (game.isStory) Object.assign(game, { homeLevel: levels[0], startScore: 0 });
}
