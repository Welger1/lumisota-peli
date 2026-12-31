// Käynnistys: kokoaa pelin osat yhteen ja pyörittää pääsilmukkaa.
import { sound, toggleMute } from './core/audio.js';
import { hasFailed, reportError, trace, watchErrors } from './core/errors.js';
import { input, initInput } from './core/input.js';
import { clamp } from './core/math.js';
import { boss } from './entities/boss/boss.js';
import { initShockwave } from './entities/boss/shockwave.js';
import { initChest } from './entities/chest.js';
import { initDoors, openDoors } from './entities/doors.js';
import { enemies, initEnemies } from './entities/enemies.js';
import { hangingItems } from './entities/hanging.js';
import { initHatch, takeKey } from './entities/hatch.js';
import { initParticles } from './entities/particles.js';
import { initPickups, pickups } from './entities/pickups.js';
import { player } from './entities/player.js';
import { initSnowballs } from './entities/snowballs.js';
import { selectWeapon, unlockBow } from './entities/weapon.js';
import { initWarnings } from './entities/warnings.js';
import { initWeaponModel } from './entities/weapon-model.js';
import { skipCutscene } from './game/cutscene.js';
import { finish, pause } from './game/round.js';
import { game, isActive } from './game/state.js';
import { unlockLevels } from './game/story.js';
import { choose, initTravel, openStory, play, restartStory, travelTo } from './game/travel.js';
import { updateGame } from './game/update.js';
import { initRope } from './render/rope.js';
import { createStage } from './render/stage.js';
import { updateView } from './render/view.js';
import { initDebugPanel, updateDebugPanel } from './ui/debug-panel.js';
import { byId } from './ui/dom.js';
import { hud } from './ui/hud.js';
import { initMenu, showNote } from './ui/menu.js';

const LONGEST_STEP = 0.05; // pitkän katkon jälkeen peli ei hyppää eteenpäin
const canvas = byId('game');

watchErrors();
const stage = tryCreateStage();
if (stage) startGame();

function tryCreateStage() {
  try {
    return createStage(canvas);
  } catch {
    byId('play').textContent = 'Ei käynnisty';
    showNote(
      'Selain ei saanut 3D-grafiikkaa käyttöön. ' +
        'Kokeile toista selainta tai laita laitteistokiihdytys päälle.',
    );
    return null;
  }
}

function startGame() {
  initEntities();
  initControls();
  initTravel(stage);
  openStory();
  initDebugPanel({
    game,
    player,
    input,
    enemies,
    pickups,
    stage,
    updateGame,
    start: play,
    openDoors,
    takeKey,
    sound,
    travelTo,
    boss,
    hangingItems,
    selectWeapon,
    unlockBow,
    unlockLevels,
    choose,
    pause,
    finish,
  });
  requestAnimationFrame((now) => {
    lastFrame = now;
    onFrame(now);
  });
}

function initEntities() {
  const { scene, camera } = stage;
  hud.init();
  initEnemies(scene);
  initPickups(scene);
  initSnowballs(scene);
  initParticles(scene);
  initWarnings(scene);
  initWeaponModel(camera);
  initRope(scene);
  initDoors(scene);
  initHatch(scene);
  initChest(scene);
  initShockwave(scene);
}

function initControls() {
  initMenu({ onStart: play, onLevel: choose, onRestart: restartStory });
  initInput(canvas, {
    isActive,
    onPause: pause,
    onSkip: skipCutscene,
    onStart: play,
    onMute: () => showNote(toggleMute() ? 'Äänet pois' : ''),
    onUnlockedMode() {
      showNote('Selain ei lukinnut hiirtä. Käänny siirtämällä hiiri ruudun reunaan.');
    },
  });
  addEventListener('resize', stage.resize);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    pause();
    showNote('Näytönohjain katkaisi yhteyden. Lataa sivu uudelleen.');
  });
  if (matchMedia('(hover: none) and (pointer: coarse)').matches) {
    showNote('Peli tarvitsee näppäimistön ja hiiren. Avaa se tietokoneella.');
  }
}

let lastFrame = 0;

function onFrame(now) {
  const frameSeconds = (now - lastFrame) / 1000;
  const dt = clamp(frameSeconds, 0, LONGEST_STEP);
  lastFrame = now;
  try {
    updateGame(dt);
    trace.step = 'kamera';
    updateView(stage, dt, now / 1000);
    trace.step = 'piirto';
    stage.render(frameSeconds);
    updateDebugPanel(frameSeconds);
  } catch (error) {
    reportError(error);
  }
  if (!hasFailed()) requestAnimationFrame(onFrame);
}
