// Pelin aikainen näyttö: aika, pisteet, elämät ja ilmoitukset.
import { CFG } from '../config.js';
import { ownsBow } from '../entities/weapon.js';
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
    hud.ownsBow(ownsBow());
    hud.cinema(false);
    hud.titleCard('', '');
  },

  hearts(count) {
    if (shownHearts === count) return;
    shownHearts = count;
    [...byId('hearts').children].forEach((box, i) => box.classList.toggle('off', i >= count));
  },

  // Pomotaistelussa kelloa ei ole: null tyhjentää sen
  time(seconds) {
    if (seconds === null) {
      setText('time', '');
      return;
    }
    const whole = Math.ceil(seconds);
    setText('time', whole);
    setClass('time', 'low', whole <= LOW_TIME);
  },

  score: (points) => setText('score', points),
  countdown: (text) => setText('count', text),

  // total on tarinan kentän aaltojen määrä tai null, jos aallot eivät lopu
  wave(number, left, total = null) {
    if (number === null) {
      setText('wave', '');
      return;
    }
    const name = total ? `Aalto ${number}/${total}` : `Aalto ${number}`;
    setText('wave', left > 0 ? `${name}, jäljellä ${left}` : name);
  },

  // Ohje, joka näkyy aaltolaskurin paikalla, kun aallot on voitettu
  goal: (text) => setText('wave', text),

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

  // Aseet näkyvät vasta, kun niitä on kaksi
  ownsBow(isOwned) {
    byId('weapons').hidden = !isOwned;
  },

  weapon(kind) {
    setClass('slot-launcher', 'on', kind === 'launcher');
    setClass('slot-bow', 'on', kind === 'bow');
  },

  key(isHeld) {
    byId('key').hidden = !isHeld;
  },

  // Pomon elämäpalkki. boss: { name, share, isRaging } tai null, kun palkkia ei ole.
  boss(boss) {
    byId('boss').hidden = !boss;
    if (!boss) return;
    setText('bossname', boss.name);
    setClass('boss', 'raging', boss.isRaging);
    byId('bossbar').style.transform = `scaleX(${boss.share.toFixed(3)})`;
    byId('bosslag').style.transform = `scaleX(${boss.share.toFixed(3)})`;
  },

  // Esittelyklipin mustat palkit ja nimikyltti
  cinema(isOn) {
    byId('cinema').classList.toggle('on', isOn);
    byId('hud').classList.toggle('hushed', isOn);
  },

  titleCard(title, subtitle) {
    byId('card').replaceChildren(title, createElement('small', subtitle));
    byId('card').classList.toggle('on', title !== '');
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
