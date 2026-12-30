// Virheiden näyttäminen. Jos jokin menee rikki, peli pysähtyy ja kertoo, missä vika on.

// Pääsilmukka kirjoittaa tähän, mitä osaa se on juuri päivittämässä
export const trace = { step: 'käynnistys' };

let reported = false;
export const hasFailed = () => reported;

export function reportError(error) {
  if (reported) return; // ensimmäinen virhe on yleensä se oikea syy
  reported = true;
  console.error(`Virhe vaiheessa "${trace.step}":`, error);
  if (document.pointerLockElement) document.exitPointerLock();
  const where = String(error?.stack ?? '').match(/js\/[\w/-]+\.js:\d+/)?.[0] ?? 'tuntematon paikka';
  document.getElementById('error-step').textContent = trace.step;
  document.getElementById('error-where').textContent = where;
  document.getElementById('error-message').textContent = error?.message ?? String(error);
  document.getElementById('error').hidden = false;
}

export function watchErrors() {
  addEventListener('error', (e) => reportError(e.error ?? e.message));
  addEventListener('unhandledrejection', (e) => reportError(e.reason));
}
