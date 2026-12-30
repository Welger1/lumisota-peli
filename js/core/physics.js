// Törmäykset. Maailma on lista akselien suuntaisia laatikoita: x0..x1, y0..y1, z0..z1.
// Koordinaatit annetaan lukuina eikä vektoreina, jotta pelin aikana ei synny roskaa muistiin.

export const solids = [];

export function makeSolid(x0, y0, z0, x1, y1, z1) {
  return { x0, y0, z0, x1, y1, z1 };
}

// Vaihtaa koko kentän törmäyslaatikot kerralla
export function setSolids(list) {
  solids.length = 0;
  solids.push(...list);
}

// Liikkuvat ja hajoavat esineet lisäävät ja poistavat omat laatikkonsa
export function addSolids(list) {
  solids.push(...list);
}

export function removeSolids(list) {
  const removed = new Set(list);
  const kept = solids.filter((box) => !removed.has(box));
  setSolids(kept);
}

// Janan osuus, joka on laatikon sisällä. rayBox käyttää näitä väliaikaisesti.
let near = 0;
let far = Infinity;

function clipAxis(origin, delta, min, max) {
  if (Math.abs(delta) < 1e-9) return origin >= min && origin <= max;
  const a = (min - origin) / delta;
  const b = (max - origin) / delta;
  near = Math.max(near, Math.min(a, b));
  far = Math.min(far, Math.max(a, b));
  return near <= far;
}

// Osuuko säde (alku o, suunta d) laatikkoon? Palauttaa etäisyyden suunnan pituuksina tai Infinity.
// grow kasvattaa laatikkoa joka suuntaan, esimerkiksi pallon säteen verran.
export function rayBox(ox, oy, oz, dx, dy, dz, box, grow = 0) {
  near = 0;
  far = Infinity;
  const hits =
    clipAxis(ox, dx, box.x0 - grow, box.x1 + grow) &&
    clipAxis(oy, dy, box.y0 - grow, box.y1 + grow) &&
    clipAxis(oz, dz, box.z0 - grow, box.z1 + grow);
  return hits ? near : Infinity;
}

// Lähin osuma maailmaan. HUOM: sama tulosolio käytetään uudelleen, joten lue arvot heti.
const hit = { t: Infinity, box: null };

export function raycast(ox, oy, oz, dx, dy, dz, max) {
  hit.t = max;
  hit.box = null;
  for (const box of solids) {
    const t = rayBox(ox, oy, oz, dx, dy, dz, box);
    if (t < hit.t) {
      hit.t = t;
      hit.box = box;
    }
  }
  return hit;
}

// Näkeekö pisteestä a pisteeseen b?
export function canSee(ax, ay, az, bx, by, bz) {
  for (const box of solids) {
    if (rayBox(ax, ay, az, bx - ax, by - ay, bz - az, box) < 1) return false;
  }
  return true;
}

// Ensimmäinen laatikko, jonka kanssa hahmo on päällekkäin. Jalat ovat kohdassa (x, y, z).
export function overlap(x, y, z, radius, height) {
  for (const b of solids) {
    const insideX = x + radius > b.x0 && x - radius < b.x1;
    const insideY = y + height > b.y0 && y < b.y1;
    const insideZ = z + radius > b.z0 && z - radius < b.z1;
    if (insideX && insideY && insideZ) return b;
  }
  return null;
}
