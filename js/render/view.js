// Kamera: valikon hidas kuvakulma ja pelaajan silmät.
import { CFG } from '../config.js';
import { input } from '../core/input.js';
import { aimRay, eyeHeight } from '../entities/aim.js';
import { player } from '../entities/player.js';
import { poseWeapon, showWeapon } from '../entities/weapon-model.js';
import { moveCutsceneCamera } from '../game/cutscene.js';
import { game } from '../game/state.js';
import { weapon } from '../entities/weapon.js';
import { level } from '../levels/active.js';
import { hud } from '../ui/hud.js';
import { updateRope } from './rope.js';

const MENU_FOV = 62;
const PLAY_FOV = 78;
// Käyttäjä voi pyytää laitteensa asetuksista vähemmän liikettä
const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let currentFov = 0;

export function updateView({ camera, world }, dt, seconds) {
  world.setTime(seconds);
  if (game.status === 'cutscene') {
    showWeapon(false);
    updateRope(camera, player.hook, false);
    moveCutsceneCamera(camera);
    return;
  }
  const isInGame = ['play', 'count', 'pause', 'travel'].includes(game.status);
  showWeapon(isInGame);
  if (isInGame) followPlayer(camera, dt, seconds);
  else showMenuView(camera, dt, seconds);
  updateRope(camera, player.hook, isInGame);
}

function showMenuView(camera, dt, seconds) {
  const { position, target } = level.menuCamera;
  const swing = isCalm ? 0 : Math.sin(seconds * 0.12);
  camera.position.set(position.x + swing * position.sway, position.y, position.z);
  camera.lookAt(target.x + swing * target.sway, target.y, target.z);
  easeFov(camera, MENU_FOV, dt);
}

function followPlayer(camera, dt, seconds) {
  const speed = Math.hypot(player.vx, player.vz);
  const isWalking = player.grounded && !isCalm;
  const bob = isWalking ? Math.sin(player.walked * 2.4) * Math.min(1, speed / 8) : 0;

  game.shake = Math.max(0, game.shake - dt * 3);
  const shake = isCalm ? 0 : game.shake * 0.03;
  const tilt = Math.sin(seconds * 61) * shake;
  const roll = Math.sin(seconds * 47) * shake;
  camera.position.set(player.x, eyeHeight() + player.stepLift + bob * 0.035, player.z);
  camera.rotation.set(input.pitch + tilt, input.yaw, roll, 'YXZ');

  const speedBoost = isCalm ? 0 : Math.min(12, Math.max(0, speed - 8) * 0.8);
  easeFov(camera, PLAY_FOV + speedBoost, dt);

  const { hook } = player;
  const { yaw, pitch } = input;
  poseWeapon(dt, { yaw, pitch, bob, isHooking: hook.on, isCalm });
  const isHookReady = hook.cooldown <= 0;
  const canReach = Boolean(aimRay(CFG.hook.range).box);
  hud.aim(canReach && isHookReady, isHookReady && !hook.on);
  hud.weapon(weapon.next ?? weapon.kind);
}

function easeFov(camera, wanted, dt) {
  const next = currentFov ? currentFov + (wanted - currentFov) * Math.min(1, dt * 6) : wanted;
  if (Math.abs(next - currentFov) <= 0.02) return;
  currentFov = next;
  camera.fov = next;
  camera.updateProjectionMatrix();
}
