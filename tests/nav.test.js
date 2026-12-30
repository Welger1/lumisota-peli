import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildNav, canStep, flowDirection, isWalkable, updateNav } from '../js/core/nav.js';
import { makeSolid, setSolids } from '../js/core/physics.js';

// Kävelee kartan ohjaamana ja palauttaa lopullisen etäisyyden kohteeseen
function walk(from, target, steps = 2000) {
  updateNav(target.x, target.z);
  const place = { ...from };
  const direction = { x: 0, z: 0 };
  for (let i = 0; i < steps; i++) {
    flowDirection(place.x, place.z, direction);
    place.x += direction.x * 0.05;
    place.z += direction.z * 0.05;
  }
  return Math.hypot(place.x - target.x, place.z - target.z);
}

test('reitti kiertää seinän', () => {
  setSolids([makeSolid(-1, 0, -8, 1, 3, 6)]);
  buildNav(10, 5, 0);
  assert.equal(isWalkable(0, 0), false);
  assert.ok(walk({ x: -5, z: 0 }, { x: 5, z: 0 }) < 1.5);
});

test('matala porras kelpaa, korkea ei', () => {
  setSolids([makeSolid(2, 0, -10, 10, 0.4, 10), makeSolid(-10, 0, -10, -2, 1.2, 10)]);
  buildNav(10, 0, 0);
  assert.equal(canStep(0.5, 0.5, 3.5, 0.5), true);
  assert.equal(isWalkable(-5, 0), false);
});

test('katolla olevan pelaajan alle tullaan mahdollisimman lähelle', () => {
  setSolids([makeSolid(3, 0, -2, 7, 4, 2)]);
  buildNav(10, -5, 0);
  assert.ok(walk({ x: -5, z: 0 }, { x: 5, z: 0 }) < 4);
});
