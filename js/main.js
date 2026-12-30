// Käynnistys: kokoaa pelin osat yhteen ja pyörittää pääsilmukkaa.
import { toggleMute } from './core/audio.js';
import { hasFailed, reportError, trace, watchErrors } from './core/errors.js';
import { input, initInput } from './core/input.js';
import { clamp } from './core/math.js';
import { enemies, initEnemies, showMenuCast } from './entities/enemies.js';
import { initParticles } from './entities/particles.js';
import { initPickups, pickups } from './entities/pickups.js';
import { player } from './entities/player.js';
import { initSnowballs } from './entities/snowballs.js';
import { initWarnings } from './entities/warnings.js';
import { initWeaponModel } from './entities/weapon-model.js';
import { loadLevel } from './game/load-level.js';
import { finish, pause, start } from './game/round.js';
import { game, isActive } from './game/state.js';
import { updateGame } from './game/update.js';
import { levels } from './levels/index.js';
import { initRope } from './render/rope.js';
import { createStage } from './render/stage.js';
import { updateView } from './render/view.js';
import { initDebugPanel, updateDebugPanel } from './ui/debug-panel.js';
import { byId } from './ui/dom.js';
import { hud } from './ui/hud.js';
import { initMenu, showMenu, showNote } from './ui/menu.js';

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
  openLevel(levels[0]);
  stage.warmUp();
  initDebugPanel({
    game,
    player,
    input,
    enemies,
    pickups,
    stage,
    updateGame,
    start,
    pause,
    finish,
  });
  showMenu({
    title: 'Lumisota',
    lead:
      'Lumiukot ovat vallanneet torin. Hajota ne aalto kerrallaan ja ansaitse lisäaikaa. ' +
      'Hae katoilta glögiä ja jättipalloja.',
    button: 'Pelaa',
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
}

function initControls() {
  initMenu({ levels, onStart: start, onLevel: openLevel });
  initInput(canvas, {
    isActive,
    onPause: pause,
    onStart: start,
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

function openLevel(level) {
  loadLevel(level, stage);
  showMenuCast();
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
