// Kentän ovet toiseen kenttään. Ne aukeavat, kun riittävän monta aaltoa on voitettu.
// Kentän tiedoissa: exit: { to, afterWave, news, x, y, z, width, height }
import * as THREE from 'three';
import { sound } from '../core/audio.js';
import { addBox, cube, paint } from '../core/shapes.js';
import { level } from '../levels/active.js';
import { player } from './player.js';

const OPENING_TIME = 1.6;
const BEAM_COLOR = 0xffc860;

const root = new THREE.Group();
const panels = [];
let beam;
let isOpen = false;
let opened = 0; // 0 = kiinni, 1 = auki

export function initDoors(scene) {
  const wood = paint(0x6a4428, 0.12);
  const plank = paint(0x54351f, 0.1);
  const iron = paint(0x2f3240, 0.1);
  const gold = paint(0xe8b64c, 0.4);
  for (const side of [-1, 1]) {
    // Yksikön kokoinen ovi, joka venytetään kentän mittoihin
    const panel = new THREE.Group();
    addBox(panel, wood, 0, 0.5, 0, 1, 1, 0.12);
    for (const x of [-0.25, 0.05, 0.3]) addBox(panel, plank, x, 0.5, 0.01, 0.03, 1, 0.13);
    for (const y of [0.16, 0.5, 0.84]) addBox(panel, iron, 0, y, 0.02, 1, 0.045, 0.14);
    addBox(panel, gold, -side * 0.36, 0.46, 0.09, 0.09, 0.1, 0.08);
    panels.push({ side, panel });
    root.add(panel);
  }
  const light = new THREE.MeshBasicMaterial({
    color: BEAM_COLOR,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    fog: false,
  });
  beam = new THREE.Mesh(cube, light);
  beam.scale.set(0.8, 40, 0.8);
  root.add(beam);
  root.visible = false;
  scene.add(root);
}

// Luukut hoitaa hatch.js
const doorOf = () => (level.exit?.kind === 'hatch' ? null : level.exit);

// Asettaa ovet uuden kentän paikalleen
export function placeDoors() {
  const exit = doorOf();
  root.visible = Boolean(exit);
  if (exit) {
    root.position.set(exit.x, exit.y, exit.z);
    root.rotation.y = exit.yaw ?? 0;
  }
  closeDoors();
}

export function closeDoors() {
  isOpen = false;
  opened = 0;
  pose();
}

export function openDoors() {
  if (!doorOf() || isOpen) return;
  isOpen = true;
  sound.doors();
}

// Palauttaa ilmoituksen, jos tämän aallon voittaminen avasi ovet
export function openDoorsAfter(wave) {
  const exit = doorOf();
  if (!exit?.afterWave || isOpen || wave < exit.afterWave) return null;
  openDoors();
  return exit.news;
}

function pose() {
  const exit = doorOf();
  beam.visible = isOpen;
  if (!exit) return;
  beam.position.set(0, 20, 0.6);
  for (const { side, panel } of panels) {
    const half = exit.width / 2;
    panel.scale.set(half, exit.height, 1);
    panel.position.x = side * (half / 2 + opened * half * 0.96); // ovet liukuvat sivuille
  }
}

// Palauttaa true, kun pelaaja astuu avoimesta ovesta
export function updateDoors(dt) {
  if (!isOpen) return false;
  if (opened < 1) {
    opened = Math.min(1, opened + dt / OPENING_TIME);
    pose();
  }
  const { x, y, z } = level.exit;
  const distance = Math.hypot(player.x - x, player.z - z);
  return opened === 1 && distance < 1.3 && Math.abs(player.y - y) < 1.5;
}
