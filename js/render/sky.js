// Taivas ja lumisade. Molemmat lasketaan kokonaan näytönohjaimella.
import * as THREE from 'three';

const SNOW_AREA = 40; // lumi sataa tämän kokoisessa kuutiossa kameran ympärillä

export function createSky({ horizon, middle, top }) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      horizon: { value: new THREE.Vector3(...horizon) },
      middle: { value: new THREE.Vector3(...middle) },
      top: { value: new THREE.Vector3(...top) },
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    // Pieni kohina estää väriliukuman raidat
    fragmentShader: `
      uniform vec3 horizon, middle, top;
      varying vec3 direction;
      float noise(vec2 p) {
        return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
      }
      void main() {
        float height = normalize(direction).y;
        vec3 color = mix(horizon, middle, smoothstep(-0.02, 0.20, height));
        color = mix(color, top, smoothstep(0.12, 0.65, height));
        gl_FragColor = vec4(color + (noise(gl_FragCoord.xy) - 0.5) / 200.0, 1.0);
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), material);
}

export function createSnowfall(count) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < positions.length; i++) positions[i] = Math.random() * SNOW_AREA;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 }, viewHeight: { value: 600 } },
    vertexShader: `
      uniform float time, viewHeight;
      const float AREA = ${SNOW_AREA.toFixed(1)};
      void main() {
        vec3 drift = vec3(
          sin(time * 0.6 + position.y) * 0.8 + time * 0.7,
          -time * 2.1,
          cos(time * 0.5 + position.x) * 0.6
        );
        // Hiutaleet kiertävät kameran ympärillä, joten lunta sataa kaikkialla
        vec3 flake = mod(position + drift - cameraPosition, AREA) - AREA / 2.0;
        vec4 inView = viewMatrix * vec4(flake + cameraPosition, 1.0);
        gl_Position = projectionMatrix * inView;
        gl_PointSize = clamp(viewHeight * 0.05 / -inView.z, 1.0, 7.0);
      }`,
    fragmentShader: `
      void main() {
        gl_FragColor = vec4(0.95, 0.97, 1.0, 0.75);
      }`,
  });
  const snow = new THREE.Points(geometry, material);
  snow.frustumCulled = false;
  return snow;
}
