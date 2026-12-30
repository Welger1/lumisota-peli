// Valaistus ja tunnelma. Kenttä valitsee yhden näistä tai määrittelee oman.

// Ilmassa leijuvat hiutaleet: määrä, putoamisnopeus, ajelehtiminen, koko ja väri
const SNOWFALL = { count: 1400, fall: 2.1, drift: 1, size: 0.05, color: [0.95, 0.97, 1.0, 0.75] };

export const winterDusk = {
  // Taivaan värit [punainen, vihreä, sininen] väliltä 0..1: taivaanranta, keskikorkeus ja yläosa
  sky: { horizon: [0.93, 0.6, 0.52], middle: [0.55, 0.55, 0.78], top: [0.17, 0.27, 0.52] },
  fog: { color: 0xc99aa6, near: 45, far: 150 },
  ground: 0xdfe8fa,
  ambient: { sky: 0x9db8f2, ground: 0x8794bd, strength: 2.1 },
  sun: { color: 0xffb48a, strength: 2.6, x: -34, y: 40, z: 52 },
  glowStrength: 1, // lamppujen valoläikät
  air: SNOWFALL,
};

export const frostyMorning = {
  sky: { horizon: [1.0, 0.86, 0.7], middle: [0.66, 0.82, 0.95], top: [0.27, 0.5, 0.8] },
  fog: { color: 0xf0dcc8, near: 60, far: 190 },
  ground: 0xf3f6ff,
  ambient: { sky: 0xb9d6ff, ground: 0xa9b4d6, strength: 2.0 },
  sun: { color: 0xffdca8, strength: 3.0, x: 46, y: 38, z: 34 },
  glowStrength: 0.25,
  air: { ...SNOWFALL, count: 500 },
};

// Kirkon sisätila: kuunvalo ikkunoista ja lämmin kynttilänvalo
export const candlelit = {
  sky: { horizon: [0.05, 0.05, 0.09], middle: [0.04, 0.05, 0.1], top: [0.03, 0.04, 0.09] },
  fog: { color: 0x1d1420, near: 30, far: 150 },
  ground: 0x4a3626,
  ambient: { sky: 0xc9b2a0, ground: 0x6b4a34, strength: 1.35 },
  sun: { color: 0xa9bcff, strength: 1.5, x: -44, y: 48, z: 12 },
  glowStrength: 0.8,
  air: { count: 700, fall: 0.12, drift: 0.25, size: 0.022, color: [1.0, 0.82, 0.55, 0.5] }, // pöly
};

// Jäätynyt krypta: kylmä kuunvalo holvin aukosta ja lunta, joka leijuu hitaasti alas
export const frozenCrypt = {
  sky: { horizon: [0.02, 0.04, 0.08], middle: [0.02, 0.04, 0.09], top: [0.03, 0.06, 0.12] },
  fog: { color: 0x0c1a2e, near: 24, far: 120 },
  ground: 0x232c3d,
  ambient: { sky: 0x86b4e6, ground: 0x2a3050, strength: 1.25 },
  sun: { color: 0xb4e0ff, strength: 1.7, x: 12, y: 60, z: 20 },
  glowStrength: 0.7,
  air: { count: 1100, fall: 0.7, drift: 0.35, size: 0.035, color: [0.8, 0.94, 1.0, 0.7] },
};
