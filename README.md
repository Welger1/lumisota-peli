# Lumisota Helsinki

Selaimessa pelattava ensimmäisen persoonan lumisota talvisella torilla. Hajota lumiukot aalto kerrallaan, liiku katoille tarttumakoukulla ja ammu lumipalloja lingolla.

*A browser-based first-person snowball game set in a wintry, box-style Helsinki. Built with Three.js and plain JavaScript modules, with no build step.*

![Pelinäkymä: lumilinko, kolme lumiukkotyyppiä ja tuomiokirkko](kuvat/peli.jpg)

**[Pelaa selaimessa: lumisota.netlify.app](https://lumisota.netlify.app)** (tarvitset tietokoneen, näppäimistön ja hiiren)

## Pelaaminen omalla koneella

Peli käyttää JavaScript-moduuleja, joten avaa se paikallisen palvelimen kautta. Pelkkä `index.html`-tiedoston kaksoisnapsautus ei riitä.

```bash
git clone https://github.com/Welger1/lumisota-peli.git
cd lumisota-peli
python3 -m http.server 8000
```

Avaa sitten selaimessa <http://localhost:8000>.

## Ohjaus

| Näppäin | Toiminto |
|---|---|
| W A S D | Liiku |
| Hiiren vasen | Ammu lumilingolla |
| Hiiren oikea tai E | Pidä pohjassa: tarttumakoukku |
| Q | Ammu jättilumipallo |
| Välilyönti | Hyppää |
| Shift | Juokse |
| Esc | Tauko |
| M | Äänet päälle tai pois |

## Ominaisuudet

- Vaikeutuvat aallot, joiden voittamisesta saa lisäaikaa
- Kolme lumiukkotyyppiä: tavallinen, nopea ja iso
- Lumiukot etsivät reitin pelaajan luo ja heittävät kaaressa myös katoille
- Glögiä ja jättilumipalloja kerättäväksi, enimmäkseen katoilta
- Komboputki, joka nostaa pisteet jopa viisinkertaisiksi
- Äänet tehdään koodilla, joten äänitiedostoja ei ole

## Koodin rakenne

| Tiedosto | Tehtävä |
|---|---|
| `js/config.js` | Kaikki säädöt: nopeudet, aallot, ase ja vaikeus |
| `js/main.js` | Pääsilmukka, pelin tilat ja säännöt |
| `js/world.js` | Kenttä, valot ja lumisade |
| `js/physics.js` | Törmäykset ja säteet |
| `js/player.js` | Liikkuminen ja tarttumakoukku |
| `js/weapon.js` | Lumilingon malli ja animaatio |
| `js/enemies.js` | Lumiukkojen tyypit ja tekoäly |
| `js/nav.js` | Reitinhaku ruudukossa |
| `js/effects.js` | Lumipallot, lumipöly ja varoitusrenkaat |
| `js/pickups.js` | Kerättävät esineet |
| `js/input.js` | Näppäimistö ja hiiri |
| `js/audio.js` | Äänet |
| `js/ui.js` | Valikko ja pelin aikainen näyttö |

## Suorituskyky

- Kentän kiinteät laatikot piirretään muutamalla piirtokutsulla (`InstancedMesh`).
- Varjot lasketaan vain kerran, koska kenttä ei liiku.
- Lumipallot ja lumipöly käyttävät valmiiksi varattuja paikkoja.
- Piirtotarkkuus laskee itsestään, jos kone hidastelee.

## Versiot

- **v2.1.1** Terävämpi kuva, kun selain rajoittaa ruutunopeutta
- **v2.1** Lumilinko
- **v2.0** Aallot, uudet lumiukot, kerättävät esineet ja kombot
- **v1.0** Perusversio

## Tekijät

Suunnittelun suunta, pelitestaus ja päätökset: [Welger1](https://github.com/Welger1). Koodi on kirjoitettu yhdessä Anthropicin Clauden kanssa.

Pelin lisenssi on [MIT](LICENSE). Mukana on [Three.js](https://threejs.org) 0.187.0, jolla on oma [MIT-lisenssinsä](lib/LICENSE-three.txt).
