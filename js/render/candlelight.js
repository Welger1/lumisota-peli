// Kynttilöiden liekit, niiden hehku ja ikkunoista lankeavat valokiilat.
import * as THREE from 'three';

const WHITE = new THREE.Color(0xfff3c0);

const FLICKER = `
  float flicker(float seed, float time) {
    return 0.82 + 0.12 * sin(time * 9.0 + seed * 7.1) + 0.06 * sin(time * 23.0 + seed * 3.7);
  }`;

// Liekit ovat pieniä laatikoita, jotka lepattavat näytönohjaimella
export function createFlames(candles, clock) {
  const geometry = new THREE.BoxGeometry(0.09, 0.2, 0.09).translate(0, 0.1, 0);
  const material = new THREE.MeshBasicMaterial({ fog: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = clock;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float time;${FLICKER}`)
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = position;
        float seed = instanceMatrix[3].x + instanceMatrix[3].z * 1.7;
        transformed.y *= flicker(seed, time) * 1.15;
        transformed.x += sin(time * 5.0 + seed) * 0.05 * position.y;`,
      );
  };
  const mesh = new THREE.InstancedMesh(geometry, material, candles.length);
  const matrix = new THREE.Matrix4();
  const tint = new THREE.Color();
  candles.forEach(({ x, y, z, size, color }, i) => {
    mesh.setColorAt(i, tint.set(color).lerp(WHITE, 0.45));
    mesh.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(x, y, z));
  });
  mesh.frustumCulled = false;
  return mesh;
}

// Pehmeä valokehä jokaisen liekin ympärillä
export function createHalos(candles, clock, viewHeight) {
  const positions = new Float32Array(candles.length * 3);
  const sizes = new Float32Array(candles.length);
  const colors = new Float32Array(candles.length * 3);
  const tint = new THREE.Color();
  candles.forEach(({ x, y, z, size, color }, i) => {
    tint.set(color).toArray(colors, i * 3);
    positions.set([x, y + 0.12 * size, z], i * 3);
    sizes[i] = size;
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('tint', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { time: clock, viewHeight },
    vertexShader: `
      attribute float size;
      attribute vec3 tint;
      varying vec3 glowColor;
      uniform float time, viewHeight;
      varying float strength;
      ${FLICKER}
      void main() {
        glowColor = tint;
        vec4 inView = modelViewMatrix * vec4(position, 1.0);
        strength = flicker(position.x + position.z * 1.7, time);
        gl_Position = projectionMatrix * inView;
        gl_PointSize = clamp(viewHeight * 0.95 * size / -inView.z, 2.0, 160.0);
      }`,
    fragmentShader: `
      varying vec3 glowColor;
      varying float strength;
      void main() {
        float distance = length(gl_PointCoord - 0.5) * 2.0;
        float glow = pow(max(0.0, 1.0 - distance), 2.2) * strength;
        gl_FragColor = vec4(glowColor * glow * 0.7, 1.0);
      }`,
  });
  const halos = new THREE.Points(geometry, material);
  halos.frustumCulled = false;
  return halos;
}

// Valokiilat ovat läpikuultavia tasoja, jotka himmenevät lattiaa kohti
export function createLightShafts(shafts) {
  const positions = [];
  const colors = [];
  for (const { from, to, width, color, strength, isAlongX } of shafts) {
    const tint = new THREE.Color(color).multiplyScalar(strength);
    const half = width / 2;
    const corner = (point, offset, light) => {
      const [offX, offZ] = isAlongX ? [offset, 0] : [0, offset];
      return [point.x + offX, point.y, point.z + offZ, light];
    };
    const corners = [
      corner(from, -half, 1),
      corner(from, half, 1),
      corner(to, half * 1.5, 0),
      corner(to, -half * 1.5, 0),
    ];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [x, y, z, light] = corners[i];
      positions.push(x, y, z);
      colors.push(tint.r * light, tint.g * light, tint.b * light);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  return new THREE.Mesh(geometry, material);
}
