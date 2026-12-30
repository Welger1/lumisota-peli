// Vaihtaa kentän: rakentaa sen datan, törmäykset, reittikartan ja piirrettävät mallit.
import { buildNav } from '../core/nav.js';
import { setEcho } from '../core/audio.js';
import { setSolids } from '../core/physics.js';
import { placeBoss } from '../entities/boss/boss.js';
import { placeDoors } from '../entities/doors.js';
import { placeHanging } from '../entities/hanging.js';
import { dressEnemies } from '../entities/enemies.js';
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
  setLevel(level);
  world = createWorld(level.theme, kit);
  placeHanging(world);
  buildNav(level.halfSize, level.playerStart.x, level.playerStart.z);
  stage.setWorld(world);
  placeBoss(stage.scene);
  dressEnemies(level.enemyStyle);
  setEcho(level.echo ?? 0);
  placeDoors();
  clearField();
}
