// Pelaajan liike, törmäykset ja tarttumakoukku.
import { CFG } from './config.js';
import { input } from './input.js';
import { overlap, raycast } from './physics.js';
import { playerStart } from './world.js';
import { sound } from './audio.js';

const P = CFG.player, H = CFG.hook, LIMIT = 39.5;
export const player = {
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, grounded: true, coyote: 0, stepLift: 0, walked: 0, hearts: 0, safe: 0,
  hook: { on: false, x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, ix: 0, iz: 0, ledge: false, wait: 0, stuck: 0, best: 0, held: false },
};
export const look = { x: 0, y: 0, z: -1 };

export function resetPlayer() {
  Object.assign(player, playerStart, { vx: 0, vy: 0, vz: 0, grounded: true, coyote: 0, stepLift: 0, walked: 0, hearts: CFG.round.hearts, safe: 0 });
  Object.assign(player.hook, { on: false, wait: 0, held: false });
  input.yaw = 0; input.pitch = 0.08;
}

export function updateLook() {
  const c = Math.cos(input.pitch);
  look.x = -Math.sin(input.yaw) * c; look.y = Math.sin(input.pitch); look.z = -Math.cos(input.yaw) * c;
}

const free = (x, y, z) => !overlap(x, y, z, P.radius, P.height);

function moveSide(axis, d) {
  if (!d) return;
  player[axis] += d;
  let b = overlap(player.x, player.y, player.z, P.radius, P.height);
  if (!b) return;
  // Matalan reunan yli noustaan automaattisesti
  const rise = b.y1 - player.y;
  if (rise <= P.step && rise > 0 && (player.grounded || player.hook.on) && free(player.x, b.y1 + 0.001, player.z)) {
    player.y = b.y1 + 0.001; player.stepLift -= rise; return;
  }
  for (let i = 0; b && i < 4; i++) {
    player[axis] = d > 0 ? b[axis + '0'] - P.radius - 0.001 : b[axis + '1'] + P.radius + 0.001;
    b = overlap(player.x, player.y, player.z, P.radius, P.height);
  }
  player[axis === 'x' ? 'vx' : 'vz'] = 0;
}

function moveUp(d) {
  const was = player.grounded;
  player.y += d; player.grounded = false;
  const b = overlap(player.x, player.y, player.z, P.radius, P.height);
  if (b) {
    if (d <= 0) {
      if (player.vy < -9) sound.land();
      player.y = b.y1 + 0.001; player.grounded = true;
    } else player.y = b.y0 - P.height - 0.001;
    player.vy = 0;
  } else if (was && player.vy <= 0 && !player.hook.on) {
    // Portaita alas ilman pomppimista
    const s = overlap(player.x, player.y - P.step, player.z, P.radius, P.height);
    if (s && s.y1 <= player.y && free(player.x, s.y1 + 0.001, player.z)) {
      player.stepLift += player.y - s.y1; player.y = s.y1 + 0.001; player.vy = 0; player.grounded = true;
    }
  }
}

function startHook() {
  const h = player.hook, r = raycast(player.x, player.y + P.eye, player.z, look.x, look.y, look.z, H.range);
  if (!r.box) { h.wait = 0.2; return; }
  h.x = player.x + look.x * r.t; h.y = player.y + P.eye + look.y * r.t; h.z = player.z + look.z * r.t;
  h.ledge = r.box.y1 - h.y < H.ledgeHelp && r.box.y1 > player.y + 0.6;
  h.tx = h.x; h.tz = h.z; h.ty = h.ledge ? r.box.y1 + 0.5 : Math.max(0, h.y - 1);
  const flat = Math.hypot(look.x, look.z) || 1; h.ix = look.x / flat; h.iz = look.z / flat; // suunta reunan yli
  h.on = true; h.stuck = 0; h.best = 1e9; player.grounded = false; sound.hook();
}
function endHook() { player.hook.on = false; player.hook.wait = H.cooldown; }

function updateHook(dt) {
  const h = player.hook;
  if (h.wait > 0) h.wait -= dt;
  if (input.hook && !h.held && !h.on && h.wait <= 0) startHook();
  h.held = input.hook;
  if (!h.on) return false;
  if (!input.hook) { endHook(); return false; }
  const dx = h.tx - player.x, dy = h.ty - player.y, dz = h.tz - player.z, side = Math.hypot(dx, dz), d = Math.hypot(side, dy) || 1;
  if (d < h.best - 0.05) { h.best = d; h.stuck = 0; } else h.stuck += dt;
  if (h.ledge ? dy < 0.45 && side < 1.3 : d < 1.1) {
    if (h.ledge) { player.vy = 5; player.vx = h.ix * 6; player.vz = h.iz * 6; } // reunan yli
    else { player.vy = Math.max(player.vy, 6); player.vx *= 0.4; player.vz *= 0.4; }
    endHook(); return false;
  }
  if (h.stuck > 0.45) { player.vy = Math.max(player.vy, 5); endHook(); return false; }
  const k = Math.min(1, H.accel * dt / H.speed);
  player.vx += (dx / d * H.speed - player.vx) * k;
  player.vy += (dy / d * H.speed - player.vy) * k;
  player.vz += (dz / d * H.speed - player.vz) * k;
  return true;
}

function step(dt) {
  const pulling = updateHook(dt);
  if (!pulling) {
    let ix = input.x, iz = input.z; const l = Math.hypot(ix, iz);
    if (l > 1) { ix /= l; iz /= l; }
    const s = Math.sin(input.yaw), c = Math.cos(input.yaw), top = input.run ? P.run : P.walk;
    const wx = (ix * c + iz * s) * top, wz = (iz * c - ix * s) * top;
    // Ilmassa vauhti säilyy, jotta koukun heilautus tuntuu hyvältä
    if (player.grounded || l > 0) {
      const a = (player.grounded ? P.accel : P.airAccel) * dt, ax = wx - player.vx, az = wz - player.vz, n = Math.hypot(ax, az);
      if (n > a) { player.vx += ax / n * a; player.vz += az / n * a; } else { player.vx = wx; player.vz = wz; }
    }
    player.coyote = player.grounded ? 0.1 : player.coyote - dt;
    if (input.jump > 0 && player.coyote > 0) { player.vy = P.jump; player.grounded = false; player.coyote = 0; input.jump = 0; sound.jump(); }
    player.vy = Math.max(-40, player.vy - P.gravity * dt);
  }
  moveSide('x', player.vx * dt); moveSide('z', player.vz * dt); moveUp(player.vy * dt);
  player.x = Math.max(-LIMIT, Math.min(LIMIT, player.x)); player.z = Math.max(-LIMIT, Math.min(LIMIT, player.z));
}

export function updatePlayer(dt) {
  updateLook();
  const n = Math.max(1, Math.ceil(dt * 110)), h = dt / n;
  for (let i = 0; i < n; i++) step(h);
  player.stepLift *= Math.exp(-14 * dt);
  if (player.safe > 0) player.safe -= dt;
  if (player.grounded) {
    const before = Math.floor(player.walked / 2.6); player.walked += Math.hypot(player.vx, player.vz) * dt;
    if (Math.floor(player.walked / 2.6) !== before) sound.step();
  }
}
