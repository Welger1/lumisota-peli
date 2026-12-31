// Muovailuvaha: pyöreitä muotoja hahmoille. Saman materiaalin muodot yhdistetään yhdeksi
// verkoksi, joten yksityiskohtainenkin hahmo piirretään muutamalla piirtokutsulla.
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const vector = ([x, y, z]) => new THREE.Vector3(x, y, z);

// Himmeä pinta, jonka sävy vaihtelee hieman. glow (0..1) saa pinnan hehkumaan omaa väriään.
export function matte(color, glow = 0, isTwoSided = false) {
  return new THREE.MeshLambertMaterial({
    color,
    emissive: color,
    emissiveIntensity: glow,
    vertexColors: true,
    side: isTwoSided ? THREE.DoubleSide : THREE.FrontSide,
  });
}

// Kiiltävä pinta jäälle ja kostealle iholle
export function glossy(color, glow = 0, shine = 60, gloss = 0x8fb8d8) {
  return new THREE.MeshPhongMaterial({
    color,
    emissive: color,
    emissiveIntensity: glow,
    shininess: shine,
    specular: gloss,
    vertexColors: true,
  });
}

// Pehmeä kohina -1..1. Naapuripisteet saavat lähes saman arvon, joten saumoja ei synny.
function noise(x, y, z) {
  return (
    (Math.sin(x * 5.1 + y * 2.3) * Math.sin(y * 4.7 - z * 3.1) +
      Math.sin(z * 5.9 + x * 3.7) * Math.sin(x * 8.3 + y * 7.1 + z * 6.7)) /
    2
  );
}

export class Clay {
  constructor() {
    this.parts = new Map(); // materiaali -> geometriat
  }

  // rough: pinnan kuhmuraisuus. speckle: sävyn vaihtelu. isFaceted: terävät särmät.
  add(material, geometry, { rough = 0, speckle = 0.1, isFaceted = false, turn, at } = {}) {
    if (turn) geometry.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]);
    if (at) geometry.translate(...at);
    const shape = isFaceted && geometry.index ? geometry.toNonIndexed() : geometry;
    if (rough) roughen(shape, rough);
    if (isFaceted) shape.computeVertexNormals();
    else smoothNormals(shape);
    addTint(shape, speckle);
    if (!this.parts.has(material)) this.parts.set(material, []);
    this.parts.get(material).push(shape);
    return this;
  }

  ball(material, at, [w, h, d], options) {
    const detail = options?.detail ?? 14;
    const shape = new THREE.SphereGeometry(0.5, detail, Math.ceil(detail * 0.7)).scale(w, h, d);
    return this.add(material, shape, { ...options, at });
  }

  // Raaja kahden pisteen välissä. r0 ja r1 ovat paksuudet päissä.
  limb(material, start, end, r0, r1 = r0, options) {
    const from = vector(start);
    const along = vector(end).sub(from);
    const length = along.length();
    const points = [];
    for (let i = 0; i <= 4; i++) {
      const angle = (i / 4) * (Math.PI / 2);
      points.push(new THREE.Vector2(Math.sin(angle) * r0, -Math.cos(angle) * r0));
    }
    points.push(new THREE.Vector2((r0 + r1) / 2, length / 2));
    for (let i = 4; i >= 0; i--) {
      const angle = (i / 4) * (Math.PI / 2);
      points.push(new THREE.Vector2(Math.sin(angle) * r1, length + Math.cos(angle) * r1));
    }
    const shape = new THREE.LatheGeometry(points, options?.detail ?? 10);
    return this.add(material, aim(shape, from, along), options);
  }

  // Kaareva putki pisteiden kautta. Paksuus muuttuu tasaisesti alusta loppuun.
  tube(material, points, r0, r1 = r0, options = {}) {
    const { detail = 6, isClosed = false } = options;
    const curve = new THREE.CatmullRomCurve3(points.map(vector), isClosed);
    const steps = options.steps ?? points.length * 4;
    const shape = new THREE.TubeGeometry(curve, steps, 1, detail, isClosed);
    const { position } = shape.attributes;
    const center = new THREE.Vector3();
    const point = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      const share = Math.floor(i / (detail + 1)) / steps;
      curve.getPointAt(share, center);
      point.fromBufferAttribute(position, i).sub(center);
      point.multiplyScalar(r0 + (r1 - r0) * share).add(center);
      position.setXYZ(i, point.x, point.y, point.z);
    }
    return this.add(material, shape, options);
  }

  // Särmikäs jääkide, joka päättyy kärkeen
  crystal(material, start, end, radius, sides = 6) {
    const from = vector(start);
    const along = vector(end).sub(from);
    const length = along.length();
    const points = [
      [radius * 0.72, 0],
      [radius, length * 0.18],
      [radius * 0.8, length * 0.68],
      [0.001, length],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const shape = aim(new THREE.LatheGeometry(points, sides), from, along);
    return this.add(material, shape, { isFaceted: true, speckle: 0.16 });
  }

  // Sorvattu muoto: profiili [säde, korkeus] alhaalta ylös. folds tekee helmaan laskoksia.
  turned(material, profile, { folds = 0, depth = 0, detail = 28, ...options } = {}) {
    const points = profile.map(([r, y]) => new THREE.Vector2(r, y));
    const shape = new THREE.LatheGeometry(points, detail);
    const { position } = shape.attributes;
    const bottom = profile[0][1];
    const height = profile[profile.length - 1][1] - bottom;
    for (let i = 0; i < position.count && folds; i++) {
      const x = position.getX(i);
      const y = position.getY(i);
      const z = position.getZ(i);
      const fade = 1 - (y - bottom) / height;
      const wave = 1 + Math.sin(Math.atan2(x, z) * folds) * depth * fade;
      position.setXYZ(i, x * wave, y, z * wave);
    }
    return this.add(material, shape, options);
  }

  // Riippuva kangas, jonka helma on repaleinen. bend kaartaa sen vartalon ympärille.
  cloth(material, { at, width, length, bend = 0, ragged = 0.3, sway = 0.08, turn, seed = 0 }) {
    const columns = Math.max(4, Math.round(width * 7));
    const rows = 8;
    const shape = new THREE.PlaneGeometry(1, 1, columns, rows);
    const { position } = shape.attributes;
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i);
      const v = 0.5 - position.getY(i);
      const tear = 1 - ragged * (0.5 + 0.5 * Math.sin(u * columns * 2.4 + seed * 7));
      const fold = Math.sin(u * width * 9 + seed) * sway * (0.3 + v);
      const x = bend ? Math.sin(u * bend) * (width / bend) : u * width;
      const z = bend ? (Math.cos(u * bend) - 1) * (width / bend) : 0;
      position.setXYZ(i, x * (1 + v * 0.12), -v * length * tear, z + fold);
    }
    return this.add(material, shape, { at, turn, speckle: 0.14 });
  }

  // Tekee valmiit verkot ryhmän sisään
  into(group) {
    for (const [material, shapes] of this.parts) {
      group.add(new THREE.Mesh(merge(shapes), material));
    }
    this.parts.clear();
    return group;
  }
}

function aim(shape, from, along) {
  const turn = new THREE.Quaternion().setFromUnitVectors(UP, along.clone().normalize());
  return shape.applyQuaternion(turn).translate(from.x, from.y, from.z);
}

function roughen(shape, amount) {
  const { position } = shape.attributes;
  shape.computeBoundingSphere();
  const { center } = shape.boundingSphere;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const push = 1 + noise(x * 1.7, y * 1.7, z * 1.7) * amount;
    position.setXYZ(
      i,
      center.x + (x - center.x) * push,
      center.y + (y - center.y) * push,
      center.z + (z - center.z) * push,
    );
  }
}

// Laskee normaalit niin, että samassa kohdassa olevat kulmat valaistaan samoin
function smoothNormals(shape) {
  shape.computeVertexNormals();
  const { position, normal } = shape.attributes;
  const sums = new Map();
  const keys = [];
  for (let i = 0; i < position.count; i++) {
    const key = [position.getX(i), position.getY(i), position.getZ(i)]
      .map((value) => Math.round(value * 2000))
      .join();
    keys.push(key);
    if (!sums.has(key)) sums.set(key, new THREE.Vector3());
    const sum = sums.get(key);
    sum.x += normal.getX(i);
    sum.y += normal.getY(i);
    sum.z += normal.getZ(i);
  }
  for (const sum of sums.values()) sum.normalize();
  keys.forEach((key, i) => normal.setXYZ(i, ...sums.get(key)));
}

// Kirjava sävy ja tummemmat alapinnat tekevät pinnasta elävämmän
function addTint(shape, speckle) {
  const { position, normal } = shape.attributes;
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const spot = noise(position.getX(i) * 2.6, position.getY(i) * 2.6, position.getZ(i) * 2.6);
    const under = Math.min(0, normal.getY(i)) * 0.22;
    colors.fill(1 + spot * speckle + under, i * 3, i * 3 + 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function merge(shapes) {
  const plain = shapes.map((shape) => (shape.index ? shape.toNonIndexed() : shape));
  const count = plain.reduce((sum, shape) => sum + shape.attributes.position.count, 0);
  const merged = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    const values = new Float32Array(count * 3);
    let offset = 0;
    for (const shape of plain) {
      values.set(shape.attributes[name].array, offset);
      offset += shape.attributes[name].array.length;
    }
    merged.setAttribute(name, new THREE.BufferAttribute(values, 3));
  }
  return merged;
}
