// Äänet tehdään koodilla, mutta kansion sounds/ omat tiedostot korvaavat ne (katso sounds/index.js).
// Tässä ovat ääniyhteys, kaiku, omat tiedostot ja musiikki. Itse äänet ovat tiedostossa synth.js.

import { MUSIC_FILES, SOUND_FILES } from '../../sounds/index.js';
import { connectSynth, synth } from './synth.js';

const VOLUME = 0.5;
let ctx = null;
let master = null;
let isMuted = false;
let echo = null;
let echoAmount = 0;
let musicOutput = null; // musiikki ohittaa kaiun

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
  musicOutput = ctx.createGain();
  musicOutput.gain.value = isMuted ? 0 : 1;
  musicOutput.connect(ctx.destination);
  loadSoundFiles();
  if (wantedMusic) playMusic(wantedMusic);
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
  if (ctx) {
    master.gain.value = isMuted ? 0 : VOLUME;
    musicOutput.gain.value = isMuted ? 0 : 1;
  }
  return isMuted;
}

// ---- Omat äänitiedostot ----

const SOUND_FOLDER = new URL('../../sounds/', import.meta.url);
const buffers = new Map(); // tiedostosta ladatut äänet
const describe = (entry) => (typeof entry === 'string' ? { file: entry } : entry);

async function loadBuffer(file) {
  const response = await fetch(new URL(file, SOUND_FOLDER));
  if (!response.ok) throw new Error(`Äänitiedostoa ${file} ei löydy`);
  return ctx.decodeAudioData(await response.arrayBuffer());
}

function loadSoundFiles() {
  for (const [name, entry] of Object.entries(SOUND_FILES)) {
    const { file, volume = 1 } = describe(entry);
    loadBuffer(file)
      .then((buffer) => buffers.set(name, { buffer, volume }))
      .catch((error) => console.warn(`Ääni ${name}: ${error.message}. Käytän koodilla tehtyä.`));
  }
}

function playBuffer({ buffer, volume }) {
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  gain.gain.value = volume * 1.6;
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
      if (own) playBuffer(own);
      else play(...details);
    },
  ]),
);

// ---- Musiikki ----

let music = null; // { name, source, gain }
let wantedMusic = null;

// name on kentän tunnus. Musiikki vaihtuu pehmeästi, ja sama kappale jatkuu katkeamatta.
export async function playMusic(name) {
  wantedMusic = name;
  if (!ctx || music?.name === name) return;
  stopMusic();
  const entry = MUSIC_FILES[name];
  if (!entry) return;
  const { file, volume = 0.5 } = describe(entry);
  try {
    const buffer = await loadBuffer(file);
    if (wantedMusic !== name || music) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 2);
    source.connect(gain).connect(musicOutput);
    source.start();
    music = { name, source, gain };
  } catch (error) {
    console.warn(`Musiikki ${name}: ${error.message}`);
  }
}

function stopMusic() {
  if (!music) return;
  const { source, gain } = music;
  gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4);
  source.stop(ctx.currentTime + 2);
  music = null;
}
