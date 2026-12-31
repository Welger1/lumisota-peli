// Valikko: alku, tauko ja kierroksen loppu sekä asetukset.
import { input } from '../core/input.js';
import { store } from '../core/store.js';
import { byId, createElement } from './dom.js';

const SENSITIVITY = 'lumisota-herkkyys';

// onStart: Pelaa-nappi, onLevel(id): kenttä vaihtui, onRestart: tarina alkaa alusta
export function initMenu({ onStart, onLevel, onRestart }) {
  byId('play').onclick = onStart;
  byId('restart').onclick = onRestart;
  initSensitivity();
  byId('level').onchange = () => onLevel(byId('level').value);
}

function initSensitivity() {
  const slider = byId('sens');
  input.sensitivity = store.getNumber(SENSITIVITY, 1);
  slider.value = input.sensitivity;
  slider.oninput = () => {
    input.sensitivity = Number(slider.value);
    store.set(SENSITIVITY, slider.value);
  };
}

// Kentät, joista pelaaja saa valita. Valinta näkyy vasta, kun peli on läpäisty.
export function setLevelChoices(levels, currentId) {
  const picker = byId('level');
  picker.replaceChildren(...levels.map((level) => new Option(level.name, level.id)));
  picker.value = currentId;
}

// Tarinan kentät ja pelaajan paikka niissä. position on null vapaassa pelissä.
// areNamesKnown näyttää myös niiden kenttien nimet, joihin pelaaja ei ole vielä päässyt.
export function setStages(levels, position, areNamesKnown) {
  const hasStory = position !== null;
  byId('stages').dataset.hidden = String(!hasStory);
  byId('restart').dataset.hidden = String(
    !hasStory || position === 0 || position === levels.length,
  );
  if (!hasStory) return;
  const items = levels.map(({ name }, i) => {
    const isFound = areNamesKnown || i <= position;
    const item = createElement('li', isFound ? name : '???');
    item.className = i < position ? 'done' : i === position ? 'now' : '';
    return item;
  });
  byId('stages').replaceChildren(...items);
}

export function showMenu({ title, lead, button, stats = [], keepHud = false }) {
  byId('title').textContent = title;
  byId('lead').textContent = lead;
  byId('play').textContent = button;
  byId('play').disabled = false;
  byId('stats').hidden = stats.length === 0;
  byId('keys').hidden = stats.length > 0; // tuloksille jää tilaa pienessäkin ikkunassa
  byId('stats').replaceChildren(...stats.map(createStat));
  // Kenttää ei voi vaihtaa kesken kierroksen, ja valinta näkyy vasta, kun kenttiä on useita
  byId('level-row').hidden = keepHud || byId('level').options.length < 2;
  for (const id of ['stages', 'restart']) {
    byId(id).hidden = keepHud || byId(id).dataset.hidden === 'true';
  }
  byId('menu').hidden = false;
  byId('hud').hidden = !keepHud;
  byId('menu').scrollTop = 0;
  byId('play').focus({ preventScroll: true });
}

function createStat([name, value]) {
  const box = document.createElement('div');
  box.append(createElement('dt', name), createElement('dd', value));
  return box;
}

export function hideMenu() {
  byId('menu').hidden = true;
  byId('hud').hidden = false;
}

export function showNote(text) {
  byId('note').textContent = text;
}
