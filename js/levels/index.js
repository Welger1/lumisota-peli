// Luettelo kentistä. Lisää uusi kenttä tähän, niin se tulee valikkoon.
import { kellari } from './kellari.js';
import { kirkko } from './kirkko.js';
import { lahio } from './lahio.js';
import { senaatintori } from './senaatintori.js';

export const levels = [senaatintori, lahio, kirkko, kellari];

export const findLevel = (id) => levels.find((level) => level.id === id);
