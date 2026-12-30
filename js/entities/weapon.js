// Aseiden mekaniikka: laukaisu, nauhan värähdys, uudelleenlataus ja aseen vaihto.
// Ulkonäkö on tiedostoissa weapon-model.js (lumilinko) ja bow-model.js (jääpuikkojousi).
import { CFG } from '../config.js';
import { sound } from '../core/audio.js';
import { clamp } from '../core/math.js';
import { store } from '../core/store.js';

const SPECS = { launcher: CFG.weapon, bow: CFG.bow };
const LATCH_TIME = 0.03; // salpa napsahtaa hieman ennen kuin ase on valmis
const SWAP_TIME = 0.36;
const BOW_KEY = 'lumisota-jousi';

export const weapon = {
  kind: 'launcher', // launcher tai bow
  next: null, // ase, johon ollaan vaihtamassa
  swapTime: Infinity,
  time: Infinity, // sekunteja viime laukaisusta
  hasLaunched: true,
  hasLatched: true,
  isGiant: false,
  kick: 0, // potkua jäljellä
};

const READY = { time: Infinity, hasLaunched: true, hasLatched: true, isGiant: false, kick: 0 };
const spec = () => SPECS[weapon.kind];

export function resetWeapon() {
  Object.assign(weapon, READY, { next: null, swapTime: Infinity });
  if (weapon.kind === 'bow' && !ownsBow()) weapon.kind = 'launcher';
}

// Kerran löydetty jousi jää käyttöön kaikissa kentissä
export const ownsBow = () => store.getNumber(BOW_KEY, 0) === 1;
export const unlockBow = () => store.set(BOW_KEY, 1);

export function selectWeapon(kind) {
  const isChange = kind !== (weapon.next ?? weapon.kind);
  if (!isChange || (kind === 'bow' && !ownsBow())) return false;
  weapon.next = kind;
  weapon.swapTime = 0;
  sound.latch();
  return true;
}

// 0 = ase esillä, 1 = ase alhaalla
export function swapAmount() {
  const share = weapon.swapTime / SWAP_TIME;
  return share >= 1 ? 0 : Math.sin(share * Math.PI);
}

export const isWeaponReady = () =>
  weapon.time >= spec().cycle && weapon.swapTime >= SWAP_TIME && !weapon.next;

export function pullTrigger(isGiant) {
  Object.assign(weapon, { time: 0, hasLaunched: false, hasLatched: false, isGiant });
}

// launch(isGiant) kutsutaan, kun ammus irtoaa aseesta
export function updateWeapon(dt, launch) {
  updateSwap(dt);
  weapon.time += dt;
  weapon.kick = Math.max(0, weapon.kick - dt * 6);
  if (!weapon.hasLaunched && weapon.time >= spec().release) {
    weapon.hasLaunched = true;
    weapon.kick = weapon.isGiant ? 1.8 : 1;
    launch(weapon.isGiant);
  }
  if (!weapon.hasLatched && weapon.time >= spec().cycle - LATCH_TIME) {
    weapon.hasLatched = true;
    sound.latch();
  }
}

function updateSwap(dt) {
  weapon.swapTime += dt;
  if (!weapon.next || weapon.swapTime < SWAP_TIME / 2) return;
  Object.assign(weapon, READY, { kind: weapon.next, next: null });
}

// Kuinka viritettynä nauha tai jänne on: 1 = taakse vedettynä, 0 = lauennut
export function drawAmount() {
  const { cycle, release, settle } = spec();
  if (weapon.time < release) return 1 - (weapon.time / release) ** 2;
  const sinceRelease = weapon.time - release;
  if (sinceRelease < settle) {
    const share = sinceRelease / settle;
    return Math.sin(share * Math.PI * 3) * 0.07 * (1 - share);
  }
  const reloadTime = cycle - release - settle - LATCH_TIME;
  const share = Math.min(1, (sinceRelease - settle) / reloadTime);
  return share * share * (3 - 2 * share);
}

// Kuinka paljon uudesta ammuksesta on jo paikallaan: 0..1
export function loadedAmount() {
  const { cycle, release, settle } = spec();
  if (weapon.time < release) return 1;
  const sinceSettle = weapon.time - release - settle;
  const loadTime = weapon.kind === 'bow' ? cycle * 0.45 : 0.09;
  return clamp((sinceSettle - 0.03) / loadTime, 0, 1);
}
