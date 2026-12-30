// Pienet laskuapurit

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// Satunnaisluku väliltä -range..range
export const spread = (range) => (Math.random() - 0.5) * 2 * range;

// Satunnaisluku väliltä min..max
export const between = (min, max) => min + Math.random() * (max - min);

// Lyhin kääntymissuunta kulmaan, tulos väliltä -PI..PI
export const wrapAngle = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
