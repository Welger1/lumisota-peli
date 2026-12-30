// Valaistus ja tunnelma. Kenttä valitsee yhden näistä tai määrittelee oman.

export const winterDusk = {
  // Taivaan värit [punainen, vihreä, sininen] väliltä 0..1: taivaanranta, keskikorkeus ja yläosa
  sky: { horizon: [0.93, 0.6, 0.52], middle: [0.55, 0.55, 0.78], top: [0.17, 0.27, 0.52] },
  fog: { color: 0xc99aa6, near: 45, far: 150 },
  ground: 0xdfe8fa,
  ambient: { sky: 0x9db8f2, ground: 0x8794bd, strength: 2.1 },
  sun: { color: 0xffb48a, strength: 2.6, x: -34, y: 40, z: 52 },
  snowflakes: 1400,
};
