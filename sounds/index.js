// Omat äänet ja musiikki. Ohjeet ja äänten nimet ovat tiedostossa sounds/README.md.
//
// Vasemmalla on pelin äänen nimi ja oikealla tiedoston koko nimi päätteineen.
// volume säätää voimakkuutta: 1 on tavallinen, 0.5 hiljaisempi ja 1.5 kovempi.

export const SOUND_FILES = {
  bell: { file: 'kello.mp3', volume: 1.2 },
  roar: { file: 'karjunta.mp3', volume: 1.2 },
  laugh: { file: 'nauru.mp3', volume: 1.6 },
  title: { file: 'nimikyltti.mp3', volume: 1 },
};

// Vasemmalla on kentän tunnus: senaatintori, lahio, kirkko tai kellari.
// loopFrom on kohta sekunteina, josta kappale jatkuu loputtuaan.
export const MUSIC_FILES = {
  // Rummut alkavat kohdassa 10,4 s eli juuri, kun esittelyklippi loppuu
  kellari: { file: 'taistelu.mp3', volume: 0.25, loopFrom: 10.4 },
};
