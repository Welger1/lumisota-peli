// HTML-näyttö: valikko, pisteet, elämät ja osumamerkit. DOMia muutetaan vain, kun arvo vaihtuu.
import { CFG } from './config.js';
const $ = id => document.getElementById(id), last = {};
const set = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
const cls = (id, c, on) => { const k = id + c; if (last[k] !== on) { last[k] = on; $(id).classList.toggle(c, on); } };
const fade = (id, ms, from = 1) => $(id).animate([{ opacity: from }, { opacity: 0 }], { duration: ms, easing: 'ease-out' });

export const ui = {
  init() { $('hearts').innerHTML = '<i></i>'.repeat(CFG.round.hearts); },
  hearts(n) { if (last.h !== n) { last.h = n; [...$('hearts').children].forEach((e, i) => e.classList.toggle('off', i >= n)); } },
  time(s) { const n = Math.ceil(s); set('time', n); cls('time', 'low', n <= 10); },
  score(n) { set('score', n); },
  count(t) { set('count', t); },
  wave(n, left) { set('wave', left > 0 ? `Aalto ${n}, jäljellä ${left}` : `Aalto ${n}`); },
  banner(title, sub) { $('banner').replaceChildren(title, Object.assign(document.createElement('small'), { textContent: sub })); $('banner').animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 2800 }); },
  combo(n, share) { cls('combo', 'on', n > 1); if (n > 1) { set('combotext', `x${n}`); $('combobar').style.transform = `scaleX(${share.toFixed(2)})`; } },
  giants(n) { set('giants', `Q Jättipallo ${n}`); cls('giants', 'wait', !n); },
  aim(can, ready) { cls('cross', 'can', can); cls('hook', 'wait', !ready); },
  marker() { fade('marker', 220); },
  pop(text) { const b = document.createElement('b'); b.textContent = text; b.onanimationend = () => b.remove(); $('pops').append(b); },
  hurt(angle) { fade('hurt', 700); $('hurtdir').style.transform = `rotate(${angle}rad)`; fade('hurtdir', 900); },
  play() { $('menu').hidden = true; $('hud').hidden = false; },
  menu({ title, lead, button, stats, hud = false }) {
    $('title').textContent = title; $('lead').textContent = lead; $('play').textContent = button; $('play').disabled = false;
    $('stats').hidden = !stats;
    if (stats) $('stats').replaceChildren(...stats.map(([k, v]) => { const d = document.createElement('div'), t = document.createElement('dt'), n = document.createElement('dd'); t.textContent = k; n.textContent = v; d.append(t, n); return d; }));
    $('menu').hidden = false; $('hud').hidden = !hud; $('play').focus({ preventScroll: true });
  },
  note(t) { $('note').textContent = t; },
};
