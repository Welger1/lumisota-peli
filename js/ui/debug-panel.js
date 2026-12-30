// Kehittäjän tiedot. Avaa peli osoitteessa, jonka lopussa on #debug.
// Silloin pelin osat ovat myös selaimen konsolissa nimellä peli, esimerkiksi peli.game.giants = 3.
import { byId } from './dom.js';

const INTERVAL = 0.25;
let isOn = false;
let parts = null;
let elapsed = 0;
let frames = 0;

export function initDebugPanel(gameParts) {
  isOn = location.hash === '#debug';
  if (!isOn) return;
  parts = gameParts;
  window.peli = gameParts;
  byId('debug').hidden = false;
}

export function updateDebugPanel(frameSeconds) {
  if (!isOn) return;
  elapsed += frameSeconds;
  frames += 1;
  if (elapsed < INTERVAL) return;
  const { game, player, stage, enemies } = parts;
  const place = [player.x, player.y, player.z].map((n) => n.toFixed(1)).join(' ');
  const { calls, triangles } = stage.renderer.info.render;
  byId('debug').textContent = [
    `ruutuja/s ${Math.round(frames / elapsed)}`,
    `tarkkuus ${stage.quality.ratio.toFixed(2)}`,
    `piirtokutsut ${calls}, kolmiot ${triangles}`,
    `tila ${game.status}, aalto ${game.wave}`,
    `pelaaja ${place}`,
    `maassa ${player.grounded}, koukku ${player.hook.on}`,
    `lumiukkoja ${enemies.filter((e) => e.alive).length}`,
  ].join('\n');
  elapsed = 0;
  frames = 0;
}
