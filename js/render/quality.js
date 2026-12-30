// Piirtotarkkuus sopeutuu koneen tehoon. Tämä osa vain päättää tarkkuuden, stage.js ottaa sen käyttöön.
//
// Jos ruutuja tulee liian harvoin, tarkkuutta lasketaan. Jos se ei auta, hidastaja on selain
// eikä näytönohjain, ja alkuperäinen terävä kuva palautetaan.

const SLOW_FRAME = 1 / 48; // sekunteina
const LOWEST = 0.6;
const STEP = 0.8;
const SAMPLE_COUNT = 60;
const USEFUL_STEP = 0.9; // askel auttoi, jos aika lyheni vähintään kymmenyksen
const USEFUL_TOTAL = 0.75; // koko pudotus kannatti, jos aika lyheni vähintään neljänneksen

export function createQuality(startRatio) {
  const samples = [];
  let firstTime = 0; // ruudun kesto alkuperäisellä tarkkuudella
  let lastTime = 0;
  let lastRatio = startRatio;
  let isDone = false;

  const quality = {
    ratio: startRatio,

    // Kerää ruutujen kestoja. Palauttaa true, kun tarkkuus vaihtui.
    addFrame(seconds) {
      if (isDone || seconds > 0.25) return false; // pitkä katko ei kerro nopeudesta
      samples.push(seconds);
      if (samples.length < SAMPLE_COUNT) return false;
      const time = median(samples);
      samples.length = 0;
      return decide(time);
    },
  };

  function decide(time) {
    const isTesting = lastTime > 0;
    if (isTesting && time > lastTime * USEFUL_STEP) {
      const wasUseful = time < firstTime * USEFUL_TOTAL;
      quality.ratio = wasUseful ? lastRatio : startRatio;
      isDone = true;
      return true;
    }
    if (time <= SLOW_FRAME || quality.ratio <= LOWEST) {
      lastTime = 0;
      return false;
    }
    firstTime ||= time;
    lastTime = time;
    lastRatio = quality.ratio;
    quality.ratio = Math.max(LOWEST, quality.ratio * STEP);
    return true;
  }

  return quality;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}
