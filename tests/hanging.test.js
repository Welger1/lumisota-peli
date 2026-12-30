// Pudotettavat esineet: putoava kattokruunu jättää reitit auki ja törmäykset ennalleen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addSolids, removeSolids, setSolids, solids } from '../js/core/physics.js';
import { HANGING_PIECES } from '../js/levels/hanging-pieces.js';
import { levels } from '../js/levels/index.js';
import { LevelKit } from '../js/levels/kit.js';

const withItems = levels.filter((level) => level.hanging);

function solidsOf(item, state) {
  const kit = new LevelKit({ hasGround: false });
  HANGING_PIECES[item.kind][state](kit, item);
  return kit.solids;
}

test('Törmäyslaatikot voi lisätä ja poistaa ilman jälkiä', () => {
  const fixed = [{ id: 1 }, { id: 2 }];
  setSolids([...fixed]);
  const extra = [{ id: 3 }, { id: 4 }];
  addSolids(extra);
  assert.equal(solids.length, 4);
  removeSolids(extra);
  assert.deepEqual([...solids], fixed);
});

for (const level of withItems) {
  test(`${level.name}: esineet roikkuvat pään yläpuolella ja romu jää lattialle`, () => {
    for (const item of level.hanging) {
      for (const solid of solidsOf(item, 'whole'))
        assert.ok(solid.y0 > 4, 'esine on liian alhaalla');
      for (const solid of solidsOf(item, 'wreck'))
        assert.ok(solid.y1 < 2, 'romukasa on liian korkea');
      assert.ok(item.ceiling > item.y, 'katto on esineen alapuolella');
    }
  });
}
