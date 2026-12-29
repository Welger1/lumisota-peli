// Pelin pääsilmukka: tilat (menu, count, play, pause, over), kamera ja kierroksen säännöt.
import * as THREE from 'three';
import { CFG } from './config.js';
import { buildWorld, playerStart } from './world.js';
import { buildNav } from './nav.js';
import { input, initInput, lockMouse, releaseAll, updateInput } from './input.js';
import { player, look, resetPlayer, updatePlayer, updateLook } from './player.js';
import { enemies, targets, initEnemies, clearEnemies, startWave, remaining, updateEnemies, hurtEnemy } from './enemies.js';
import { pickups, initPickups, resetPickups, updatePickups } from './pickups.js';
import { initEffects, clearEffects, throwBall, updateEffects } from './effects.js';
import { raycast } from './physics.js';
import { initAudio, toggleMute, sound } from './audio.js';
import { ui } from './ui.js';

const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* ei tallennusta */ } } };
const canvas = document.getElementById('game'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { document.getElementById('play').textContent = 'Ei käynnisty'; ui.note('Selain ei saanut 3D-grafiikkaa käyttöön. Kokeile toista selainta tai laita laitteistokiihdytys päälle.'); throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(78, 1, 0.05, 260);
scene.add(camera);
const world = buildWorld(scene);
buildNav(playerStart.x, playerStart.z);
initEnemies(scene); initPickups(scene); initEffects(scene); ui.init();

// ---- Kädet ja köysi ----
const cube = new THREE.BoxGeometry(1, 1, 1), hands = new THREE.Group(), right = new THREE.Group(), left = new THREE.Group();
{
  const mat = c => new THREE.MeshLambertMaterial({ color: c }), add = (g, m, x, y, z, w, h, d) => { const b = new THREE.Mesh(cube, m); b.position.set(x, y, z); b.scale.set(w, h, d); g.add(b); };
  const coat = mat(0x23407a), mitten = mat(0xe0483e), snow = mat(0xffffff), metal = mat(0x59647c), warm = mat(0xff8a3d);
  add(right, coat, 0, 0, 0.12, 0.1, 0.1, 0.26); add(right, mitten, 0, 0.01, -0.05, 0.11, 0.1, 0.12); add(right, snow, 0, 0.085, -0.07, 0.09, 0.09, 0.09);
  add(left, coat, 0, 0, 0.12, 0.1, 0.1, 0.26); add(left, mitten, 0, 0, -0.04, 0.11, 0.1, 0.1); add(left, metal, 0, 0.06, -0.08, 0.06, 0.07, 0.22); add(left, warm, 0, 0.06, -0.2, 0.09, 0.03, 0.03);
  hands.add(right, left); hands.scale.setScalar(0.72); hands.position.set(0, -0.085, -0.1); camera.add(hands);
}
const rope = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: 0xff8a3d })), claw = new THREE.Mesh(cube, rope.material);
claw.scale.setScalar(0.22); rope.frustumCulled = false; scene.add(rope, claw);
const from = new THREE.Vector3(), to = new THREE.Vector3();

// ---- Kierroksen tila ----
const game = { state: 'menu', time: 0, count: 0, score: 0, smashed: 0, thrown: 0, hits: 0, delay: 0, swing: 0, shake: 0, resume: 'play', wave: 0, rest: 0, combo: 1, comboT: 0, giants: 0, now: 0 };
const body = { x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0 };
const active = () => game.state === 'play' || game.state === 'count';

function newRound() {
  releaseAll(); clearEffects(); resetPlayer(); clearEnemies(); resetPickups();
  Object.assign(game, { state: 'count', time: CFG.round.seconds, count: CFG.round.countdown + 0.99, score: 0, smashed: 0, thrown: 0, hits: 0, delay: 0, swing: 0, shake: 0, wave: 0, rest: 0, combo: 1, comboT: 0, giants: 1 });
  ui.wave(1, 0); ui.combo(1, 0); ui.giants(1);
  ui.score(0); ui.hearts(player.hearts); ui.time(game.time); ui.play();
}
// ---- Aallot ja kombo ----
function nextWave() {
  game.wave++; startWave(game.wave); sound.wave();
  const W = CFG.wave, n = game.wave;
  ui.banner(`Aalto ${n}`, W.big(n) && !W.big(n - 1) ? 'Varo isoa lumiukkoa' : W.fast(n) && !W.fast(n - 1) ? 'Varo nopeita pikku-ukkoja' : `${remaining()} lumiukkoa`);
}
function waveDone() {
  const bonus = CFG.wave.bonusSeconds(game.wave); game.time = Math.min(CFG.round.maxSeconds, game.time + bonus); game.rest = CFG.wave.pause;
  ui.banner('Aalto voitettu', `+${bonus} sekuntia`); sound.go();
}
function points(p, label = '') { p *= game.combo; game.score += p; ui.score(game.score); if (label !== null) ui.pop(`${label}+${p}`); }
function start() {
  if (active()) return;
  initAudio(); lockMouse(canvas);
  if (game.state === 'pause') { game.state = game.resume; ui.play(); } else newRound();
}
function pause() {
  if (!active()) return;
  game.resume = game.state; game.state = 'pause'; releaseAll();
  if (document.pointerLockElement) document.exitPointerLock();
  ui.menu({ title: 'Tauko', lead: 'Peli odottaa sinua.', button: 'Jatka', hud: true });
}
function finish(frozen) {
  game.state = 'over'; releaseAll(); sound.end();
  if (document.pointerLockElement) document.exitPointerLock();
  const old = +store.get('lumisota-ennatys-2') || 0, best = Math.max(old, game.score);
  if (best > old) store.set('lumisota-ennatys-2', best);
  ui.menu({
    title: frozen ? 'Jäädyit!' : 'Aika loppui',
    lead: game.score > old ? 'Uusi ennätys! Hienosti heitetty.' : frozen ? 'Pysy liikkeessä ja hae suojaa lumivalleista.' : 'Hyvä kierros. Pystytkö parempaan?',
    button: 'Uusi yritys',
    stats: [['Pisteet', game.score], ['Aalto', game.wave], ['Hajotetut lumiukot', game.smashed], ['Osumatarkkuus', game.thrown ? Math.round(game.hits / game.thrown * 100) + ' %' : '0 %'], ['Ennätys', best]],
  });
}

function throwSnow(giant) {
  const B = giant ? CFG.giant : CFG.ball;
  game.delay = CFG.player.throwDelay; game.swing = 1; if (!giant) game.thrown++; sound.throw();
  if (giant) { game.giants--; ui.giants(game.giants); }
  const ex = player.x, ey = player.y + CFG.player.eye, ez = player.z, d = raycast(ex, ey, ez, look.x, look.y, look.z, 40).t;
  const c = Math.cos(input.yaw), s = Math.sin(input.yaw);
  let sx = ex + c * 0.2, sy = ey - 0.12, sz = ez - s * 0.2; if (d < 1.5) { sx = ex; sy = ey; sz = ez; }
  const aim = Math.max(d, 6), dx = ex + look.x * aim - sx, dy = ey + look.y * aim - sy, dz = ez + look.z * aim - sz, l = Math.hypot(dx, dy, dz), v = B.speed / l;
  throwBall({ mine: true, x: sx, y: sy, z: sz, vx: dx * v, vy: dy * v + (giant ? 1.5 : 0.5), vz: dz * v, g: B.gravity, r: B.radius, splash: giant ? B.splash : 0 });
}
function damage(e, amount, head) {
  const dead = hurtEnemy(e, amount); game.comboT = CFG.combo.window;
  if (dead) {
    game.smashed++; sound.smash(game.combo); points(head ? e.type.headPoints : e.type.points, head && e.kind === 'normal' ? 'Pääosuma ' : '');
    game.combo = Math.min(CFG.combo.max, game.combo + 1);
  } else { sound.hit(); points(CFG.points.hit, null); }
}
function onEnemy(target) {
  if (game.state !== 'play' || !target.owner.alive) return;
  game.hits++; ui.marker(); damage(target.owner, target.head ? target.owner.type.headDamage : 1, target.head);
}
function onSplash(ball, x, y, z) {
  if (game.state !== 'play') return;
  sound.boom();
  if (ball.mine) {
    for (const e of enemies) if (e.alive && Math.hypot(e.x - x, e.y + 0.8 * e.s - y, e.z - z) < ball.splash + 0.4 * e.s) { ui.marker(); damage(e, CFG.giant.damage, false); }
  } else if (Math.hypot(player.x - x, player.y + 0.9 - y, player.z - z) < ball.splash) onPlayer(ball.vx, ball.vz);
}
function onPick(p) {
  sound.pick();
  if (p.kind === 'giant') { game.giants = Math.min(CFG.giant.max, game.giants + 1); ui.giants(game.giants); ui.pop('Jättilumipallo'); }
  else if (player.hearts < CFG.round.hearts) { player.hearts++; ui.hearts(player.hearts); ui.pop('Glögi: +1 elämä'); }
  else points(CFG.pickups.fullHeartPoints, 'Glögi ');
}
// (vx, vz) on suunta, johon osuma liikkui
function onPlayer(vx, vz) {
  if (game.state !== 'play' || player.safe > 0) return;
  player.safe = CFG.player.invulnerable; player.hearts--; game.shake = 1; game.combo = 1; sound.hurt(); ui.hearts(player.hearts);
  const c = Math.cos(input.yaw), s = Math.sin(input.yaw), dx = -vx, dz = -vz;
  ui.hurt(Math.atan2(dx * c - dz * s, -(dx * s + dz * c)));
  if (player.hearts <= 0) finish(true);
}

// ---- Päivitys ----
function update(dt) {
  if (!active()) return;
  updateInput(dt);
  if (game.state === 'count') {
    const n = Math.floor(game.count); game.count -= dt; const m = Math.floor(game.count);
    ui.count(m > 0 ? m : ''); if (m !== n && m > 0) sound.tick(); updateLook();
    if (m <= 0) { game.state = 'play'; input.jump = 0; nextWave(); }
    return;
  }
  game.now += dt;
  if (game.rest > 0) { game.rest -= dt; if (game.rest <= 0) nextWave(); } // kello seisoo aaltojen välissä
  else game.time -= dt;
  ui.time(Math.max(0, game.time));
  updatePlayer(dt); updateEnemies(dt, onPlayer); if (game.state !== 'play') return;
  updatePickups(dt, game.now, onPick);
  if (game.combo > 1) { game.comboT -= dt; if (game.comboT <= 0) game.combo = 1; }
  ui.combo(game.combo, game.comboT / CFG.combo.window);
  game.delay -= dt;
  if (input.giant && game.giants > 0) throwSnow(true); else if (input.fire && game.delay <= 0) throwSnow(false);
  input.giant = false;
  const r = CFG.player.radius; body.x0 = player.x - r; body.x1 = player.x + r; body.z0 = player.z - r; body.z1 = player.z + r; body.y0 = player.y; body.y1 = player.y + CFG.player.height;
  updateEffects(dt, targets, body, onEnemy, onPlayer, onSplash);
  if (game.state !== 'play') return;
  const left = remaining(); ui.wave(game.wave, left);
  if (!left && game.rest <= 0) waveDone();
  if (game.time <= 0) finish(false);
}

function view(dt, now) {
  world.snow.material.uniforms.t.value = now % 600;
  const inGame = game.state === 'play' || game.state === 'count' || game.state === 'pause';
  hands.visible = inGame;
  const h = player.hook, pull = inGame && h.on;
  rope.visible = claw.visible = pull;
  if (!inGame) {
    const a = calm ? 0 : Math.sin(now * 0.12);
    camera.position.set(4 + a * 5, 6.5, 29); camera.lookAt(-5 + a * 2, 6, -12); setFov(62, dt); return;
  }
  const speed = Math.hypot(player.vx, player.vz), bob = player.grounded && !calm ? Math.sin(player.walked * 2.4) * Math.min(1, speed / 8) : 0;
  game.shake = Math.max(0, game.shake - dt * 3); game.swing = Math.max(0, game.swing - dt * 5);
  const sh = calm ? 0 : game.shake * 0.03;
  camera.position.set(player.x, player.y + CFG.player.eye + player.stepLift + bob * 0.035, player.z);
  camera.rotation.set(input.pitch + Math.sin(now * 61) * sh, input.yaw, Math.sin(now * 47) * sh, 'YXZ');
  setFov(calm ? 78 : 78 + Math.min(12, Math.max(0, speed - 8) * 0.8), dt);
  const sw = Math.sin(game.swing * Math.PI);
  right.position.set(0.23 - sw * 0.08, -0.2 + bob * 0.008 + sw * 0.09, -0.42 - sw * 0.14); right.rotation.set(-sw * 0.7, 0.12, 0);
  left.position.set(-0.23, -0.2 - bob * 0.008 + (pull ? 0.05 : 0), -0.42); left.rotation.set(0.08, -0.12, 0);
  if (pull) {
    camera.updateMatrixWorld(); from.set(-0.17, -0.18, -0.55).applyMatrix4(camera.matrixWorld); to.set(h.x, h.y, h.z);
    const l = from.distanceTo(to); rope.position.copy(from).lerp(to, 0.5); rope.scale.set(0.035, 0.035, l); rope.lookAt(to); claw.position.copy(to);
  }
  const aim = raycast(player.x, player.y + CFG.player.eye, player.z, look.x, look.y, look.z, CFG.hook.range);
  ui.aim(!!aim.box && h.wait <= 0, h.wait <= 0 && !h.on);
}
let fov = 0;
function setFov(want, dt) { const f = fov ? fov + (want - fov) * Math.min(1, dt * 6) : want; if (Math.abs(f - fov) > 0.02) { fov = f; camera.fov = f; camera.updateProjectionMatrix(); } }

// ---- Tarkkuus sopeutuu koneen tehoon ----
const quality = { ratio: Math.min(devicePixelRatio || 1, 1.75), sum: 0, n: 0 };
function resize() {
  renderer.setPixelRatio(quality.ratio); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); world.snow.material.uniforms.size.value = innerHeight * quality.ratio;
}
function adapt(raw) {
  if (raw > 0.25 || document.hidden) return; quality.sum += raw; if (++quality.n < 50) return;
  const avg = quality.sum / quality.n; quality.sum = quality.n = 0;
  if (avg > 1 / 48 && quality.ratio > 0.6) { quality.ratio = Math.max(0.6, quality.ratio * 0.8); resize(); }
}

let prev = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  const raw = (ms - prev) / 1000; prev = ms; const dt = Math.min(0.05, Math.max(0, raw));
  adapt(raw); update(dt); view(dt, ms / 1000); renderer.render(scene, camera);
}

// Alkuvalikon taustalle yksi lumiukko kutakin tyyppiä
function showCast() {
  for (const [kind, x, z, yaw] of [['normal', 5, 10, 2.9], ['fast', 5.5, 17, 3.3], ['big', 2, 5, 3.1]]) {
    const e = enemies.find(o => o.kind === kind); e.g.position.set(x, 0, z); e.g.rotation.y = yaw; e.g.scale.setScalar(e.type.size); e.g.visible = true;
  }
}

// ---- Käynnistys ----
initInput(canvas, {
  active, onPause: pause, onEnter: start, onMute() { ui.note(toggleMute() ? 'Äänet pois' : ''); },
  onFree() { ui.note('Selain ei lukinnut hiirtä. Käänny siirtämällä hiiri ruudun reunaan.'); },
});
document.getElementById('play').onclick = start;
const sens = document.getElementById('sens');
sens.value = input.sens = +store.get('lumisota-herkkyys') || 1; sens.oninput = () => { input.sens = +sens.value; store.set('lumisota-herkkyys', sens.value); };
addEventListener('resize', resize); resize();
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); pause(); ui.note('Näytönohjain katkaisi yhteyden. Lataa sivu uudelleen.'); });

// Piirretään kaikki kerran etukäteen, jotta ensimmäinen heitto tai koukku ei nykäise
resetPlayer(); view(0, 0); hands.visible = rope.visible = claw.visible = true;
const hidden = []; scene.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true; } });
renderer.compile(scene, camera); renderer.render(scene, camera);
hidden.forEach(o => { o.visible = false; });
renderer.shadowMap.autoUpdate = false; // kenttä ei liiku, joten varjot lasketaan vain kerran
clearEnemies(); resetPickups(); showCast();
ui.menu({ title: 'Lumisota', lead: 'Lumiukot ovat vallanneet torin. Hajota ne aalto kerrallaan ja ansaitse lisäaikaa. Hae katoilta glögiä ja jättipalloja.', button: 'Pelaa' });
if (matchMedia('(hover:none) and (pointer:coarse)').matches) ui.note('Peli tarvitsee näppäimistön ja hiiren. Avaa se tietokoneella.');
requestAnimationFrame(t => { prev = t; frame(t); });

export const debug = { pickups, startWave, remaining, finish, pause, scene, camera, game, player, input, enemies, renderer, quality, update, start };
