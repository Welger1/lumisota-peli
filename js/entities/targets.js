// Kaikki, mihin lumipallo voi osua: lumiukot, pomo ja katosta roikkuvat esineet.
// Osumalaatikko: { x0..z1, isHead, owner }. Omistajalla on alive, ja muilla kuin lumiukoilla takeHit.

export const targets = [];

export function addTargets(list) {
  targets.push(...list);
}

export function removeTargets(list) {
  for (const target of list) {
    const place = targets.indexOf(target);
    if (place >= 0) targets.splice(place, 1);
  }
}
