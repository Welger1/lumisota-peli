// Nämä testit ajetaan jokaiselle kentälle, joten uuden kentän virheet löytyvät heti.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CFG } from '../js/config.js';
import { buildNav, isWalkable } from '../js/core/nav.js';
import { overlap, rayBox, raycast, setSolids } from '../js/core/physics.js';
import { findLevel, levels } from '../js/levels/index.js';
import { HANGING_PIECES } from '../js/levels/hanging-pieces.js';
import { LevelKit } from '../js/levels/kit.js';

test('kenttien tunnukset ovat erilaisia', () => {
  assert.equal(new Set(levels.map((level) => level.id)).size, levels.length);
});

for (const level of levels) {
  test(`kenttä "${level.name}"`, async (t) => {
    const kit = new LevelKit();
    level.build(kit);
    for (const item of level.hanging ?? []) {
      const { wreck, whole } = HANGING_PIECES[item.kind];
      wreck(new LevelKit({ hasGround: false }), item);
      const propKit = new LevelKit({ hasGround: false });
      whole(propKit, item);
      kit.solids.push(...propKit.solids);
    }
    setSolids(kit.solids);
    const { playerStart: start, spawns, pickups, edge, halfSize } = level;
    buildNav(halfSize, start.x, start.z);

    await t.test('kaikki tiedot ovat mukana', () => {
      for (const key of ['id', 'name', 'intro', 'bestScoreKey', 'theme', 'menuCamera', 'menuCast'])
        assert.ok(level[key], key);
    });

    await t.test('laatikoiden mitat ovat kelvollisia', () => {
      for (const box of [...kit.blocks, ...kit.lamps]) {
        const numbers = [box.x, box.y, box.z, box.w, box.h, box.d, box.color];
        assert.ok(numbers.every(Number.isFinite), JSON.stringify(box));
        assert.ok(box.w > 0 && box.h > 0 && box.d > 0, JSON.stringify(box));
      }
    });

    await t.test('pelaaja ei aloita seinän sisältä', () => {
      const { radius, height } = CFG.player;
      assert.equal(overlap(start.x, start.y + 0.001, start.z, radius, height), null);
    });

    await t.test('lumiukot pääsevät syntypaikoistaan pelaajan luo', () => {
      assert.ok(spawns.length >= 4);
      for (const { x, z } of spawns) assert.ok(isWalkable(x, z), `syntypaikka ${x}, ${z}`);
    });

    await t.test('valikon kameran edessä ei ole estettä', () => {
      const { position: from, target } = level.menuCamera;
      for (const swing of [-1, -0.5, 0, 0.5, 1]) {
        const eye = [from.x + swing * from.sway, from.y, from.z];
        const to = [target.x + swing * target.sway, target.y, target.z];
        const direction = eye.map((start, i) => to[i] - start);
        const length = Math.hypot(...direction);
        for (const box of kit.blocks) {
          const half = { x: box.w / 2, y: box.h / 2, z: box.d / 2 };
          const bounds = {
            x0: box.x - half.x,
            x1: box.x + half.x,
            y0: box.y - half.y,
            y1: box.y + half.y,
            z0: box.z - half.z,
            z1: box.z + half.z,
          };
          const distance = rayBox(...eye, ...direction, bounds) * length;
          assert.ok(distance > 5, `laatikko ${box.x}, ${box.y}, ${box.z} on kameran edessä`);
        }
      }
    });

    await t.test('ovi johtaa olemassa olevaan kenttään', () => {
      if (level.exit) assert.ok(findLevel(level.exit.to));
    });

    await t.test('kerättävät laskeutuvat jonkin pinnan päälle', () => {
      assert.ok(pickups.length > CFG.pickups.atOnce);
      for (const { x, z, from } of pickups) {
        assert.ok(Math.abs(x) < edge && Math.abs(z) < edge, `paikka ${x}, ${z} on kentän ulkona`);
        const hit = raycast(x, from, z, 0, -1, 0, 40);
        assert.ok(hit.box && hit.t > 0, `paikka ${x}, ${z}`);
      }
    });
  });
}
