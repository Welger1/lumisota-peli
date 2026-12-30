// Kenttä, jossa parhaillaan pelataan. Vain game/load-level.js vaihtaa sen.

export let level = null;

export function setLevel(next) {
  level = next;
}
