// Äänet tehdään koodilla, joten äänitiedostoja ei tarvita.
// hiss = suodatettu kohina (lumi, tuuli), tone = sävel, jonka korkeus liukuu.

const VOLUME = 0.5;
let ctx = null;
let master = null;
let noise = null;
let isMuted = false;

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
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
}

export function toggleMute() {
  isMuted = !isMuted;
  if (ctx) master.gain.value = isMuted ? 0 : VOLUME;
  return isMuted;
}

// Äänenvoimakkuus, joka hiipuu annetussa ajassa
function fadeOut(volume, seconds) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  gain.connect(master);
  return gain;
}

function slide(param, from, to, seconds) {
  param.setValueAtTime(from, ctx.currentTime);
  param.exponentialRampToValueAtTime(to, ctx.currentTime + seconds);
}

function hiss(from, to, seconds, volume) {
  if (!ctx) return;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  source.buffer = noise;
  filter.type = 'bandpass';
  filter.Q.value = 0.9;
  slide(filter.frequency, from, to, seconds);
  source.connect(filter).connect(fadeOut(volume, seconds));
  source.start(ctx.currentTime, Math.random() * 0.5, seconds);
}

function tone(from, to, seconds, volume, type = 'sine') {
  if (!ctx) return;
  const oscillator = ctx.createOscillator();
  oscillator.type = type;
  slide(oscillator.frequency, from, to, seconds);
  oscillator.connect(fadeOut(volume, seconds));
  oscillator.start();
  oscillator.stop(ctx.currentTime + seconds);
}

export const sound = {
  // Pelaaja
  step: () => hiss(2600, 1300, 0.09, 0.16),
  jump: () => hiss(900, 1700, 0.1, 0.15),
  land() {
    hiss(900, 300, 0.16, 0.5);
    tone(120, 50, 0.14, 0.4);
  },
  hook() {
    tone(300, 1100, 0.12, 0.16, 'square');
    hiss(1500, 4000, 0.2, 0.25);
  },
  hurt() {
    hiss(600, 180, 0.25, 0.9);
    tone(170, 70, 0.22, 0.6);
  },

  // Lumilinko
  launch(isGiant) {
    const pitch = isGiant ? 0.6 : 1;
    hiss(900 * pitch, 2600 * pitch, 0.13, 0.45);
    tone(260 * pitch, 95 * pitch, 0.16, 0.4, 'triangle');
    tone(520 * pitch, 210 * pitch, 0.07, 0.12, 'sawtooth');
  },
  latch() {
    tone(1500, 900, 0.03, 0.09, 'square');
    hiss(3500, 2500, 0.03, 0.12);
  },

  // Lumiukot ja osumat
  enemyThrow(distance, isGiant) {
    const falloff = 1 + distance * 0.12;
    if (isGiant) hiss(200, 600, 0.35, 0.8 / falloff);
    else hiss(500, 1500, 0.16, 0.4 / falloff);
  },
  hit() {
    hiss(1500, 500, 0.12, 0.6);
    tone(620, 420, 0.09, 0.25, 'triangle');
  },
  smash(combo = 1) {
    const pitch = 440 * 2 ** ((combo - 1) / 6);
    hiss(1200, 200, 0.35, 0.9);
    tone(pitch, pitch * 2, 0.16, 0.3, 'triangle');
  },
  boom() {
    hiss(500, 90, 0.5, 1);
    tone(110, 40, 0.4, 0.7);
  },

  // Kierros
  pick() {
    tone(520, 780, 0.12, 0.3, 'triangle');
    setTimeout(() => tone(780, 1170, 0.18, 0.3, 'triangle'), 90);
  },
  wave() {
    [392, 523, 659].forEach((note, i) => {
      setTimeout(() => tone(note, note, 0.25, 0.3, 'triangle'), i * 130);
    });
  },
  tick: () => tone(660, 640, 0.1, 0.3, 'triangle'),
  waveDone: () => tone(990, 980, 0.3, 0.35, 'triangle'),
  end: () => tone(440, 220, 0.6, 0.35, 'triangle'),
};
