import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CFG } from '../js/config.js';

const { counts, atOnce, bonusSeconds, throwPace } = CFG.wave;
const kinds = Object.keys(CFG.enemies);
const total = (wave) => kinds.reduce((sum, kind) => sum + counts[kind](wave), 0);

test('jokaisella lumiukkotyypillä on määrä joka aallossa', () => {
  for (const kind of kinds) {
    for (let wave = 1; wave <= 30; wave++) {
      const count = counts[kind](wave);
      assert.ok(Number.isInteger(count) && count >= 0, `${kind}, aalto ${wave}`);
    }
  }
});

test('aallot eivät helpotu', () => {
  for (let wave = 1; wave < 30; wave++) {
    assert.ok(total(wave + 1) >= total(wave), `aalto ${wave + 1}`);
    assert.ok(atOnce(wave + 1) >= atOnce(wave));
    assert.ok(throwPace(wave + 1) <= throwPace(wave));
  }
});

test('lisäaika mahtuu kelloon', () => {
  for (let wave = 1; wave <= 30; wave++) assert.ok(bonusSeconds(wave) < CFG.round.maxSeconds);
});
