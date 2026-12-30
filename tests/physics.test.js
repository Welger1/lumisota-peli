import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canSee, makeSolid, overlap, rayBox, raycast, setSolids } from '../js/core/physics.js';

const box = makeSolid(-1, 0, -1, 1, 2, 1);

test('säde osuu laatikkoon oikealla etäisyydellä', () => {
  assert.equal(rayBox(-5, 1, 0, 1, 0, 0, box), 4);
});

test('säde menee ohi, jos se kulkee vierestä tai poispäin', () => {
  assert.equal(rayBox(-5, 3, 0, 1, 0, 0, box), Infinity);
  assert.equal(rayBox(-5, 1, 0, -1, 0, 0, box), Infinity);
});

test('grow kasvattaa laatikkoa pallon säteen verran', () => {
  assert.equal(rayBox(-5, 2.1, 0, 1, 0, 0, box), Infinity);
  assert.ok(rayBox(-5, 2.1, 0, 1, 0, 0, box, 0.2) < Infinity);
});

test('raycast löytää lähimmän laatikon', () => {
  const near = makeSolid(2, 0, -1, 3, 2, 1);
  const far = makeSolid(6, 0, -1, 7, 2, 1);
  setSolids([far, near]);
  const hit = raycast(0, 1, 0, 1, 0, 0, 100);
  assert.equal(hit.box, near);
  assert.equal(hit.t, 2);
});

test('seinä estää näkyvyyden', () => {
  setSolids([box]);
  assert.equal(canSee(-5, 1, 0, 5, 1, 0), false);
  assert.equal(canSee(-5, 3, 0, 5, 3, 0), true);
});

test('hahmo on päällekkäin laatikon kanssa vain sen sisällä', () => {
  setSolids([box]);
  assert.equal(overlap(0, 1, 0, 0.35, 1.75), box);
  assert.equal(overlap(0, 2, 0, 0.35, 1.75), null); // seisoo laatikon päällä
});
