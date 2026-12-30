import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createQuality } from '../js/render/quality.js';

// frameTime(ratio) kertoo, kauanko ruutu kestää annetulla tarkkuudella
function settle(frameTime, start = 1.75) {
  const quality = createQuality(start);
  for (let i = 0; i < 3000; i++) quality.addFrame(frameTime(quality.ratio));
  return quality.ratio;
}

test('nopealla koneella kuva pysyy terävänä', () => {
  assert.equal(
    settle(() => 1 / 60),
    1.75,
  );
});

test('jos selain rajoittaa ruutuja, terävä kuva palautetaan', () => {
  assert.equal(
    settle(() => 0.0285),
    1.75,
  );
});

test('satunnainen vaihtelu ei hämää', () => {
  let i = 0;
  const wobbly = () => 0.028 + 0.004 * Math.sin(i++ / 17);
  assert.equal(settle(wobbly), 1.75);
});

test('hitaalla näytönohjaimella tarkkuus laskee', () => {
  const heavy = (ratio) => Math.max(1 / 60, 0.04 * (ratio / 1.75) ** 2);
  assert.ok(settle(heavy) < 1.4);
});
