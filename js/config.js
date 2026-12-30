// Kaikki pelin säädöt yhdessä paikassa. Muuta näitä ensin, kun haluat pelin tuntuvan erilaiselta.
// Etäisyydet ovat metrejä ja ajat sekunteja.
export const CFG = {
  round: { seconds: 60, maxSeconds: 99, countdown: 3, hearts: 5 },

  player: {
    walk: 7.5,
    run: 11,
    accel: 70,
    airAccel: 22,
    jump: 8.6,
    gravity: 22,
    radius: 0.35,
    height: 1.75,
    eye: 1.6,
    step: 0.5,
    invulnerable: 0.9,
  },

  // Lumilinko. cycle = aika laukausten välillä sekunteina, release = kelkan matka kiskoa pitkin.
  weapon: {
    cycle: 0.28,
    release: 0.05,
    settle: 0.04,
    x: 0.235,
    y: -0.225,
    z: -0.43,
    tilt: 0.06,
    turn: 0.08,
    roll: 0,
  },

  hook: { range: 45, speed: 25, accel: 110, cooldown: 0.5, ledgeHelp: 3.5 },

  ball: { speed: 52, lift: 0.5, gravity: 7, radius: 0.16, life: 4.5 },
  giant: {
    speed: 30,
    lift: 1.5,
    gravity: 9,
    radius: 0.5,
    splash: 4.5,
    damage: 6,
    atStart: 1,
    max: 3,
  },

  // Aallot. n on aallon numero (1, 2, 3…)
  wave: {
    pause: 3,
    // Montako kutakin tyyppiä aallossa on. Samat nimet kuin kohdassa enemies.
    counts: {
      normal: (n) => 4 + n,
      fast: (n) => (n < 2 ? 0 : Math.min(8, n)),
      big: (n) => (n < 3 ? 0 : Math.min(4, Math.floor(n / 3) + (n > 5 ? 1 : 0))),
    },
    atOnce: (n) => Math.min(8, 4 + Math.floor(n / 2)),
    bonusSeconds: (n) => Math.min(32, 18 + 3 * n),
    throwPace: (n) => Math.max(0.6, 1 - 0.06 * (n - 1)), // pienempi = useammin heittoja
  },

  // Lumiukkotyypit. pool = montako voi olla kentällä yhtä aikaa.
  enemies: {
    normal: {
      pool: 6,
      size: 1,
      health: 3,
      headDamage: 3,
      speed: 3.9,
      points: 100,
      headPoints: 150,
    },
    fast: {
      pool: 4,
      size: 0.62,
      health: 1,
      headDamage: 1,
      speed: 6.3,
      points: 80,
      headPoints: 80,
      charge: true,
    },
    big: {
      pool: 2,
      size: 1.9,
      health: 10,
      headDamage: 2,
      speed: 2.3,
      points: 400,
      headPoints: 400,
      giant: true,
    },
  },
  enemy: {
    spawnGap: 0.6,
    keepDistance: 11,
    sight: 32,
    throwMin: 2,
    throwMax: 3.6,
    windup: 0.5,
    ballSpeed: 19,
    spread: 1.35,
    lead: 0.6,
    gravity: 11,
    giantSpeed: 15,
    giantRadius: 0.42,
    giantSplash: 2.2,
    lobSpread: 1,
    lobRange: 42, // kaariheitto, kun pelaaja on katolla
  },

  // Jääpuikkojousi löytyy kellarista. Nuoli lävistää kaikki rivissä olevat ukot.
  bow: {
    cycle: 0.95,
    release: 0.06,
    settle: 0.1,
    speed: 88,
    lift: 0.2,
    gravity: 2.5,
    radius: 0.2,
    damage: 5,
  },

  // Kalma, kellarin routakuningas
  boss: {
    health: 240,
    speed: 2.6,
    rageSpeed: 3.8,
    rest: [1.6, 2.5], // tauko hyökkäysten välissä
    rageRest: [1.1, 1.8],
    stuckTime: 2.7, // näin kauan sydän on paljaana iskun jälkeen
    headFactor: 1.6,
    heartFactor: 4,
    phases: [0.66, 0.33], // osuus elämästä, jolloin Kalma kutsuu apureita ja raivostuu
    minions: [
      ['fast', 'normal', 'fast'],
      ['normal', 'fast', 'fast', 'normal'],
    ],
    chunkSplash: 1.8,
    icicleSplash: 1.3,
    rainCount: 9,
    shockwave: { speed: 13, range: 27, height: 0.55 },
    deathTime: 3.4,
    points: 3000,
  },

  // Katosta pudotettavat esineet
  hanging: {
    strength: 3, // osumia ketjuun ennen putoamista
    returnWaves: 2, // näin monen voitetun aallon päästä uusi laskeutuu tilalle
    returnSeconds: 40, // pomon kentässä aika sekunteina
    pointsBonus: 1.5,
    bossDamage: 40,
  },

  combo: { window: 4, max: 5 },
  pickups: { every: 11, atOnce: 3, radius: 1.5, fullHeartPoints: 100 },
  points: { hit: 10 },
};
