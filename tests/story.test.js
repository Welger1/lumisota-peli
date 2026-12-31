// Tarina: kentät johtavat toisiinsa järjestyksessä, ja jokaisesta pääsee eteenpäin.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import {
  completeStory,
  isCompleted,
  resetStory,
  saveProgress,
  storyBest,
  storyLevel,
  storyScore,
} from '../js/game/story.js';
import { levels } from '../js/levels/index.js';

const memory = new Map();
globalThis.localStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, String(value)),
};
beforeEach(() => memory.clear());

test('Jokaisen kentän uloskäynti vie tarinan seuraavaan kenttään', () => {
  levels.forEach(({ name, exit }, i) => {
    const isLast = i === levels.length - 1;
    assert.equal(Boolean(exit.isEnding), isLast, name);
    if (!isLast) assert.equal(exit.to, levels[i + 1].id, name);
    assert.ok(exit.goal, `${name}: ohje uloskäynnille puuttuu`);
  });
});

test('Tarinan kentissä on kolme aaltoa, ja lopussa odottaa pomo', () => {
  const last = levels.at(-1);
  for (const level of levels) {
    if (level === last) assert.ok(level.boss);
    else assert.equal(level.exit.afterWave, 3, level.name);
  }
});

test('Aallot vaikeutuvat kentästä toiseen', () => {
  const extra = levels.filter((level) => !level.boss).map((level) => level.extraWaves ?? 0);
  for (let i = 1; i < extra.length; i++) assert.ok(extra[i] > extra[i - 1]);
});

test('Eteneminen tallentuu ja läpäisy avaa kentät', () => {
  assert.equal(storyLevel(), levels[0]);
  saveProgress(levels[2], 4200);
  assert.equal(storyLevel(), levels[2]);
  assert.equal(storyScore(), 4200);
  assert.equal(isCompleted(), false);
  completeStory(9000);
  assert.equal(isCompleted(), true);
  assert.equal(storyBest(), 9000);
  assert.equal(storyLevel(), levels[0]);
  saveProgress(levels[1], 10);
  resetStory();
  assert.equal(storyLevel(), levels[0]);
  assert.equal(isCompleted(), true);
});
