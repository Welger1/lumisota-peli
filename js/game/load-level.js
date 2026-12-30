// Vaihtaa kentän: rakentaa sen datan, törmäykset, reittikartan ja piirrettävät mallit.
import { buildNav } from '../core/nav.js';
import { setSolids } from '../core/physics.js';
import { setLevel } from '../levels/active.js';
import { LevelKit } from '../levels/kit.js';
import { createWorld } from '../render/world.js';
import { clearField } from './round.js';

let world = null;

export function loadLevel(level, stage) {
  if (world) world.dispose();

  const kit = new LevelKit();
  level.build(kit);
  setSolids(kit.solids);
  buildNav(level.halfSize, level.playerStart.x, level.playerStart.z);
  setLevel(level);

  world = createWorld(level.theme, kit);
  stage.setWorld(world);
  clearField();
}
