// Piirtää kentän LevelKit-datasta. Kaikki saman tyypin laatikot menevät yhdellä piirtokutsulla.
import * as THREE from 'three';
import { createFlames, createHalos, createLightShafts } from './candlelight.js';
import { createAir, createSky } from './sky.js';
import { createBlockTextures, createTexturedMaterial, textureLayer } from './textures.js';

export function createWorld(theme, kit) {
  const group = new THREE.Group();
  const clock = { value: 0 }; // sama kello kaikille liikkuville pinnoille
  const viewHeight = { value: 600 };
  let textures = hasTextures(kit) ? createBlockTextures() : null;
  group.add(
    createSky(theme.sky),
    createGround(theme.ground),
    createBlocks(kit.blocks, textures, true),
    createLamps(kit.lamps),
    createGlows(kit.glows, theme.glowStrength),
    ...createLights(theme),
    createAir(theme.air, clock, viewHeight),
  );
  if (kit.shell.length) group.add(createBlocks(kit.shell, textures, false));
  if (kit.shafts.length) group.add(createLightShafts(kit.shafts));
  const addCandles = (target, { candles }) => {
    if (candles.length)
      target.add(createFlames(candles, clock), createHalos(candles, clock, viewHeight));
  };
  addCandles(group, kit);
  for (const light of kit.lights) group.add(createPointLight(light));

  return {
    group,
    fog: new THREE.Fog(theme.fog.color, theme.fog.near, theme.fog.far),
    // Irtonainen esine, kuten kattokruunu. solid = laatikot, fire = liekit ja valo erikseen.
    createProp(propKit) {
      if (hasTextures(propKit)) textures ??= createBlockTextures();
      const solid = new THREE.Group();
      const fire = new THREE.Group();
      if (propKit.blocks.length) solid.add(createBlocks(propKit.blocks, textures, false));
      if (propKit.lamps.length) solid.add(createLamps(propKit.lamps));
      if (propKit.glows.length) fire.add(createGlows(propKit.glows, theme.glowStrength));
      addCandles(fire, propKit);
      const lights = propKit.lights.map(createPointLight);
      const root = new THREE.Group();
      root.add(solid, fire, ...lights);
      group.add(root);
      return { root, solid, fire, lights };
    },
    setTime(seconds) {
      clock.value = seconds % 600;
    },
    setViewHeight(pixels) {
      viewHeight.value = pixels;
    },
    // Vapauttaa näytönohjaimen muistin, kun kenttä vaihtuu
    dispose() {
      group.removeFromParent();
      textures?.dispose();
      group.traverse((object) => {
        object.geometry?.dispose();
        object.material?.map?.dispose();
        object.material?.dispose();
        object.shadow?.dispose();
        if (object.isInstancedMesh) object.dispose();
      });
    },
  };
}

function createGround(color) {
  const geometry = new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color }));
  ground.receiveShadow = true;
  return ground;
}

const hasTextures = (kit) => [...kit.blocks, ...kit.shell].some((b) => b.texture !== 'plain');

function createBlocks(blocks, textures, castsShadow) {
  const material = textures ? createTexturedMaterial(textures) : new THREE.MeshLambertMaterial();
  const mesh = createBoxes(blocks, material);
  if (textures) {
    const layers = Float32Array.from(blocks, (block) => textureLayer(block.texture));
    mesh.geometry.setAttribute('layer', new THREE.InstancedBufferAttribute(layers, 1));
  }
  mesh.castShadow = castsShadow;
  mesh.receiveShadow = true;
  return mesh;
}

function createLamps(lamps) {
  return createBoxes(lamps, new THREE.MeshBasicMaterial({ fog: false }));
}

function createBoxes(boxes, material) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, boxes.length);
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  boxes.forEach((box, i) => {
    matrix.makeScale(box.w, box.h, box.d).setPosition(box.x, box.y, box.z);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.set(box.color));
  });
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  return mesh;
}

// Lamppujen valoläikät ovat kuvia maassa, koska oikeat valot hidastaisivat peliä
function createGlows(glows, strength) {
  const material = new THREE.MeshBasicMaterial({
    map: createGlowTexture(),
    opacity: strength,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const geometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(geometry, material, glows.length);
  const matrix = new THREE.Matrix4();
  const tint = new THREE.Color();
  glows.forEach(({ x, y, z, size, color }, i) => {
    mesh.setColorAt(i, tint.set(color));
    mesh.setMatrixAt(i, matrix.makeScale(size, 1, size).setPosition(x, y + 0.03, z));
  });
  mesh.frustumCulled = false;
  return mesh;
}

function createGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255, 176, 92, 0.6)');
  gradient.addColorStop(0.5, 'rgba(255, 150, 70, 0.2)');
  gradient.addColorStop(1, 'rgba(255, 140, 60, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createLights({ ambient, sun }) {
  const skyLight = new THREE.HemisphereLight(ambient.sky, ambient.ground, ambient.strength);
  const sunLight = new THREE.DirectionalLight(sun.color, sun.strength);
  sunLight.position.set(sun.x, sun.y, sun.z);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.05;
  const area = { left: -52, right: 52, top: 52, bottom: -52, near: 1, far: 160 };
  Object.assign(sunLight.shadow.camera, area);
  return [skyLight, sunLight];
}

function createPointLight({ x, y, z, color, strength, range }) {
  const light = new THREE.PointLight(color, strength, range);
  light.position.set(x, y, z);
  return light;
}
