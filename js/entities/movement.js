// Pelaajan liike: kävely, hyppy, portaat ja törmäykset.
import { CFG } from '../config.js';
import { sound } from '../core/audio.js';
import { input } from '../core/input.js';
import { clamp } from '../core/math.js';
import { overlap } from '../core/physics.js';
import { level } from '../levels/active.js';
import { updateLook } from './aim.js';
import { updateHook } from './hook.js';
import { player } from './player.js';

const BODY = CFG.player;
const GAP = 0.001; // pieni rako, jotta pelaaja ei jää kiinni pintaan
const STEPS_PER_SECOND = 110; // liike lasketaan pienissä osissa, jotta seinien läpi ei mennä
const MAX_FALL = 40;
const HARD_LANDING = 9;
const COYOTE_TIME = 0.1;
const STRIDE = 2.6; // askelväli metreinä

const collide = (x, y, z) => overlap(x, y, z, BODY.radius, BODY.height);
const collideHere = () => collide(player.x, player.y, player.z);

export function updatePlayer(dt) {
  updateLook();
  const steps = Math.max(1, Math.ceil(dt * STEPS_PER_SECOND));
  for (let i = 0; i < steps; i++) moveStep(dt / steps);
  player.stepLift *= Math.exp(-14 * dt);
  if (player.safe > 0) player.safe -= dt;
  if (player.grounded) countSteps(dt);
}

function countSteps(dt) {
  const before = Math.floor(player.walked / STRIDE);
  player.walked += Math.hypot(player.vx, player.vz) * dt;
  if (Math.floor(player.walked / STRIDE) !== before) sound.step();
}

function moveStep(dt) {
  const isPulled = updateHook(dt);
  if (!isPulled) {
    steer(dt);
    jump(dt);
    player.vy = Math.max(-MAX_FALL, player.vy - BODY.gravity * dt);
  }
  moveSideways('x', player.vx * dt);
  moveSideways('z', player.vz * dt);
  moveVertically(player.vy * dt);
  player.x = clamp(player.x, -level.edge, level.edge);
  player.z = clamp(player.z, -level.edge, level.edge);
}

// Kiihdyttää kohti suuntaa, johon näppäimet ja katse osoittavat
function steer(dt) {
  const length = Math.hypot(input.x, input.z);
  const isCoasting = !player.grounded && length === 0;
  if (isCoasting) return; // ilmassa vauhti säilyy, jotta koukun heilautus tuntuu hyvältä

  const shrink = Math.max(1, length); // vinottain ei pääse kovempaa
  const inputX = input.x / shrink;
  const inputZ = input.z / shrink;
  const sin = Math.sin(input.yaw);
  const cos = Math.cos(input.yaw);
  const speed = input.run ? BODY.run : BODY.walk;
  const wantedX = (inputX * cos + inputZ * sin) * speed;
  const wantedZ = (inputZ * cos - inputX * sin) * speed;

  const maxChange = (player.grounded ? BODY.accel : BODY.airAccel) * dt;
  const changeX = wantedX - player.vx;
  const changeZ = wantedZ - player.vz;
  const change = Math.hypot(changeX, changeZ);
  if (change > maxChange) {
    player.vx += (changeX / change) * maxChange;
    player.vz += (changeZ / change) * maxChange;
  } else {
    player.vx = wantedX;
    player.vz = wantedZ;
  }
}

function jump(dt) {
  player.coyote = player.grounded ? COYOTE_TIME : player.coyote - dt;
  if (input.jump <= 0 || player.coyote <= 0) return;
  player.vy = BODY.jump;
  player.grounded = false;
  player.coyote = 0;
  input.jump = 0;
  sound.jump();
}

// axis on 'x' tai 'z'
function moveSideways(axis, distance) {
  if (!distance) return;
  player[axis] += distance;
  let wall = collideHere();
  if (!wall || climbStep(wall)) return;

  // Työnnetään pelaaja ulos seinästä. Vierekkäisiä seiniä voi olla monta.
  for (let i = 0; wall && i < 4; i++) {
    const isForward = distance > 0;
    const side = isForward
      ? wall[`${axis}0`] - BODY.radius - GAP
      : wall[`${axis}1`] + BODY.radius + GAP;
    player[axis] = side;
    wall = collideHere();
  }
  player[`v${axis}`] = 0;
}

// Matalan reunan yli noustaan automaattisesti
function climbStep(wall) {
  const rise = wall.y1 - player.y;
  const canClimb = player.grounded || player.hook.on;
  if (!canClimb || rise <= 0 || rise > BODY.step) return false;
  if (collide(player.x, wall.y1 + GAP, player.z)) return false;
  player.y = wall.y1 + GAP;
  player.stepLift -= rise;
  return true;
}

function moveVertically(distance) {
  const wasGrounded = player.grounded;
  player.y += distance;
  player.grounded = false;
  const box = collideHere();
  if (!box) {
    if (wasGrounded && player.vy <= 0 && !player.hook.on) stepDown();
    return;
  }
  if (distance <= 0) {
    if (player.vy < -HARD_LANDING) sound.land();
    player.y = box.y1 + GAP;
    player.grounded = true;
  } else {
    player.y = box.y0 - BODY.height - GAP;
  }
  player.vy = 0;
}

// Portaita alas ilman pomppimista
function stepDown() {
  const floor = collide(player.x, player.y - BODY.step, player.z);
  if (!floor || floor.y1 > player.y) return;
  if (collide(player.x, floor.y1 + GAP, player.z)) return;
  player.stepLift += player.y - floor.y1;
  player.y = floor.y1 + GAP;
  player.vy = 0;
  player.grounded = true;
}
