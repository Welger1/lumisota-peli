// Selaimen muisti. Se voi puuttua tai olla estetty, joten virheet ohitetaan.

export const store = {
  getNumber(key, fallback) {
    try {
      return Number(localStorage.getItem(key)) || fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Tallennus ei ole käytössä: peli toimii silti
    }
  },
};
