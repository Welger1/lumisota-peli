// Kentän rakennussarja. Kenttä kutsuu näitä, ja tulos on pelkkää dataa:
// render/world.js piirtää sen ja core/physics.js käyttää sen törmäyksiin.
import { makeSolid } from '../core/physics.js';

export const COLORS = {
  // Lumi ja kivi
  snow: 0xeaf1ff,
  ice: 0xa9cdf0,
  stone: 0x8d93a6,
  granite: 0xb9b4b8,
  dark: 0x3a4157,
  // Talot
  white: 0xf3efe9,
  yellow: 0xe9b95c,
  pink: 0xdb8f86,
  cream: 0xe8d6b4,
  blue: 0x7f9fc9,
  brick: 0xa5483c,
  dome: 0x3f8f7c,
  gold: 0xf2b84b,
  // Muut
  tram: 0x1f8a5b,
  tramRoof: 0xf0d9a0,
  wood: 0x8a5a3b,
  orange: 0xf0762f,
  tree: 0x2c6b4f,
  bronze: 0x4c6a63,
  window: 0xffd58a,
};

const GROUND = 80;

export class LevelKit {
  // hasGround = false, kun tehdään irtonainen esine eikä kokonaista kenttää
  constructor({ hasGround = true } = {}) {
    this.blocks = []; // valaistut laatikot
    this.lamps = []; // hehkuvat laatikot: ikkunat ja lamput
    this.glows = []; // valoläikät maassa
    this.shell = []; // ulkoseinät ja katot, jotka eivät luo varjoja
    this.candles = []; // lepattavat liekit
    this.shafts = []; // ikkunoista lankeavat valokiilat
    this.lights = []; // oikeat pistevalot. Pidä määrä pienenä, koska ne ovat raskaita.
    this.texture = 'plain'; // seuraavien laatikoiden pinta, katso render/textures.js
    this.solids = hasGround ? [makeSolid(-GROUND, -4, -GROUND, GROUND, 0, GROUND)] : []; // törmäykset
  }

  // Kiinteä laatikko. (x, z) on keskipiste ja y pohjan korkeus.
  box(x, y, z, w, h, d, color) {
    this.decor(x, y, z, w, h, d, color);
    this.solid(x, y, z, w, h, d);
  }

  // Koristelaatikko, jonka läpi voi kulkea
  decor(x, y, z, w, h, d, color) {
    this.blocks.push({ x, y: y + h / 2, z, w, h, d, color, texture: this.texture });
  }

  // Ulkoseinä tai katto. Valo pääsee sen läpi sisätilaan.
  wall(x, y, z, w, h, d, color) {
    this.shell.push({ x, y: y + h / 2, z, w, h, d, color, texture: this.texture });
    this.solid(x, y, z, w, h, d);
  }

  // Näkymätön este
  solid(x, y, z, w, h, d) {
    this.solids.push(makeSolid(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2));
  }

  // Itsestään hehkuva laatikko
  lamp(x, y, z, w, h, d, color = COLORS.window) {
    this.lamps.push({ x, y: y + h / 2, z, w, h, d, color });
  }

  // Valoläikkä maassa
  glow(x, y, z, size, color = 0xffffff) {
    this.glows.push({ x, y, z, size, color });
  }

  // Kynttilä: vahaosa ja liekki. y on kynttilän alareuna.
  candle(x, y, z, height = 0.4, size = 1, color = 0xffb060) {
    const texture = this.texture;
    this.texture = 'plain';
    this.decor(x, y, z, 0.12 * size, height, 0.12 * size, 0xf4ead2);
    this.texture = texture;
    this.candles.push({ x, y: y + height, z, size, color });
  }

  // Valokiila ikkunasta (from) lattiaan (to)
  shaft(from, to, width, color, strength, isAlongX = false) {
    this.shafts.push({ from, to, width, color, strength, isAlongX });
  }

  light(x, y, z, color, strength, range) {
    this.lights.push({ x, y, z, color, strength, range });
  }

  // Ohut lumikerros laatikon päälle
  snowTop(x, y, z, w, d, thickness) {
    this.blocks.push({ x, y, z, w, h: thickness, d, color: COLORS.snow });
  }

  // Paksu lumireunus, joka tulee hieman reunojen yli
  snowCap(x, y, z, w, d) {
    this.decor(x, y, z, w + 0.3, 0.25, d + 0.3, COLORS.snow);
  }
}
