// Pelin aikainen näyttö: aika, pisteet, elämät ja ilmoitukset.
import { CFG } from '../config.js';
import { byId, createElement, flash, setClass, setText } from './dom.js';

const LOW_TIME = 10;
let shownHearts = null;

export const hud = {
  init() {
    const boxes = Array.from({ length: CFG.round.hearts }, () => createElement('i', ''));
    byId('hearts').replaceChildren(...boxes);
  },

  reset(game, hearts) {
    hud.hearts(hearts);
    hud.time(game.timeLeft);
    hud.score(game.score);
    hud.wave(1, 0);
    hud.combo(game.combo, 0);
    hud.giants(game.giants);
  },

  hearts(count) {
    if (shownHearts === count) return;
    shownHearts = count;
    [...byId('hearts').children].forEach((box, i) => box.classList.toggle('off', i >= count));
  },

  time(seconds) {
    const whole = Math.ceil(seconds);
    setText('time', whole);
    setClass('time', 'low', whole <= LOW_TIME);
  },

  score: (points) => setText('score', points),
  countdown: (text) => setText('count', text),

  wave(number, left) {
    setText('wave', left > 0 ? `Aalto ${number}, jäljellä ${left}` : `Aalto ${number}`);
  },

  // share = jäljellä oleva osuus komboajasta, 0..1
  combo(multiplier, share) {
    const isOn = multiplier > 1;
    setClass('combo', 'on', isOn);
    if (!isOn) return;
    setText('combotext', `x${multiplier}`);
    byId('combobar').style.transform = `scaleX(${share.toFixed(2)})`;
  },

  giants(count) {
    setText('giants', `Q Jättipallo ${count}`);
    setClass('giants', 'wait', count === 0);
  },

  aim(canHook, isHookReady) {
    setClass('cross', 'can', canHook);
    setClass('hook', 'wait', !isHookReady);
  },

  hitMarker: () => flash('marker', 220),

  // Tähtäimen yläpuolella nouseva teksti
  pop(text) {
    const label = createElement('b', text);
    label.onanimationend = () => label.remove();
    byId('pops').append(label);
  },

  // Osuma pelaajaan. angle osoittaa suunnan, josta pallo tuli.
  hurt(angle) {
    flash('hurt', 700);
    byId('hurtdir').style.transform = `rotate(${angle}rad)`;
    flash('hurtdir', 900);
  },

  banner(title, subtitle) {
    const banner = byId('banner');
    banner.replaceChildren(title, createElement('small', subtitle));
    const frames = [
      { opacity: 0 },
      { opacity: 1, offset: 0.1 },
      { opacity: 1, offset: 0.8 },
      { opacity: 0 },
    ];
    banner.animate(frames, { duration: 2800 });
  },
};
