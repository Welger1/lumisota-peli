// Tarttumakoukku: vetää pelaajan kohteeseen ja auttaa reunan yli katolle.
import { CFG } from '../config.js';
import { sound } from '../core/audio.js';
import { input } from '../core/input.js';
import { overlap } from '../core/physics.js';
import { aimRay, eyeHeight, look } from './aim.js';
import { player } from './player.js';

const HOOK = CFG.hook;
const STUCK_LIMIT = 0.45;
const LEDGE_LIFT = 0.5;
const OVER_SPEED = 6;

// Palauttaa true, kun koukku vetää pelaajaa. Silloin tavallinen liike on pois käytöstä.
export function updateHook(dt) {
  const { hook } = player;
  if (hook.cooldown > 0) hook.cooldown -= dt;
  const isNewPress = input.hook && !hook.wasHeld;
  if (isNewPress && !hook.on && hook.cooldown <= 0) attach();
  hook.wasHeld = input.hook;

  if (!hook.on) return false;
  if (!input.hook) {
    releaseHook();
    return false;
  }
  return pull(dt);
}

function attach() {
  const { hook } = player;
  const hit = aimRay(HOOK.range);
  if (!hit.box) {
    hook.cooldown = 0.2;
    return;
  }
  hook.x = player.x + look.x * hit.t;
  hook.y = eyeHeight() + look.y * hit.t;
  hook.z = player.z + look.z * hit.t;

  // Lähellä yläreunaa oleva osuma vie suoraan reunan päälle
  const top = hit.box.y1;
  hook.isLedge = top - hook.y < HOOK.ledgeHelp && top > player.y + 0.6;
  hook.targetX = hook.x;
  hook.targetZ = hook.z;
  hook.targetY = hook.isLedge ? top + LEDGE_LIFT : Math.max(0, hook.y - 1);

  const flat = Math.hypot(look.x, look.z) || 1;
  hook.overX = look.x / flat;
  hook.overZ = look.z / flat;

  hook.on = true;
  hook.stuckTime = 0;
  hook.closest = Infinity;
  player.grounded = false;
  sound.hook();
}

export function releaseHook() {
  player.hook.on = false;
  player.hook.cooldown = HOOK.cooldown;
}

function pull(dt) {
  const { hook } = player;
  const dx = hook.targetX - player.x;
  const dy = hook.targetY - player.y;
  const dz = hook.targetZ - player.z;
  const side = Math.hypot(dx, dz);
  const distance = Math.hypot(side, dy) || 1;

  if (distance < hook.closest - 0.05) {
    hook.closest = distance;
    hook.stuckTime = 0;
  } else {
    hook.stuckTime += dt;
  }

  if (hook.isLedge && dy < 0.45 && side < 1.3) {
    climbOver(hook);
    releaseHook();
    return false;
  }
  if (!hook.isLedge && distance < 1.1) {
    player.vx *= 0.4;
    player.vy = Math.max(player.vy, 6);
    player.vz *= 0.4;
    releaseHook();
    return false;
  }
  if (hook.stuckTime > STUCK_LIMIT) {
    player.vy = Math.max(player.vy, 5);
    releaseHook();
    return false;
  }

  const ease = Math.min(1, (HOOK.accel * dt) / HOOK.speed);
  player.vx += ((dx / distance) * HOOK.speed - player.vx) * ease;
  player.vy += ((dy / distance) * HOOK.speed - player.vy) * ease;
  player.vz += ((dz / distance) * HOOK.speed - player.vz) * ease;
  return true;
}

// Ponnahdus reunan yli. Matalan katon alla, kuten parvekkeella, mennään matalana, ettei pää osu.
function climbOver(hook) {
  const { radius, height } = CFG.player;
  const top = hook.targetY - LEDGE_LIFT;
  const insideX = player.x + hook.overX * 0.9;
  const insideZ = player.z + hook.overZ * 0.9;
  const hasHeadroom = !overlap(insideX, top + 0.6, insideZ, radius, height);
  if (!hasHeadroom) {
    const lowered = Math.min(player.y, top + 0.05);
    player.stepLift += player.y - lowered;
    player.y = lowered;
  }
  player.vx = hook.overX * OVER_SPEED;
  player.vy = hasHeadroom ? 5 : 2.2;
  player.vz = hook.overZ * OVER_SPEED;
}
