// Pikselipinnat laatikoille. Kuvat piirretään koodilla: 16 × 16 pikseliä metriä kohti.
// Arvot ovat harmaasävyjä, jotka kerrotaan laatikon omalla värillä.
import * as THREE from 'three';

const SIZE = 16;

// Aina samat satunnaisluvut, jotta pinnat näyttävät joka kerta samalta
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

// Jokainen funktio palauttaa pikselin (x, y) kirkkauden välillä 0..1
const PATTERNS = {
  plain: () => () => 1,

  // Vaakalautoja, joissa on saumat ja syitä
  planks(random) {
    const tones = Array.from({ length: 4 }, () => 0.82 + random() * 0.14);
    const joints = Array.from({ length: 4 }, () => Math.floor(random() * SIZE));
    return (x, y) => {
      const board = Math.floor(y / 4);
      if (y % 4 === 0) return 0.5;
      if (x === joints[board]) return 0.58;
      const grain = random() < 0.22 ? -0.1 : 0;
      return tones[board] + grain + random() * 0.05;
    };
  },

  // Pystysuuntainen kaarna tai veistetty hirsi
  log(random) {
    const stripes = Array.from({ length: SIZE }, () => 0.62 + random() * 0.36);
    return (x) => stripes[x] - (random() < 0.12 ? 0.16 : 0);
  },

  // Limitettyjä kiviä
  stone(random) {
    const tones = Array.from({ length: 6 }, () => 0.78 + random() * 0.18);
    return (x, y) => {
      const row = Math.floor(y / 8);
      const shifted = (x + row * 4) % SIZE;
      if (y % 8 === 0 || shifted % 8 === 0) return 0.5;
      const isTopEdge = y % 8 === 7;
      return tones[row * 2 + Math.floor(shifted / 8)] + (isTopEdge ? 0.08 : 0) - random() * 0.09;
    };
  },

  // Lattialaattoja
  tiles(random) {
    return (x, y) => {
      if (x % 8 === 0 || y % 8 === 0) return 0.55;
      const isDark = (Math.floor(x / 8) + Math.floor(y / 8)) % 2;
      return (isDark ? 0.7 : 0.94) - random() * 0.07;
    };
  },

  cloth: (random) => (x, y) => 0.86 + ((x + y) % 2) * 0.07 - random() * 0.08,

  // Jää: vaaleita halkeamia ja himmeitä kerroksia
  ice(random) {
    const cracks = Array.from({ length: 3 }, () => ({
      start: Math.floor(random() * SIZE),
      slope: random() < 0.5 ? 1 : -1,
    }));
    return (x, y) => {
      const isCrack = cracks.some(({ start, slope }) => {
        const bend = Math.floor(y / 5) % 2;
        return (start + slope * y + bend + SIZE * 2) % SIZE === x;
      });
      return isCrack ? 1 : 0.74 + ((x * 3 + y * 5) % 7) * 0.015 + random() * 0.05;
    };
  },

  // Murtunut vanha kivi
  rubble(random) {
    const cells = Array.from({ length: 9 }, () => ({
      x: random() * SIZE,
      y: random() * SIZE,
      tone: 0.66 + random() * 0.3,
    }));
    return (x, y) => {
      const wrap = (d) => Math.min(Math.abs(d), SIZE - Math.abs(d));
      const near = cells
        .map((cell) => ({ tone: cell.tone, d: Math.hypot(wrap(x - cell.x), wrap(y - cell.y)) }))
        .sort((a, b) => a.d - b.d);
      return near[1].d - near[0].d < 0.9 ? 0.42 : near[0].tone - random() * 0.08;
    };
  },

  // Kaiverrettu vinoruutukuvio
  carved(random) {
    return (x, y) => {
      const distance = Math.abs((x % 8) - 3.5) + Math.abs((y % 8) - 3.5);
      if (distance > 3.2 && distance < 4.4) return 0.6;
      return (distance < 1.2 ? 1 : 0.88) - random() * 0.05;
    };
  },
};

const NAMES = Object.keys(PATTERNS);
export const textureLayer = (name) => Math.max(0, NAMES.indexOf(name));

// Kaikki pinnat samassa kuvapinossa, joten ne voidaan piirtää yhdellä kutsulla
export function createBlockTextures() {
  const data = new Uint8Array(SIZE * SIZE * 4 * NAMES.length);
  NAMES.forEach((name, layer) => {
    const pixel = PATTERNS[name](createRandom(layer * 97 + 11));
    for (let i = 0; i < SIZE * SIZE; i++) {
      const tone = Math.min(1, pixel(i % SIZE, Math.floor(i / SIZE)));
      const start = (layer * SIZE * SIZE + i) * 4;
      data.fill(Math.round(tone * 255), start, start + 3);
      data[start + 3] = 255;
    }
  });
  const texture = new THREE.DataArrayTexture(data, SIZE, SIZE, NAMES.length);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

// Valaistu materiaali, joka lukee pinnan paikan laatikon paikasta eikä sen koosta.
// Näin pikselit ovat yhtä suuria kaikissa laatikoissa niiden koosta riippumatta.
export function createTexturedMaterial(textures) {
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.blockTextures = { value: textures };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float layer;
        varying vec3 vSurface;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 place = (instanceMatrix * vec4(position, 1.0)).xyz;
        vec2 surface = abs(normal.x) > 0.5 ? place.zy : abs(normal.y) > 0.5 ? place.xz : place.xy;
        vSurface = vec3(surface, layer);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform highp sampler2DArray blockTextures;
        varying vec3 vSurface;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 stacked = vec3(vSurface.xy, floor(vSurface.z + 0.5));
        diffuseColor.rgb *= texture(blockTextures, stacked).rgb;`,
      );
  };
  return material;
}
