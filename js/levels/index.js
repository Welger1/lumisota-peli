// Kentät tarinan järjestyksessä. Lisää uusi kenttä tähän, niin se tulee tarinaan ja valikkoon.
import { kellari } from './kellari.js';
import { kirkko } from './kirkko.js';
import { lahio } from './lahio.js';
import { senaatintori } from './senaatintori.js';

export const levels = [lahio, senaatintori, kirkko, kellari];

export const findLevel = (id) => levels.find((level) => level.id === id);
