// Omat äänet ja musiikki.
//
// 1. Kopioi äänitiedosto (mp3 tai ogg) tähän kansioon.
// 2. Lisää rivi alle. Nimi vasemmalla on pelin ääni ja oikealla on tiedosto.
// 3. Jos ääntä ei ole luettelossa, peli käyttää koodilla tehtyä ääntä.
//
// Voimakkuutta voi säätää näin: bell: { file: 'kello.mp3', volume: 0.6 }

export const SOUND_FILES = {
  // Pelaaja: step, jump, land, hook, hurt
  // Aseet: launch, latch, bow, enemyThrow, hit, smash, boom
  // Kierros: pick, wave, waveDone, tick, end, key, chest
  // Kirkko ja kellari: doors, bell, creak, crash
  // Pomo: heartbeat, roar, stomp, slam, iceBreak, bossHurt, bossDeath
  //
  // bell: 'kello.mp3',
};

export const MUSIC_FILES = {
  // Kentän tunnus: senaatintori, lahio, kirkko, kellari.
  //
  // kirkko: { file: 'kirkko.mp3', volume: 0.4 },
};
