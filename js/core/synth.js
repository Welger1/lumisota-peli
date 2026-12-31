// Koodilla tehdyt äänet, joten peli ei tarvitse äänitiedostoja.
// hiss = suodatettu kohina (lumi, tuuli), tone = sävel, jonka korkeus liukuu.

let ctx = null;
let output = null;
let noise = null;

export function connectSynth(context, target) {
  ctx = context;
  output = target;
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
}

// Äänenvoimakkuus, joka hiipuu annetussa ajassa
function fadeOut(volume, seconds) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  gain.connect(output);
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

export const synth = {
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
  creak() {
    tone(190, 120, 0.35, 0.16, 'sawtooth');
    tone(420, 300, 0.22, 0.08, 'square');
    hiss(1400, 500, 0.3, 0.25);
  },
  crash() {
    hiss(900, 70, 1.1, 1);
    hiss(3200, 400, 0.45, 0.7);
    tone(95, 34, 0.9, 0.8);
  },
  iceBreak() {
    for (const [delay, pitch] of [
      [0, 2600],
      [70, 3400],
      [150, 1900],
      [260, 4100],
      [380, 2300],
    ]) {
      setTimeout(() => tone(pitch, pitch * 0.6, 0.18, 0.14, 'triangle'), delay);
    }
    hiss(5200, 700, 0.8, 0.9);
    tone(120, 40, 0.6, 0.5);
  },

  // Pomo. amount 0..1 on karjunnan voima.
  roar(amount = 1) {
    const seconds = 0.6 + amount * 1.3;
    tone(105, 46, seconds, 0.5 * amount + 0.15, 'sawtooth');
    tone(71, 38, seconds * 1.1, 0.5 * amount + 0.1, 'square');
    hiss(700, 160, seconds, 0.7 * amount + 0.2);
  },
  stomp() {
    tone(62, 34, 0.22, 0.4);
    hiss(300, 110, 0.14, 0.25);
  },
  slam() {
    tone(80, 26, 0.8, 0.9);
    hiss(1300, 80, 0.8, 1);
  },
  bossHurt() {
    tone(240, 80, 0.7, 0.4, 'sawtooth');
    hiss(1800, 300, 0.6, 0.8);
  },
  bossDeath() {
    tone(130, 24, 3, 0.6, 'sawtooth');
    hiss(600, 60, 3, 0.8);
  },
  laugh() {
    for (const delay of [0, 260, 520]) {
      setTimeout(() => tone(118, 74, 0.2, 0.5, 'sawtooth'), delay);
    }
  },
  title() {
    tone(73, 55, 2.6, 0.7, 'sawtooth');
    tone(110, 82, 2.2, 0.35, 'square');
  },
  heartbeat() {
    tone(58, 40, 0.18, 0.7);
    setTimeout(() => tone(52, 36, 0.2, 0.5), 210);
  },

  // Löydöt
  key() {
    [880, 1175, 1568].forEach((note, i) => {
      setTimeout(() => tone(note, note, 0.3, 0.2, 'triangle'), i * 110);
    });
  },
  chest() {
    [392, 494, 587, 784, 988].forEach((note, i) => {
      setTimeout(() => tone(note, note, 0.6, 0.22, 'triangle'), i * 150);
    });
  },
  bow() {
    tone(720, 180, 0.16, 0.3, 'triangle');
    hiss(4200, 1200, 0.24, 0.5);
    tone(2400, 1900, 0.35, 0.08);
  },

  doors() {
    hiss(180, 90, 1.4, 0.7);
    tone(70, 48, 1.3, 0.4, 'sawtooth');
  },
  // Kirkonkello: useita säveliä, joista matalimmat soivat pisimpään
  bell() {
    const strike = 146;
    hiss(2400, 900, 0.08, 0.5);
    for (const [ratio, volume, seconds] of [
      [0.5, 0.5, 7],
      [1, 0.55, 5.5],
      [1.19, 0.3, 4.2],
      [1.5, 0.22, 3.2],
      [2, 0.32, 2.8],
      [2.52, 0.16, 1.7],
      [3.01, 0.12, 1.1],
      [4.1, 0.08, 0.7],
    ]) {
      const pitch = strike * ratio;
      tone(pitch, pitch * 0.997, seconds, volume * 0.6);
    }
  },
  tick: () => tone(660, 640, 0.1, 0.3, 'triangle'),
  waveDone: () => tone(990, 980, 0.3, 0.35, 'triangle'),
  end: () => tone(440, 220, 0.6, 0.35, 'triangle'),
};
