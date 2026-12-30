// Pienet apurit laatikkomallien rakentamiseen Three.js:llä.
import * as THREE from 'three';

const FORWARD = new THREE.Vector3(0, 0, 1);
const heading = new THREE.Vector3();
const turn = new THREE.Quaternion();
const matrix = new THREE.Matrix4();
const place = new THREE.Vector3();
const scale = new THREE.Vector3();

export const cube = new THREE.BoxGeometry(1, 1, 1);

// Valaistu materiaali. glow (0..1) saa pinnan hehkumaan omaa väriään.
export function paint(color, glow = 0) {
  return new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: glow });
}

// Lisää ryhmään laatikon: ensin keskipiste, sitten leveys, korkeus ja syvyys
export function addBox(group, material, x, y, z, w, h, d) {
  const mesh = new THREE.Mesh(cube, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  group.add(mesh);
  return mesh;
}

// Monta samanlaista kappaletta yhdellä piirtokutsulla. Käytetään lumipalloihin ja lumipölyyn.
export class InstancePool {
  constructor(geometry, material, count) {
    this.mesh = new THREE.InstancedMesh(geometry, material, count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.matrices = this.mesh.instanceMatrix.array;
    this.matrices.fill(0);
    for (let i = 0; i < count; i++) this.matrices[i * 16 + 15] = 1;
  }

  // Kappale i kohtaan (x, y, z). Matriisissa ovat koko lävistäjällä ja paikka viimeisellä rivillä.
  place(i, x, y, z, size) {
    const start = i * 16;
    this.matrices[start] = size;
    this.matrices[start + 5] = size;
    this.matrices[start + 10] = size;
    this.matrices[start + 12] = x;
    this.matrices[start + 13] = y;
    this.matrices[start + 14] = z;
  }

  // Kappale, jonka kärki osoittaa suuntaan (dx, dy, dz)
  placeAlong(i, x, y, z, dx, dy, dz, size) {
    turn.setFromUnitVectors(FORWARD, heading.set(dx, dy, dz).normalize());
    matrix.compose(place.set(x, y, z), turn, scale.setScalar(size));
    matrix.toArray(this.matrices, i * 16);
  }

  hide(i) {
    this.place(i, 0, -50, 0, 0);
  }

  commit() {
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
