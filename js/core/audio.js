// Äänet tehdään koodilla, mutta kansion sounds/ omat tiedostot korvaavat ne (katso sounds/index.js).
// Tässä ovat ääniyhteys, kaiku ja omat äänet. Koodilla tehdyt äänet ovat tiedostossa synth.js.

import { SOUND_FILES } from '../../sounds/index.js';
import { connectMusic, muteMusic } from './music.js';
import { describe, loadBuffer } from './sound-files.js';
import { connectSynth, synth } from './synth.js';

const VOLUME = 0.5;
let ctx = null;
let master = null;
let isMuted = false;
let echo = null;
let echoAmount = 0;

// Selain sallii äänen vasta, kun pelaaja on painanut nappia
export function initAudio() {
  try {
    if (!ctx) createContext();
    ctx.resume();
  } catch {
    ctx = null; // ääni ei ole käytettävissä: peli toimii ilman
  }
}

function createContext() {
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = isMuted ? 0 : VOLUME;
  master.connect(ctx.destination);
  connectSynth(ctx, master);
  createEcho();
  connectMusic(ctx);
  loadSoundFiles();
}

// Ison salin kaiku: hiipuva kohina toimii huoneen jälkikaikuna
function createEcho() {
  const seconds = 2.8;
  const room = ctx.createConvolver();
  const response = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = response.getChannelData(channel);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
    }
  }
  room.buffer = response;
  echo = ctx.createGain();
  echo.gain.value = echoAmount;
  master.connect(room).connect(echo).connect(ctx.destination);
}

// 0 = ulkona, 1 = voimakas kaiku
export function setEcho(amount) {
  echoAmount = amount;
  if (echo) echo.gain.value = amount;
}

export function toggleMute() {
  isMuted = !isMuted;
  if (ctx) master.gain.value = isMuted ? 0 : VOLUME;
  muteMusic(isMuted);
  return isMuted;
}

// ---- Omat äänitiedostot ----

const buffers = new Map(); // tiedostosta ladatut äänet

function loadSoundFiles() {
  for (const [name, entry] of Object.entries(SOUND_FILES)) {
    const { file, volume = 1 } = describe(entry);
    loadBuffer(ctx, file)
      .then((buffer) => buffers.set(name, { buffer, volume }))
      .catch((error) => console.warn(`Ääni ${name}: ${error.message}. Käytän koodilla tehtyä.`));
  }
}

// amount 0..1 on äänen voima, esimerkiksi karjunnan
function playBuffer({ buffer, volume }, amount = 1) {
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  gain.gain.value = volume * (0.3 + 0.7 * Math.min(1, amount));
  source.connect(gain).connect(master);
  source.start();
}

// sound.bell() soittaa tiedoston, jos sellainen on, ja muuten koodilla tehdyn äänen
export const sound = Object.fromEntries(
  Object.entries(synth).map(([name, play]) => [
    name,
    (...details) => {
      if (!ctx) return;
      const own = buffers.get(name);
      if (own) playBuffer(own, typeof details[0] === 'number' ? details[0] : 1);
      else play(...details);
    },
  ]),
);
