// Apurit HTML-elementtien muuttamiseen. Sivua kosketaan vain, kun arvo oikeasti vaihtuu.

export const byId = (id) => document.getElementById(id);

const lastText = new Map();
const lastClass = new Map();

export function setText(id, value) {
  if (lastText.get(id) === value) return;
  lastText.set(id, value);
  byId(id).textContent = value;
}

export function setClass(id, name, isOn) {
  const key = `${id}.${name}`;
  if (lastClass.get(key) === isOn) return;
  lastClass.set(key, isOn);
  byId(id).classList.toggle(name, isOn);
}

export function createElement(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

// Näyttää elementin hetken ja häivyttää sen pois
export function flash(id, milliseconds) {
  const frames = [{ opacity: 1 }, { opacity: 0 }];
  byId(id).animate(frames, { duration: milliseconds, easing: 'ease-out' });
}
