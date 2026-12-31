// Kenttien taustamusiikki. Kappaleet luetellaan tiedostossa sounds/index.js.
import { MUSIC_FILES } from '../../sounds/index.js';
import { describe, loadBuffer } from './sound-files.js';

const FADE_IN = 0.6;
const DUCKED = 0.35; // voimakkuus tauolla ja valikossa

let ctx = null;
let output = null;
let playing = null; // { name, source, gain }
let loaded = { name: null, song: null }; // viimeksi ladattu kappale, jota ei haeta kahdesti
let wanted = null; // { name, isAtLoop, since }
let isMuted = false;
let isQuiet = false;

export function connectMusic(context) {
  ctx = context;
  output = ctx.createGain(); // musiikki ohittaa kaiun
  output.connect(ctx.destination);
  setLevel();
  if (wanted) start();
}

function setLevel() {
  if (!ctx) return;
  output.gain.setTargetAtTime(isMuted ? 0 : isQuiet ? DUCKED : 1, ctx.currentTime, 0.08);
}

export function muteMusic(value) {
  isMuted = value;
  setLevel();
}

// Hiljentää musiikin tauon ajaksi
export function quietMusic(value) {
  isQuiet = value;
  setLevel();
}

function loadSong(name) {
  if (loaded.name !== name) {
    loaded = { name, song: loadBuffer(ctx, describe(MUSIC_FILES[name]).file) };
  }
  return loaded.song;
}

// Hakee kappaleen valmiiksi, jotta se alkaa ajallaan
export function prepareMusic(name) {
  if (ctx && MUSIC_FILES[name]) loadSong(name).catch(() => {}); // virheestä kerrotaan soitettaessa
}

// name on kentän tunnus. Sama kappale jatkuu katkeamatta.
export function playMusic(name) {
  if (wanted?.name === name) return;
  begin(name, false);
}

// Aloittaa kappaleen alusta. isAtLoop hyppää alkusoiton yli kohtaan loopFrom.
export function restartMusic(name, isAtLoop = false) {
  begin(name, isAtLoop);
}

function begin(name, isAtLoop) {
  wanted = { name, isAtLoop, since: performance.now() };
  if (ctx) start();
}

async function start() {
  const request = wanted;
  fadeOutPlaying();
  if (!MUSIC_FILES[request.name]) return;
  const { volume = 0.5, loopFrom = 0 } = describe(MUSIC_FILES[request.name]);
  try {
    const buffer = await loadSong(request.name);
    if (wanted !== request) return; // pelaaja ehti vaihtaa kenttää
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    Object.assign(source, { buffer, loop: true, loopStart: loopFrom, loopEnd: buffer.duration });
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    const fade = request.isAtLoop ? 0.03 : FADE_IN;
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + fade);
    source.connect(gain).connect(output);
    // Jos lataus kesti, kappale alkaa kohdasta, jossa sen pitäisi jo olla
    const late = (performance.now() - request.since) / 1000;
    const from = request.isAtLoop ? loopFrom : Math.min(late, buffer.duration - 1);
    source.start(0, from);
    playing = { name: request.name, source, gain };
  } catch (error) {
    console.warn(`Musiikki ${request.name}: ${error.message}`);
  }
}

export function stopMusic() {
  wanted = null;
  fadeOutPlaying();
}

function fadeOutPlaying() {
  if (!playing) return;
  const { source, gain } = playing;
  gain.gain.cancelScheduledValues(ctx.currentTime);
  gain.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
  source.stop(ctx.currentTime + 2.5);
  playing = null;
}
