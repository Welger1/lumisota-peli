// Pomon esittelyklippi. Jokaisella otoksella on kesto, kamera-ajo ja pomon asento.
import * as THREE from 'three';
import { sound } from '../core/audio.js';
import { restartMusic } from '../core/music.js';
import { level } from '../levels/active.js';
import { isMouseReady } from '../core/input.js';
import {
  actBoss,
  boss,
  BOSS_NAME,
  breakShell,
  resetBoss,
  startBossFight,
} from '../entities/boss/boss.js';
import { burst, updateParticles } from '../entities/particles.js';
import { hud } from '../ui/hud.js';
import { beginBossFight } from './boss-fight.js';
import { pause } from './round.js';
import { game } from './state.js';

const SKIP_DELAY = 0.6; // ovesta tulon painallus ei ohita klippiä vahingossa

// from ja to: kameran paikka alussa ja lopussa. lookFrom ja lookTo: mihin se katsoo.
const SHOTS = [
  {
    // Hidas ajo hallin poikki kohti valtaistuinta
    seconds: 3.6,
    from: [0, 1.5, 24],
    to: [0, 2.6, 6],
    lookFrom: [0, 3, -8],
    lookTo: [0, 5.6, -24],
    fov: [66, 56],
    pose: 'frozen',
    isAwake: false,
    cues: [
      { at: 0.4, run: () => sound.heartbeat() },
      { at: 1.7, run: () => sound.heartbeat() },
      { at: 2.8, run: () => sound.heartbeat() },
    ],
  },
  {
    // Lähikuva: jää natisee ja silmät syttyvät
    seconds: 3,
    from: [2.4, 8.4, -14.6],
    to: [0.9, 9, -17.4],
    lookFrom: [0.3, 8.3, -22.4],
    lookTo: [0.05, 9.1, -23],
    fov: [46, 40],
    pose: 'frozen',
    isAwake: false,
    cues: [
      { at: 0.7, run: () => crack(-1.4) },
      { at: 1.3, run: () => crack(1.2) },
      { at: 1.7, run: (shot) => wake(shot) },
      { at: 2.3, run: () => crack(0) },
    ],
  },
  {
    // Jää räjähtää, Kalma nousee ja karjuu
    seconds: 3.8,
    from: [-4.4, 4.4, -14.6],
    to: [-3, 3.4, -11.6],
    lookFrom: [0, 6.8, -23],
    lookTo: [-0.6, 6.6, -24],
    fov: [66, 72],
    pose: 'stand',
    isAwake: true,
    cues: [
      { at: 0.05, run: () => shatter() },
      { at: 0.8, run: (shot) => roar(shot) },
      { at: 1.1, run: () => showTitle() },
    ],
  },
];

const from = new THREE.Vector3();
const to = new THREE.Vector3();
let shots = [];
let index = 0;
let time = 0;
let total = 0;
let shake = 0;

function crack(side) {
  sound.creak();
  shake = 0.35;
  burst(boss.x + side, 8.6, boss.z + 3.4, 14, 3, 0.12);
}

function wake(shot) {
  shot.isAwake = true;
  shot.pose = 'awake';
  sound.roar(0.25);
}

function shatter() {
  breakShell();
  shake = 1;
}

function roar(shot) {
  shot.pose = 'roar';
  sound.roar(1);
  shake = 1.2;
}

function showTitle() {
  sound.title();
  hud.titleCard(BOSS_NAME, 'Kellarin routakuningas');
}

export function startBossIntro() {
  restartMusic(level.id);
  resetBoss();
  shots = SHOTS.map((shot) => ({ ...shot, cues: [...shot.cues] }));
  index = 0;
  time = 0;
  total = 0;
  shake = 0;
  game.status = 'cutscene';
  hud.cinema(true);
}

export function updateCutscene(dt) {
  const shot = shots[index];
  time += dt;
  total += dt;
  shake = Math.max(0, shake - dt * 0.7);
  while (shot.cues.length && time >= shot.cues[0].at) shot.cues.shift().run(shot);
  actBoss(shot.pose, dt, { isAwake: shot.isAwake, speed: shot.pose === 'awake' ? 2.5 : 5 });
  updateParticles(dt, 0, 50, 0);
  if (time < shot.seconds) return;
  time = 0;
  index += 1;
  if (index === shots.length) endCutscene();
}

function endCutscene() {
  index = shots.length - 1;
  hud.cinema(false);
  hud.titleCard('', '');
  startBossFight();
  beginBossFight();
  game.status = 'play';
  hud.banner('Kaada Kalma', 'Hyppää iskuaallon yli ja ammu paljasta sydäntä');
  if (!isMouseReady() || document.hidden) pause();
}

// Palauttaa true, jos klippi oli käynnissä
export function skipCutscene() {
  if (game.status !== 'cutscene') return false;
  if (total > SKIP_DELAY) {
    restartMusic(level.id, true);
    endCutscene();
  }
  return true;
}

const smooth = (share) => share * share * (3 - 2 * share);

export function moveCutsceneCamera(camera) {
  const shot = shots[index];
  const share = smooth(Math.min(1, time / shot.seconds));
  camera.position.set(...shot.from).lerp(to.set(...shot.to), share);
  from.set(...shot.lookFrom).lerp(to.set(...shot.lookTo), share);
  camera.lookAt(from);
  camera.rotation.z += Math.sin(total * 43) * shake * 0.018;
  camera.position.y += Math.sin(total * 57) * shake * 0.06;
  const [startFov, endFov] = shot.fov;
  camera.fov = startFov + (endFov - startFov) * share;
  camera.updateProjectionMatrix();
}
