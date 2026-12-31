// Kierroksen tila yhdessä paikassa. Säännöt ovat tiedostoissa round.js, combat.js ja update.js.
import { CFG } from '../config.js';

export const game = {
  // menu = alkuvalikko, count = lähtölaskenta, play = peli käynnissä, pause = tauko, over = loppu,
  // travel = siirtymä kentästä toiseen, cutscene = pomon esittely
  status: 'menu',
  resumeTo: 'play', // tila, johon tauolta palataan
  timeLeft: 0,
  countdown: 0,
  clock: 0, // pelattu aika animaatioita varten
  wave: 0,
  wavesWon: 0,
  wavesBefore: 0, // aiemmissa kentissä voitetut aallot vapaassa pelissä
  isStory: true, // tarina vai vapaa peli
  isCleared: false, // tarinan kentän kaikki aallot on voitettu
  homeLevel: null, // kenttä, josta uusi yritys alkaa
  startScore: 0, // pisteet, joilla tarinan kenttä alkoi
  restTime: 0, // tauko aaltojen välissä
  score: 0,
  combo: 1,
  comboTime: 0,
  giants: 0,
  smashed: 0,
  thrown: 0,
  hits: 0,
  shake: 0, // kameran tärähdys osumasta
};

export const isActive = () => game.status === 'play' || game.status === 'count';

export function resetGame() {
  Object.assign(game, {
    status: 'count',
    timeLeft: CFG.round.seconds,
    countdown: CFG.round.countdown + 0.99,
    wave: 0,
    wavesWon: 0,
    wavesBefore: 0,
    restTime: 0,
    isCleared: false,
    score: game.startScore,
    combo: 1,
    comboTime: 0,
    giants: CFG.giant.atStart,
    smashed: 0,
    thrown: 0,
    hits: 0,
    shake: 0,
  });
}
