// Pelaajan tila. Liike on tiedostossa movement.js ja koukku tiedostossa hook.js.
import { CFG } from '../config.js';
import { input } from '../core/input.js';
import { level } from '../levels/active.js';

export const player = {
  // Paikka (jalkojen kohta) ja nopeus
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  grounded: true,
  coyote: 0, // aika, jonka hyppy vielä onnistuu reunalta putoamisen jälkeen
  stepLift: 0, // pehmentää kameran liikettä portaissa
  walked: 0, // kuljettu matka askelääniä ja heiluntaa varten
  hearts: 0,
  safe: 0, // haavoittumattomuutta jäljellä sekunteina

  hook: {
    on: false,
    // Kohta, johon koukku tarttui
    x: 0,
    y: 0,
    z: 0,
    // Kohta, johon pelaajan jalkoja vedetään
    targetX: 0,
    targetY: 0,
    targetZ: 0,
    // Suunta, johon reunan yli työnnetään
    overX: 0,
    overZ: 0,
    isLedge: false,
    cooldown: 0,
    stuckTime: 0,
    closest: 0,
    wasHeld: false,
  },
};

export function resetPlayer() {
  Object.assign(player, level.playerStart, {
    vx: 0,
    vy: 0,
    vz: 0,
    grounded: true,
    coyote: 0,
    stepLift: 0,
    walked: 0,
    hearts: CFG.round.hearts,
    safe: 0,
  });
  Object.assign(player.hook, { on: false, cooldown: 0, wasHeld: false });
  input.yaw = 0;
  input.pitch = 0.08;
}
