// Kerättävät: glögi antaa elämän, jättilumipallo latautuu Q-näppäimelle. Paikat ovat katoilla.
import * as THREE from 'three';
import { CFG } from './config.js';
import { raycast } from './physics.js';
import { player } from './player.js';

const P = CFG.pickups;
// [x, z, korkeus josta katto etsitään]
const places = [[-14, 14, 6], [-6, 14, 6], [19, 3, 14], [9, 21, 6], [-22, 4, 6], [32.5, 6, 14], [0, 33, 10], [-32.5, 8, 14], [18, 33, 14], [0, -24.5, 9], [-32.5, 23, 14], [32.5, 22, 14]];
export const pickups = [];
let timer = 0, next = 0;

export function initPickups(scene) {
  const geo = new THREE.BoxGeometry(1, 1, 1), mat = (color, e = 0.45) => new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: e });
  const add = (g, m, x, y, z, w, h, d) => { const b = new THREE.Mesh(geo, m); b.position.set(x, y, z); b.scale.set(w, h, d); g.add(b); };
  for (let i = 0; i < P.atOnce; i++) {
    const g = new THREE.Group(), mug = new THREE.Group(), ball = new THREE.Group();
    const red = mat(0xc8322b), wine = mat(0x7a1236, 0.8), white = mat(0xffffff, 0.3), ice = mat(0x7fd0ff);
    add(mug, red, 0, 0, 0, 0.6, 0.7, 0.6); add(mug, wine, 0, 0.36, 0, 0.46, 0.06, 0.46); add(mug, white, 0, 0.02, 0, 0.62, 0.14, 0.62);
    add(mug, red, 0.42, 0.12, 0, 0.24, 0.1, 0.14); add(mug, red, 0.42, -0.16, 0, 0.24, 0.1, 0.14); add(mug, red, 0.52, -0.02, 0, 0.1, 0.36, 0.14);
    add(ball, white, 0, 0, 0, 0.8, 0.8, 0.8); add(ball, ice, 0, 0, 0, 0.98, 0.3, 0.98); add(ball, ice, 0, 0, 0, 0.3, 0.98, 0.3);
    const beam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4, depthWrite: false, fog: false }));
    beam.scale.set(0.5, 26, 0.5); beam.position.y = 13;
    const spin = new THREE.Group(); spin.add(mug, ball); g.add(spin, beam); scene.add(g);
    pickups.push({ on: false, kind: 'mug', place: -1, x: 0, y: 0, z: 0, g, spin, mug, ball, beam });
  }
}

export function resetPickups() { timer = 4; next = 0; for (const p of pickups) { p.on = false; p.place = -1; p.g.visible = false; } }

function spawn(p) {
  // Mieluiten eri paikka kuin muilla, eikä aivan pelaajan vieressä
  let i, tries = 0;
  do i = Math.floor(Math.random() * places.length); while (++tries < 30 && (i === p.place || pickups.some(o => o.on && o.place === i) || Math.hypot(places[i][0] - player.x, places[i][1] - player.z) < 10));
  const [x, z, top] = places[i];
  Object.assign(p, { on: true, place: i, kind: next++ % 2 ? 'mug' : 'giant', x, z, y: top - raycast(x, top, z, 0, -1, 0, 40).t });
  p.mug.visible = p.kind === 'mug'; p.ball.visible = !p.mug.visible; p.beam.material.color.set(p.mug.visible ? 0xff7a4a : 0x6fc8ff);
  p.g.position.set(x, p.y, z); p.g.visible = true;
}

export function updatePickups(dt, now, onPick) {
  timer -= dt;
  if (timer <= 0) { const p = pickups.find(o => !o.on); timer = P.every; if (p) spawn(p); }
  for (const p of pickups) if (p.on) {
    p.spin.rotation.y = now * 1.8; p.spin.position.y = 0.95 + Math.sin(now * 2.5) * 0.12;
    if (Math.hypot(player.x - p.x, player.z - p.z) < P.radius && Math.abs(player.y + 0.8 - p.y - 0.95) < 1.7) { p.on = false; p.g.visible = false; onPick(p); }
  }
}
