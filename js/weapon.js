// Lumilinko: kuminauha vetää kelkkaa kiskoa pitkin ja sinkoaa pallon. Koukku on vasemmassa kädessä.
// Aseen oma mitta: kelkka takana z = 0, kiskon kärki z = -LEN. "draw" 1 = viritetty, 0 = lauennut.
import * as THREE from 'three';
import { CFG } from './config.js';
import { sound } from './audio.js';

const W = CFG.weapon, LEN = 0.44, TRAVEL = 0.38;
const cube = new THREE.BoxGeometry(1, 1, 1), Z = new THREE.Vector3(0, 0, 1);
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
const view = new THREE.Group(), gun = new THREE.Group(), left = new THREE.Group(), sled = new THREE.Group(), latch = new THREE.Group(), winch = new THREE.Group();
const bands = [], limbs = [];
let ball, time = 9, launched = true, giant = false, clicked = true, kick = 0, raise = 0, swayX = 0, swayY = 0, lastYaw = 0, lastPitch = 0;

const mat = (color, glow = 0) => new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: glow });
function add(g, m, x, y, z, w, h, d) { const o = new THREE.Mesh(cube, m); o.position.set(x, y, z); o.scale.set(w, h, d); g.add(o); return o; }

// Venytä palikka kahden pisteen väliin
function span(o, from, to, w, h) {
  c.subVectors(to, from); const l = c.length() || 1e-4;
  o.position.addVectors(from, to).multiplyScalar(0.5); o.scale.set(w, h, l); o.quaternion.setFromUnitVectors(Z, c.divideScalar(l));
}

export function initWeapon(camera) {
  const wood = mat(0x9a6238, 0.12), deep = mat(0x5e3a24, 0.1), steel = mat(0xaebbd2, 0.15), iron = mat(0x46516b, 0.1), rubber = mat(0xff8a3d, 0.45), coat = mat(0x23407a), mitten = mat(0xe0483e, 0.1), snow = mat(0xffffff, 0.2);
  // Runko ja kisko: puinen tukki, jonka päällä kaksi teräskiskoa ja ura
  add(gun, wood, 0, -0.034, -LEN / 2 + 0.02, 0.05, 0.036, LEN + 0.1); add(gun, deep, 0, -0.014, -LEN / 2, 0.022, 0.006, LEN);
  for (const s of [-1, 1]) add(gun, steel, s * 0.019, -0.009, -LEN / 2, 0.009, 0.016, LEN);
  for (const z of [-0.1, -0.24]) add(gun, iron, 0, -0.034, z, 0.056, 0.042, 0.014);
  // Etuhaarukka
  add(gun, iron, 0, -0.03, -LEN + 0.012, 0.076, 0.05, 0.034);
  // Kaaret taipuvat: kummallakin puolella kaksi osaa ja kärki
  for (const s of [-1, 1]) {
    limbs.push({ s, inner: add(gun, wood, 0, 0, 0, 1, 1, 1), outer: add(gun, deep, 0, 0, 0, 1, 1, 1), tip: add(gun, rubber, 0, 0, 0, 0.02, 0.028, 0.02) });
    bands.push(add(gun, rubber, 0, 0, 0, 1, 1, 1));
  }
  // Kelkka ja pallo
  add(sled, iron, 0, 0.002, 0.008, 0.05, 0.012, 0.05); add(sled, rubber, 0, 0.02, 0.032, 0.056, 0.036, 0.012);
  ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.031, 1), snow); ball.position.set(0, 0.036, -0.006); sled.add(ball); gun.add(sled);
  // Salpa ja kela virittävät kelkan
  latch.position.set(0, -0.012, 0.056); add(latch, steel, 0, 0.018, 0, 0.014, 0.036, 0.012); gun.add(latch);
  winch.position.set(-0.042, -0.026, 0.03); add(winch, steel, 0, 0, 0, 0.012, 0.052, 0.014); add(winch, steel, 0, 0, 0, 0.012, 0.014, 0.052); gun.add(winch);
  // Oikea käsi kahvassa
  add(gun, deep, 0, -0.075, 0, 0.03, 0.07, 0.036); add(gun, mitten, 0.004, -0.085, 0.004, 0.062, 0.062, 0.066);
  const arm = add(gun, coat, 0.045, -0.15, 0.13, 0.075, 0.075, 0.24); arm.rotation.set(0.45, 0.3, 0);
  // Vasen käsi ja koukku: nousee esiin vain käytettäessä
  add(left, coat, 0, 0, 0.12, 0.075, 0.075, 0.24); add(left, mitten, 0, 0, -0.03, 0.08, 0.075, 0.08); add(left, iron, 0, 0.045, -0.06, 0.045, 0.05, 0.16); add(left, rubber, 0, 0.045, -0.15, 0.065, 0.022, 0.022);
  // Pienennys kameran ympäri ei muuta kokoa ruudulla, mutta estää aseen uppoamisen seiniin
  view.scale.setScalar(0.4); view.add(gun, left); camera.add(view); resetWeapon(); shape(1);
}

export const showWeapon = on => { view.visible = on; };
export const ready = () => time >= W.cycle;
export const ropeStart = v => v.set(-0.2, -0.13, -0.6).multiplyScalar(0.4);
export function resetWeapon() { time = 9; launched = clicked = true; giant = false; kick = raise = swayX = swayY = 0; }
export function trigger(big) { time = 0; launched = clicked = false; giant = big; }

// Pallo lähtee, kun kelkka saavuttaa kiskon kärjen
export function updateWeapon(dt, launch) {
  time += dt; kick = Math.max(0, kick - dt * 6);
  if (!launched && time >= W.release) { launched = true; kick = giant ? 1.8 : 1; launch(giant); }
  if (!clicked && time >= W.cycle - 0.03) { clicked = true; sound.latch(); }
}

function drawAmount() {
  if (time < W.release) return 1 - (time / W.release) ** 2;                       // laukaisu kiihtyy
  const t = time - W.release; if (t < W.settle) return Math.sin(t / W.settle * Math.PI * 3) * 0.07 * (1 - t / W.settle); // nauha värähtää
  const k = Math.min(1, (t - W.settle) / (W.cycle - W.release - W.settle - 0.03)); return k * k * (3 - 2 * k);           // viritys
}

function shape(draw) {
  const z = -TRAVEL * (1 - draw), hold = Math.max(0, draw);
  sled.position.z = z; latch.rotation.x = draw > 0.97 ? 0 : 0.9; winch.rotation.x = draw * 7;
  limbs.forEach((l, i) => {
    const s = l.s, tipX = s * (0.165 - 0.028 * hold), tipZ = -LEN + 0.012 + 0.06 * hold;
    a.set(s * 0.03, -0.022, -LEN + 0.01); b.set(s * 0.1, -0.008, -LEN - 0.012 + 0.012 * hold); span(l.inner, a, b, 0.022, 0.03);
    a.copy(b); b.set(tipX, 0.012, tipZ); span(l.outer, a, b, 0.016, 0.024); l.tip.position.copy(b);
    a.set(s * 0.026, 0.02, z + 0.03); const w = 0.013 - 0.005 * hold; span(bands[i], b, a, w, w); // venyessään nauha ohenee
  });
  // Uusi pallo putoaa kelkkaan virityksen aikana
  const t = time - W.release - W.settle, load = time < W.release ? 1 : Math.max(0, Math.min(1, (t - 0.03) / 0.09)), big = giant && time < W.release;
  ball.visible = load > 0; ball.scale.setScalar(Math.max(0.01, load) * (big ? 2.1 : 1)); ball.position.y = (big ? 0.068 : 0.036) + (1 - load) * 0.05;
}

export function poseWeapon(dt, { yaw, pitch, bob, hooking, calm }) {
  shape(drawAmount());
  // Ase seuraa katsetta pienellä viiveellä
  let dy = yaw - lastYaw; if (Math.abs(dy) > 1) dy = 0; const dp = pitch - lastPitch; lastYaw = yaw; lastPitch = pitch;
  const f = Math.exp(-12 * dt), lim = v => Math.max(-0.03, Math.min(0.03, v));
  swayX = calm ? 0 : lim(swayX * f + dy * 0.05); swayY = calm ? 0 : lim(swayY * f - dp * 0.05);
  raise += ((hooking ? 1 : 0) - raise) * Math.min(1, dt * 16);
  const k = calm ? kick * 0.3 : kick;
  gun.position.set(W.x + swayX, W.y + swayY + bob * 0.006, W.z + k * 0.03); gun.rotation.set(W.tilt + k * 0.05, W.turn + swayX * 0.8, W.roll);
  left.visible = raise > 0.02; left.position.set(-0.24, -0.46 + raise * 0.26 - bob * 0.006, -0.46); left.rotation.set(0.1, -0.12, 0);
}
