// Kenttä: laatikkomainen talvinen tori. Kaikki kiinteät laatikot piirretään yhdellä piirtokutsulla.
import * as THREE from 'three';
import { addSolid } from './physics.js';

const parts = [];   // valaistut laatikot
const lights = [];  // hehkuvat laatikot (ikkunat, lamput)
const glows = [];   // valoläikät lumella

const C = {
  snow: 0xeaf1ff, ice: 0xa9cdf0, stone: 0x8d93a6, dark: 0x3a4157, granite: 0xb9b4b8,
  white: 0xf3efe9, dome: 0x3f8f7c, gold: 0xf2b84b, yellow: 0xe9b95c, pink: 0xdb8f86,
  cream: 0xe8d6b4, blue: 0x7f9fc9, brick: 0xa5483c, tram: 0x1f8a5b, tramTop: 0xf0d9a0,
  wood: 0x8a5a3b, orange: 0xf0762f, tree: 0x2c6b4f, bronze: 0x4c6a63, window: 0xffd58a,
};

// Laatikko keskipisteen, pohjan korkeuden ja koon mukaan. solid=false on pelkkää koristetta.
function box(x, y, z, w, h, d, color, solid = true) {
  parts.push([x, y + h / 2, z, w, h, d, color]);
  if (solid) addSolid(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2);
}
const glow = (x, y, z, w, h, d, color = C.window) => lights.push([x, y + h / 2, z, w, h, d, color]);
const cap = (x, y, z, w, d) => box(x, y, z, w + 0.3, 0.25, d + 0.3, C.snow, false);

// Talo kentän reunalla. face kertoo, mihin suuntaan ikkunat katsovat.
function house(x, z, w, d, h, color, face) {
  box(x, 0, z, w, h, d, color);
  box(x, 0, z, w + 0.3, 0.9, d + 0.3, C.stone, false);
  box(x, h - 0.5, z, w + 0.5, 0.5, d + 0.5, C.white, false);
  parts.push([x, h + 0.02, z, w + 0.5, 0.16, d + 0.5, C.snow]);
  const alongX = face === 'n' || face === 's', len = alongX ? w : d, n = Math.floor(len / 2.4);
  for (let fl = 1.7; fl + 1.9 < h; fl += 2.7) for (let i = 0; i < n; i++) {
    const o = -len / 2 + (i + 0.5) * (len / n);
    const s = face === 'n' || face === 'w' ? -1 : 1;
    const wx = alongX ? x + o : x + s * (w / 2 + 0.03), wz = alongX ? z + s * (d / 2 + 0.03) : z + o;
    const lit = Math.abs(Math.sin(wx * 12.9 + wz * 78.2 + fl * 37.7) * 43758.5) % 1 < 0.62;
    const a = alongX ? [1.45, 0.1] : [0.1, 1.45], b = alongX ? [1.05, 0.2] : [0.2, 1.05];
    parts.push([wx, fl + 0.75, wz, a[0], 1.9, a[1], C.white]);
    (lit ? lights : parts).push([wx, fl + 0.75, wz, b[0], 1.5, b[1], lit ? C.window : C.dark]);
  }
}

function lamp(x, z, y = 0) {
  box(x, y, z, 0.24, 3.6, 0.24, C.dark);
  glow(x, y + 3.6, z, 0.55, 0.55, 0.55);
  box(x, y + 4.15, z, 0.7, 0.14, 0.7, C.snow, false);
  glows.push([x, y + 0.04, z, 7]);
}

function stall(x, z, color) {
  for (const [a, b] of [[-1.6, -1.3], [1.6, -1.3], [-1.6, 1.3], [1.6, 1.3]]) box(x + a, 0, z + b, 0.14, 2.5, 0.14, C.wood, false);
  box(x, 0, z + 0.9, 3.2, 1.05, 0.7, C.wood);
  box(x, 2.5, z, 3.9, 0.35, 3.3, color);
  box(x, 2.85, z, 2.6, 0.3, 2, C.snow);
  glow(x, 2.2, z, 0.35, 0.3, 0.35);
  glows.push([x, 0.05, z - 1, 5]);
}

function cathedral() {
  // Portaat: 10 askelmaa, joita pitkin myös lumiukot pääsevät ylös
  for (let i = 0; i < 10; i++) box(0, 0, -17.5 - i * 0.5, 40, 0.4 * (i + 1), 11 - i, C.granite);
  box(0, 0, -30, 64, 4, 16, C.granite);
  parts.push([0, 4.01, -30, 64, 0.06, 16, C.snow]);
  for (const s of [-1, 1]) box(s * 21, 0, -17, 2, 4.6, 10, C.stone), cap(s * 21, 4.6, -17, 2, 10);
  // Runko, pylväikkö ja päätykolmio
  box(0, 4, -32, 22, 9, 9, C.white);
  box(0, 4, -26.9, 13, 0.4, 1.4, C.granite);
  for (let i = 0; i < 6; i++) box(-5.5 + i * 2.2, 4.4, -26.9, 0.7, 6.4, 0.7, C.white);
  box(0, 10.8, -27, 13.4, 0.9, 1.8, C.white);
  for (let i = 0; i < 5; i++) box(0, 11.7 + i * 0.45, -27, 12.4 - i * 2.5, 0.45, 1.6, i === 4 ? C.gold : C.white, i < 1);
  cap(0, 13, -32, 22, 9);
  glow(0, 4.4, -27.46, 1.8, 3.6, 0.12);
  for (const x of [-9, -7.4, 7.4, 9]) glow(x, 6, -27.46, 0.8, 2.6, 0.12);
  // Kupolit
  const dome = (x, y, z, k) => {
    box(x, y, z, 3.4 * k, 2.6 * k, 3.4 * k, C.white);
    for (const s of [-1, 0, 1]) glow(x + s * k, y + 0.6 * k, z + 1.71 * k, 0.5 * k, 1.5 * k, 0.08);
    [[4, 0.5], [3.6, 0.9], [2.8, 0.7], [1.8, 0.5], [0.7, 0.7]].reduce((h, [w, t]) => (box(x, h, z, w * k, t * k, w * k, C.dome, false), h + t * k), y + 2.6 * k);
    box(x, y + 5.9 * k, z, 0.16 * k, 1.2 * k, 0.16 * k, C.gold, false);
    box(x, y + 6.5 * k, z, 0.7 * k, 0.16 * k, 0.16 * k, C.gold, false);
  };
  dome(0, 13, -32, 2);
  for (const x of [-9, 9]) dome(x, 13, -29.6, 0.8);
}

function tram() {
  const z = 14;
  for (const s of [-0.75, 0.75]) box(0, 0, z + s, 60, 0.05, 0.12, C.dark, false);
  for (const x of [-15, -6.4]) {
    box(x, 0.35, z, 8, 1.35, 2.5, C.tram);
    box(x, 1.7, z, 8, 1.1, 2.44, C.dark);
    box(x, 2.8, z, 8, 0.45, 2.5, C.tramTop);
    parts.push([x, 3.28, z, 7.8, 0.1, 2.3, C.snow]);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) glow(x - 3.1 + i * 1.55, 1.85, z + s * 1.21, 1.15, 0.8, 0.06);
    for (const a of [-2.5, 2.5]) box(x + a, 0, z, 1.4, 0.4, 2.1, C.dark, false);
    addSolid(x - 4, 0, z - 1.25, x + 4, 0.35, z + 1.25);
  }
  box(-10.7, 0.5, z, 0.8, 2.2, 2, C.dark);
  // Askelmat raitiovaunun katolle
  box(-0.9, 0, z, 1.8, 1.1, 2.2, C.ice); box(-1.5, 1.1, z, 1.2, 1.1, 2, C.ice);
}

function tower() {
  const x = 19, z = 3;
  box(x, 0, z, 8, 1.3, 8, C.stone); cap(x, 1.2, z, 7.8, 7.8);
  box(x - 4.6, 0, z, 1.4, 0.65, 3, C.ice);
  box(x, 1.3, z, 4.4, 10, 4.4, C.brick);
  for (const y of [4, 7]) for (const [a, b] of [[0, 2.22], [0, -2.22], [2.22, 0], [-2.22, 0]]) glow(x + a, y, z + b, a ? 0.08 : 0.7, 1.5, a ? 0.7 : 0.08);
  box(x, 11.3, z, 6, 0.5, 6, C.white);
  parts.push([x, 11.82, z, 5.9, 0.08, 5.9, C.snow]);
  for (const [a, b] of [[-2.7, -2.7], [2.7, -2.7], [-2.7, 2.7], [2.7, 2.7]]) box(x + a, 11.8, z + b, 0.5, 3, 0.5, C.brick);
  box(x, 14.8, z, 6.6, 0.4, 6.6, C.dome); box(x, 15.2, z, 4.4, 0.8, 4.4, C.dome); cap(x, 16, z, 2.4, 2.4);
  glow(x, 14.1, z, 0.8, 0.7, 0.8);
}

function square() {
  // Poropatsas
  box(0, 0, -1, 4, 0.9, 4, C.granite); box(0, 0.9, -1, 2.4, 1.7, 3, C.granite);
  box(0, 3.5, -1, 0.9, 0.9, 2, C.bronze);
  for (const a of [-0.3, 0.3]) for (const b of [-0.8, 0.8]) box(a, 2.6, -1 + b, 0.2, 0.95, 0.2, C.bronze, false);
  box(0, 4, 0.2, 0.5, 1, 0.5, C.bronze, false); box(0, 4.8, 0.5, 0.5, 0.5, 0.9, C.bronze, false);
  for (const s of [-1, 1]) {
    box(s * 0.35, 5.3, 0.3, 0.12, 0.9, 0.12, C.bronze, false); box(s * 0.7, 5.7, 0.3, 0.7, 0.12, 0.12, C.bronze, false);
    box(s * 1, 5.7, 0.3, 0.12, 0.6, 0.12, C.bronze, false);
  }
  // Kuusi
  box(-15, 0, -4, 0.7, 1.2, 0.7, C.wood);
  [[4.4, 1.2], [3.5, 1.2], [2.6, 1.2], [1.7, 1.1], [0.8, 0.9]].reduce((y, [w, h], i) => {
    box(-15, y, -4, w, h, w, C.tree); parts.push([-15, y + h + 0.02, -4, w * 0.96, 0.12, w * 0.96, C.snow]);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1]]) glow(-15 + a * w * 0.5, y + 0.2, -4 + b * w * 0.5, 0.2, 0.2, 0.2, [0xffd58a, 0xff8a5a, 0x9fe0ff][(i + a + b + 3) % 3]);
    return y + h;
  }, 1.2);
  glow(-15, 6.9, -4, 0.6, 0.6, 0.6, C.gold); glows.push([-15, 0.05, -4, 10]);

  stall(-22, 4, C.orange); stall(-22, 9, C.white); stall(9, 21, C.orange); stall(15, 21, C.blue);

  // Lumivallit ja jääkuutiot suojiksi
  for (const [x, z, w, d, h] of [
    [-7, 5, 5, 1, 1.2], [8, 6, 1, 5, 1.2], [6, -7, 5, 1, 1.2], [-6, -8, 1, 3, 1.2], [-13, 24, 5, 1, 1.2], [2, 21, 1, 4, 1.2],
    [23, 15, 4, 1, 1.2], [22, 25, 1, 4, 1.2], [-25, -7, 4, 1, 1.2], [25, -7, 4, 1, 1.2],
  ]) { box(x, 0, z, w, h, d, C.snow); box(x, 0, z, w + 0.5, 0.35, d + 0.5, C.snow, false); }
  for (const [x, y, z, s] of [[12, 0, -7, 2], [12.2, 2, -7, 1.3], [-24, 0, 17, 2], [-22.2, 0, 17.4, 1.2], [8, 0, 13, 1.6], [-4, 0, 26, 1.4], [27, 0, 8, 2]]) box(x, y, z, s, s, s, C.ice);
  for (const [x, z] of [[-5.5, -11], [5.5, -11], [-10, 1], [11, 1], [-19, 20], [6, 25], [26, 20], [-27, -2], [27, -2]]) lamp(x, z);
  lamp(-14, -24, 4); lamp(14, -24, 4);
}

function edges() {
  house(35, -8, 10, 12, 9, C.yellow, 'w'); house(35, 6, 10, 15, 11.5, C.pink, 'w'); house(35, 22, 10, 16, 9, C.cream, 'w');
  house(-35, -7, 10, 14, 11.5, C.blue, 'e'); house(-35, 8, 10, 15, 9, C.yellow, 'e'); house(-35, 23, 10, 14, 11.5, C.brick, 'e');
  house(-20, 36, 20, 10, 9, C.cream, 'n'); house(0, 36, 19, 10, 7, C.brick, 'n'); house(20, 36, 20, 10, 11.5, C.yellow, 'n');
  house(-37, -30, 10, 17, 13, C.cream, 'e'); house(37, -30, 10, 17, 13, C.blue, 'w');
  box(0, 0, -40, 70, 9, 4, C.stone); cap(0, 9, -40, 70, 4);
  // Kaukaiset katot
  for (let i = 0; i < 34; i++) {
    const a = i / 34 * Math.PI * 2, r = 62 + (i * 7 % 13), h = 8 + (i * 5 % 11);
    parts.push([Math.cos(a) * r, h / 2, Math.sin(a) * r, 13, h, 13, 0x64759c], [Math.cos(a) * r, h + 0.2, Math.sin(a) * r, 13.4, 0.5, 13.4, 0xb9c8e6]);
  }
}

function instanced(list, material) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, list.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  list.forEach(([x, y, z, w, h, d, color], i) => {
    m.makeScale(w, h, d).setPosition(x, y, z);
    mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.set(color));
  });
  mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
  return mesh;
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,176,92,.6)'); r.addColorStop(0.5, 'rgba(255,150,70,.2)'); r.addColorStop(1, 'rgba(255,140,60,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function sky() {
  return new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p;
      float h(vec2 q){ return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ float y=normalize(p).y;
        vec3 c=mix(vec3(.93,.60,.52),vec3(.55,.55,.78),smoothstep(-.02,.20,y));
        c=mix(c,vec3(.17,.27,.52),smoothstep(.12,.65,y));
        gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/200.,1.); }`,
  }));
}

// Lumisade liikkuu kokonaan näytönohjaimella
function snowfall(count = 1400) {
  const p = new Float32Array(count * 3);
  for (let i = 0; i < p.length; i++) p[i] = Math.random() * 40;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, size: { value: 600 } },
    vertexShader: `uniform float t,size; void main(){
      vec3 q=position+vec3(sin(t*.6+position.y)*.8+t*.7,-t*2.1,cos(t*.5+position.x)*.6);
      q=mod(q-cameraPosition,40.)-20.; vec4 v=viewMatrix*vec4(q+cameraPosition,1.);
      gl_Position=projectionMatrix*v; gl_PointSize=clamp(size*.05/-v.z,1.,7.); }`,
    fragmentShader: 'void main(){ gl_FragColor=vec4(.95,.97,1.,.75); }',
  });
  const s = new THREE.Points(g, m); s.frustumCulled = false; return s;
}

export function buildWorld(scene) {
  addSolid(-80, -4, -80, 80, 0, 80);
  cathedral(); tram(); tower(); square(); edges();

  scene.fog = new THREE.Fog(0xc99aa6, 45, 150);
  scene.add(sky());
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xdfe8fa }));
  ground.receiveShadow = true; scene.add(ground);

  const blocks = instanced(parts, new THREE.MeshLambertMaterial());
  blocks.castShadow = blocks.receiveShadow = true;
  scene.add(blocks, instanced(lights, new THREE.MeshBasicMaterial({ fog: false })));

  const spots = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), glows.length);
  const m = new THREE.Matrix4();
  glows.forEach(([x, y, z, s], i) => spots.setMatrixAt(i, m.makeScale(s, 1, s).setPosition(x, y + 0.03, z)));
  spots.frustumCulled = false; scene.add(spots);

  scene.add(new THREE.HemisphereLight(0x9db8f2, 0x8794bd, 2.1));
  const sun = new THREE.DirectionalLight(0xffb48a, 2.6);
  sun.position.set(-34, 40, 52); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 1, far: 160 });
  scene.add(sun);

  const snow = snowfall(); scene.add(snow);
  return { snow };
}

export const spawns = [[-26, 13], [26, 12], [-20, -10], [20, -10], [-10, -23], [10, -23], [-26, 26], [27, 27]];
export const playerStart = { x: 0, y: 0, z: 27 };
