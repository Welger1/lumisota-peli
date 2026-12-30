// Äänet tehdään koodilla, joten äänitiedostoja ei tarvita.
let ctx, noise, master, muted = false;
export function initAudio() {
  try {
    if (!ctx) {
      ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    ctx.resume();
  } catch { ctx = null; }
}
export function toggleMute() { muted = !muted; if (ctx) master.gain.value = muted ? 0 : 0.5; return muted; }

function env(v, t) { const g = ctx.createGain(), n = ctx.currentTime; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.0001, n + t); g.connect(master); return g; }
function hiss(f0, f1, t, v) {
  if (!ctx) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), n = ctx.currentTime;
  s.buffer = noise; f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(f1, n + t);
  s.connect(f).connect(env(v, t)); s.start(n, Math.random() * 0.5, t);
}
function tone(f0, f1, t, v, type = 'sine') {
  if (!ctx) return; const o = ctx.createOscillator(), n = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + t); o.connect(env(v, t)); o.start(n); o.stop(n + t);
}
export const sound = {
  throw: giant => { const k = giant ? 0.6 : 1; hiss(900 * k, 2600 * k, 0.13, 0.45); tone(260 * k, 95 * k, 0.16, 0.4, 'triangle'); tone(520 * k, 210 * k, 0.07, 0.12, 'sawtooth'); },
  latch: () => { tone(1500, 900, 0.03, 0.09, 'square'); hiss(3500, 2500, 0.03, 0.12); },
  enemyThrow: (d, giant) => hiss(giant ? 200 : 500, giant ? 600 : 1500, giant ? 0.35 : 0.16, (giant ? 0.8 : 0.4) / (1 + d * 0.12)),
  step: () => hiss(2600, 1300, 0.09, 0.16),
  jump: () => hiss(900, 1700, 0.1, 0.15),
  land: () => { hiss(900, 300, 0.16, 0.5); tone(120, 50, 0.14, 0.4); },
  hook: () => { tone(300, 1100, 0.12, 0.16, 'square'); hiss(1500, 4000, 0.2, 0.25); },
  hit: () => { hiss(1500, 500, 0.12, 0.6); tone(620, 420, 0.09, 0.25, 'triangle'); },
  smash: (combo = 1) => { const f = 440 * 2 ** ((combo - 1) / 6); hiss(1200, 200, 0.35, 0.9); tone(f, f * 2, 0.16, 0.3, 'triangle'); },
  boom: () => { hiss(500, 90, 0.5, 1); tone(110, 40, 0.4, 0.7); },
  pick: () => { tone(520, 780, 0.12, 0.3, 'triangle'); setTimeout(() => tone(780, 1170, 0.18, 0.3, 'triangle'), 90); },
  wave: () => [392, 523, 659].forEach((f, i) => setTimeout(() => tone(f, f, 0.25, 0.3, 'triangle'), i * 130)),
  hurt: () => { hiss(600, 180, 0.25, 0.9); tone(170, 70, 0.22, 0.6); },
  tick: () => tone(660, 640, 0.1, 0.3, 'triangle'),
  go: () => tone(990, 980, 0.3, 0.35, 'triangle'),
  end: () => { tone(440, 220, 0.6, 0.35, 'triangle'); },
};
