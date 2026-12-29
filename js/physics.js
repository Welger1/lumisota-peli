// Törmäykset: maailma on lista akselien suuntaisia laatikoita (x0..x1, y0..y1, z0..z1).
export const solids = [];

export function addSolid(x0, y0, z0, x1, y1, z1) {
  const b = { x0, y0, z0, x1, y1, z1 };
  solids.push(b);
  return b;
}

// Osuuko jana laatikkoon? Palauttaa etäisyyden t tai Infinity. Ei varaa muistia.
export function rayBox(ox, oy, oz, dx, dy, dz, b, grow = 0) {
  let near = 0, far = Infinity, a, c, t;
  if (Math.abs(dx) < 1e-9) { if (ox < b.x0 - grow || ox > b.x1 + grow) return Infinity; }
  else {
    a = (b.x0 - grow - ox) / dx; c = (b.x1 + grow - ox) / dx;
    if (a > c) { t = a; a = c; c = t; }
    if (a > near) near = a; if (c < far) far = c; if (near > far) return Infinity;
  }
  if (Math.abs(dy) < 1e-9) { if (oy < b.y0 - grow || oy > b.y1 + grow) return Infinity; }
  else {
    a = (b.y0 - grow - oy) / dy; c = (b.y1 + grow - oy) / dy;
    if (a > c) { t = a; a = c; c = t; }
    if (a > near) near = a; if (c < far) far = c; if (near > far) return Infinity;
  }
  if (Math.abs(dz) < 1e-9) { if (oz < b.z0 - grow || oz > b.z1 + grow) return Infinity; }
  else {
    a = (b.z0 - grow - oz) / dz; c = (b.z1 + grow - oz) / dz;
    if (a > c) { t = a; a = c; c = t; }
    if (a > near) near = a; if (c < far) far = c; if (near > far) return Infinity;
  }
  return near;
}

// Lähin osuma maailmaan. Tulos on aina samassa oliossa.
export const hit = { t: Infinity, box: null };
export function raycast(ox, oy, oz, dx, dy, dz, max) {
  hit.t = max; hit.box = null;
  for (let i = 0; i < solids.length; i++) {
    const t = rayBox(ox, oy, oz, dx, dy, dz, solids[i]);
    if (t < hit.t) { hit.t = t; hit.box = solids[i]; }
  }
  return hit;
}

export function canSee(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  for (let i = 0; i < solids.length; i++) if (rayBox(ax, ay, az, dx, dy, dz, solids[i]) < 1) return false;
  return true;
}

// Ensimmäinen laatikko, jonka kanssa hahmo (jalat kohdassa x,y,z) on päällekkäin.
export function overlap(x, y, z, r, h) {
  for (let i = 0; i < solids.length; i++) {
    const b = solids[i];
    if (x + r > b.x0 && x - r < b.x1 && y + h > b.y0 && y < b.y1 && z + r > b.z0 && z - r < b.z1) return b;
  }
  return null;
}
