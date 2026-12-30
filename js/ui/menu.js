// Valikko: alku, tauko ja kierroksen loppu sekä asetukset.
import { input } from '../core/input.js';
import { store } from '../core/store.js';
import { byId, createElement } from './dom.js';

const SENSITIVITY = 'lumisota-herkkyys';

// levels: kaikki kentät, onStart: Pelaa-nappi, onLevel(level): kenttä vaihtui
export function initMenu({ levels, onStart, onLevel }) {
  byId('play').onclick = onStart;
  initSensitivity();
  initLevelPicker(levels, onLevel);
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

function initLevelPicker(levels, onLevel) {
  const picker = byId('level');
  const options = levels.map((level) => new Option(level.name, level.id));
  picker.replaceChildren(...options);
  picker.onchange = () => onLevel(levels.find((level) => level.id === picker.value));
}

export function showMenu({ title, lead, button, stats = [], keepHud = false }) {
  byId('title').textContent = title;
  byId('lead').textContent = lead;
  byId('play').textContent = button;
  byId('play').disabled = false;
  byId('stats').hidden = stats.length === 0;
  byId('stats').replaceChildren(...stats.map(createStat));
  // Kenttää ei voi vaihtaa kesken kierroksen, ja valinta näkyy vasta, kun kenttiä on useita
  byId('level-row').hidden = keepHud || byId('level').options.length < 2;
  byId('menu').hidden = false;
  byId('hud').hidden = !keepHud;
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
