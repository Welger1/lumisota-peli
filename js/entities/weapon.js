// Lumilingon mekaniikka: laukaisu, nauhan värähdys ja uudelleenlataus.
// Ulkonäkö on tiedostossa weapon-model.js.
import { CFG } from '../config.js';
import { sound } from '../core/audio.js';

const WEAPON = CFG.weapon;
const LATCH_TIME = 0.03; // salpa napsahtaa hieman ennen kuin linko on valmis

export const weapon = {
  time: Infinity, // sekunteja viime laukaisusta
  hasLaunched: true,
  hasLatched: true,
  isGiant: false,
  kick: 0, // potkua jäljellä
};

export function resetWeapon() {
  Object.assign(weapon, {
    time: Infinity,
    hasLaunched: true,
    hasLatched: true,
    isGiant: false,
    kick: 0,
  });
}

export const isWeaponReady = () => weapon.time >= WEAPON.cycle;

export function pullTrigger(isGiant) {
  Object.assign(weapon, { time: 0, hasLaunched: false, hasLatched: false, isGiant });
}

// launch(isGiant) kutsutaan, kun kelkka saavuttaa kiskon kärjen ja pallo irtoaa
export function updateWeapon(dt, launch) {
  weapon.time += dt;
  weapon.kick = Math.max(0, weapon.kick - dt * 6);
  if (!weapon.hasLaunched && weapon.time >= WEAPON.release) {
    weapon.hasLaunched = true;
    weapon.kick = weapon.isGiant ? 1.8 : 1;
    launch(weapon.isGiant);
  }
  if (!weapon.hasLatched && weapon.time >= WEAPON.cycle - LATCH_TIME) {
    weapon.hasLatched = true;
    sound.latch();
  }
}

// Kuinka viritettynä nauha on: 1 = taakse vedettynä, 0 = lauennut
export function drawAmount() {
  if (weapon.time < WEAPON.release) return 1 - (weapon.time / WEAPON.release) ** 2;
  const sinceRelease = weapon.time - WEAPON.release;
  if (sinceRelease < WEAPON.settle) {
    const share = sinceRelease / WEAPON.settle;
    return Math.sin(share * Math.PI * 3) * 0.07 * (1 - share);
  }
  const reloadTime = WEAPON.cycle - WEAPON.release - WEAPON.settle - LATCH_TIME;
  const share = Math.min(1, (sinceRelease - WEAPON.settle) / reloadTime);
  return share * share * (3 - 2 * share);
}

// Kuinka paljon uudesta pallosta on jo kelkassa: 0..1
export function loadedAmount() {
  if (weapon.time < WEAPON.release) return 1;
  const sinceSettle = weapon.time - WEAPON.release - WEAPON.settle;
  return Math.max(0, Math.min(1, (sinceSettle - 0.03) / 0.09));
}
