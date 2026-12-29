// Kaikki pelin säädöt yhdessä paikassa. Muuta näitä ensin, kun haluat pelin tuntuvan erilaiselta.
export const CFG = {
  round: { seconds: 60, countdown: 3, hearts: 5 },

  player: {
    walk: 7.5, run: 11, accel: 70, airAccel: 22,
    jump: 8.6, gravity: 22,
    radius: 0.35, height: 1.75, eye: 1.6, step: 0.5,
    throwDelay: 0.26, invulnerable: 0.7,
  },

  hook: { range: 45, speed: 25, accel: 110, cooldown: 0.5, ledgeHelp: 3.5 },

  ball: { speed: 46, gravity: 7, radius: 0.16, life: 3 },

  enemy: {
    count: 4, speed: 3.9, health: 3, respawn: 2,
    keepDistance: 11, sight: 32,
    throwMin: 2, throwMax: 3.6, windup: 0.5,
    ballSpeed: 19, spread: 1.35, lead: 0.6,
  },

  points: { hit: 10, body: 100, head: 150 },
};
