// Lataa omat äänitiedostot kansiosta sounds/.
const SOUND_FOLDER = new URL('../../sounds/', import.meta.url);

// Luettelossa voi olla pelkkä tiedoston nimi tai nimi ja asetukset
export const describe = (entry) => (typeof entry === 'string' ? { file: entry } : entry);

export async function loadBuffer(ctx, file) {
  if (!/\.\w{3,4}$/.test(file)) throw new Error(`nimestä ${file} puuttuu pääte, esimerkiksi .mp3`);
  const response = await fetch(new URL(file, SOUND_FOLDER));
  if (!response.ok) throw new Error(`tiedostoa ${file} ei löydy kansiosta sounds`);
  return ctx.decodeAudioData(await response.arrayBuffer());
}
