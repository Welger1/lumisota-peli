// Tarina: kentät pelataan järjestyksessä, ja eteneminen tallentuu selaimen muistiin.
// Kun Kalma on voitettu, peli on läpäisty ja kaikki kentät voi valita vapaasti.
import { store } from '../core/store.js';
import { levels } from '../levels/index.js';

const POSITION = 'lumisota-tarina-kentta';
const SCORE = 'lumisota-tarina-pisteet';
const BEST = 'lumisota-ennatys-tarina';
const COMPLETED = 'lumisota-lapaisty';

export const isCompleted = () => store.getNumber(COMPLETED, 0) === 1;

export const storyPosition = () =>
  Math.min(Math.max(0, store.getNumber(POSITION, 0)), levels.length - 1);

export const storyLevel = () => levels[storyPosition()];
export const storyScore = () => store.getNumber(SCORE, 0);
export const storyBest = () => store.getNumber(BEST, 0);

// Pelaaja pääsi uuteen kenttään. Seuraava yritys alkaa siitä.
export function saveProgress(level, score) {
  store.set(POSITION, levels.indexOf(level));
  store.set(SCORE, score);
}

export function resetStory() {
  store.set(POSITION, 0);
  store.set(SCORE, 0);
}

export const unlockLevels = () => store.set(COMPLETED, 1);

export function completeStory(score) {
  unlockLevels();
  store.set(BEST, Math.max(score, storyBest()));
  resetStory();
}
