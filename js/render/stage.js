// Piirtoalusta: Three.js:n piirtäjä, näkymä, kamera ja ikkunan koko.
import * as THREE from 'three';
import { createQuality } from './quality.js';

const MAX_PIXEL_RATIO = 1.75;
const startRatio = () => Math.min(devicePixelRatio || 1, MAX_PIXEL_RATIO);

export function createStage(canvas) {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(78, 1, 0.05, 260);
  scene.add(camera);

  const stage = {
    renderer,
    scene,
    camera,
    world: null,
    quality: null,
    setWorld,
    resize,
    render,
    warmUp,
  };
  let screenRatio = 0;

  function setWorld(world) {
    stage.world = world;
    scene.add(world.group);
    scene.fog = world.fog;
    renderer.shadowMap.needsUpdate = true;
    resize();
  }

  function resize() {
    // Ikkuna voi siirtyä näytölle, jonka tarkkuus on eri
    if (devicePixelRatio !== screenRatio) {
      screenRatio = devicePixelRatio;
      stage.quality = createQuality(startRatio());
    }
    renderer.setPixelRatio(stage.quality.ratio);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    stage.world?.setViewHeight(innerHeight * stage.quality.ratio);
  }

  function render(frameSeconds) {
    if (!document.hidden && stage.quality.addFrame(frameSeconds)) resize();
    renderer.render(scene, camera);
  }

  // Piirtää kaiken kerran etukäteen, jotta ensimmäinen heitto tai koukku ei nykäise
  function warmUp() {
    const hidden = [];
    scene.traverse((object) => {
      if (object.visible) return;
      object.visible = true;
      hidden.push(object);
    });
    renderer.compile(scene, camera);
    renderer.render(scene, camera);
    for (const object of hidden) object.visible = false;
  }

  return stage;
}

function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // kenttä ei liiku, joten varjot lasketaan vain kerran
  return renderer;
}
