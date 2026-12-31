// Omat äänitiedostot: nimet ovat pelin tuntemia ja tiedostot löytyvät kansiosta.
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { synth } from '../js/core/synth.js';
import { levels } from '../js/levels/index.js';
import { MUSIC_FILES, SOUND_FILES } from '../sounds/index.js';

const fileOf = (entry) => (typeof entry === 'string' ? entry : entry.file);
const exists = (file) => existsSync(new URL(`../sounds/${file}`, import.meta.url));

test('Jokainen oma ääni korvaa pelin tunteman äänen', () => {
  for (const [name, entry] of Object.entries(SOUND_FILES)) {
    assert.ok(synth[name], `Peli ei tunne ääntä ${name}`);
    assert.ok(exists(fileOf(entry)), `Tiedosto ${fileOf(entry)} puuttuu kansiosta sounds/`);
  }
});

test('Jokainen musiikki kuuluu johonkin kenttään', () => {
  const ids = levels.map((level) => level.id);
  for (const [name, entry] of Object.entries(MUSIC_FILES)) {
    assert.ok(ids.includes(name), `Kenttää ${name} ei ole`);
    assert.ok(exists(fileOf(entry)), `Tiedosto ${fileOf(entry)} puuttuu kansiosta sounds/`);
  }
});

test('Äänitiedostot ovat tarpeeksi pieniä nopeaan lataukseen', () => {
  const size = (file) => statSync(new URL(`../sounds/${file}`, import.meta.url)).size / 1e6;
  for (const entry of Object.values(SOUND_FILES)) assert.ok(size(fileOf(entry)) < 1, fileOf(entry));
  for (const entry of Object.values(MUSIC_FILES)) assert.ok(size(fileOf(entry)) < 6, fileOf(entry));
});
