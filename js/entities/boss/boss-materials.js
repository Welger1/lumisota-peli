// Kalman pinnat. Sävyt ovat tummia, koska valtaistuimen ja sydämen valot kirkastavat ne.
import * as THREE from 'three';
import { glossy, matte } from '../../core/clay.js';

const WET = 0x3f5a58; // kostean ihon kiilto

export const flesh = glossy(0x4b665e, 0.07, 24, WET);
export const paleFlesh = glossy(0x6d837d, 0.07, 24, WET);
export const rot = glossy(0x34483a, 0.07, 18, WET);
export const raw = glossy(0x5e2430, 0.14, 30, WET); // paljas lihas
export const bone = matte(0x9c9072, 0.1);
export const ice = glossy(0x3f82b8, 0.24, 90);
export const darkIce = glossy(0x1c4674, 0.26, 90);
export const vein = new THREE.MeshBasicMaterial({ color: 0x3fb4e0, fog: false }); // routasuonet
export const cloth = matte(0x35244a, 0.13, true);
export const lining = matte(0x241832, 0.12, true);
export const scarf = matte(0x561722, 0.1, true);
export const iron = glossy(0x2c313d, 0.08, 50, 0x6a7890);
export const coal = matte(0x0e1118);
export const carrot = matte(0xb5561f, 0.18);

export const glowing = (color) => new THREE.MeshBasicMaterial({ color, fog: false });
