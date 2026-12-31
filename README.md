# Lumisota Helsinki

Selaimessa pelattava ensimmäisen persoonan lumisota talvisella torilla. Hajota lumiukot aalto kerrallaan, liiku katoille tarttumakoukulla ja ammu lumipalloja lingolla.

_A browser-based first-person snowball game set in a wintry, box-style Helsinki. Built with Three.js and plain JavaScript modules, with no build step._

![Pelinäkymä: lumilinko, kolme lumiukkotyyppiä ja tuomiokirkko](kuvat/peli.jpg)

![Lähiön piha pakkasaamuna](kuvat/lahio.jpg)

![Kirkkosali, kaapu-ukot ja kattokruunut](kuvat/kirkko.jpg)
![Jäätynyt krypta ja Kalma, kellarin routakuningas](kuvat/kellari.jpg)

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

| Näppäin            | Toiminto                      |
| ------------------ | ----------------------------- |
| W A S D            | Liiku                         |
| Hiiren vasen       | Ammu                          |
| Hiiren oikea tai E | Pidä pohjassa: tarttumakoukku |
| Q                  | Ammu jättilumipallo           |
| 1, 2 tai rulla     | Vaihda asetta                 |
| Välilyönti         | Hyppää                        |
| Shift              | Juokse                        |
| Esc                | Tauko                         |
| M                  | Äänet päälle tai pois         |

## Ominaisuudet

- Neljä kenttää: talvinen tori, lähiön piha, kirkkosali ja jäätynyt krypta. Jokaisella on oma ennätyksensä.
- Kirkkosali löytyy torilta: tuomiokirkon ovet aukeavat, kun kolme aaltoa on voitettu
- Kattokruunut voi ampua alas ketjusta lumiukkojen päälle
- Alttarin takana on lukittu luukku. Avain odottaa jossain korkealla.
- Kellarissa on pomotaistelu, jolla on esittelyklippi, oma elämäpalkki ja kolme vaihetta
- Jääpuikkojousi: hidas ja voimakas ase, joka lävistää rivissä olevat. Löydetty jousi säilyy kaikissa kentissä.
- Vaikeutuvat aallot, joiden voittamisesta saa lisäaikaa
- Kolme lumiukkotyyppiä: tavallinen, nopea ja iso
- Lumiukot etsivät reitin pelaajan luo ja heittävät kaaressa myös katoille
- Glögiä ja jättilumipalloja kerättäväksi, enimmäkseen katoilta
- Komboputki, joka nostaa pisteet jopa viisinkertaisiksi
- Äänet tehdään koodilla, mutta ne voi korvata omilla tiedostoilla

## Koodin rakenne

```
js/
├── main.js        käynnistys ja pääsilmukka
├── config.js      kaikki säädöt: nopeudet, aallot, ase ja vaikeus
├── core/          törmäykset, reitinhaku, ohjaus, äänet ja virheiden näyttö
├── levels/        kentät ja niiden rakennuspalikat
├── entities/      pelaaja, koukku, aseet, lumiukot, pomo, ammukset ja esineet
├── game/          kierroksen kulku, pisteet ja säännöt
├── render/        kamera, taivas, kentän piirto ja kuvan tarkkuus
└── ui/            valikko, pelin aikainen näyttö ja kehittäjän tiedot
sounds/            omat äänet ja musiikki
tests/             automaattiset testit
```

### Omat äänet ja musiikki

Kopioi mp3-tiedosto kansioon `sounds/` ja lisää sille rivi tiedostoon `sounds/index.js`.
Tarkat ohjeet ja äänten nimet ovat tiedostossa [sounds/README.md](sounds/README.md).

### Uusi kenttä

1. Kopioi `js/levels/lahio.js` uudelle nimelle ja muuta tunnus, nimi, paikat ja `build`-funktio.
   Valmiita osia, kuten taloja, lamppuja ja lumivalleja, on tiedostoissa
   `js/levels/pieces.js` ja `js/levels/suburb-pieces.js`.
2. Lisää kenttä luetteloon tiedostossa `js/levels/index.js`.
3. Aja `npm test`. Testit tarkistavat esimerkiksi, että lumiukot pääsevät pelaajan luo.

Kentän valinta ilmestyy valikkoon itsestään, kun kenttiä on vähintään kaksi.

### Uusi lumiukkotyyppi

1. Lisää tyyppi tiedoston `js/config.js` kohtiin `enemies` ja `wave.counts`.
2. Anna sille villapaidan väri ja päähine tiedostossa `js/entities/enemy-model.js` sekä kaapu ja
   zombiasu tiedostoissa `monk-model.js` ja `zombie-model.js`.
3. Lisää sen hyppyvauhti kohtaan `HOP_SPEED` tiedostossa `js/entities/enemy-ai.js`.

## Vianetsintä

- Jos peli kaatuu, ruudulle tulee virheen vaihe, tiedosto ja rivi.
- Avaa peli osoitteessa, jonka lopussa on `#debug`, niin näet ruutunopeuden, tilan ja pelaajan paikan.
  Silloin valikossa ovat kaikki kentät, `peli.openDoors()` avaa ovet heti
  ja `peli.takeKey()` antaa kellarin avaimen.
  Pelin osat ovat silloin selaimen konsolissa nimellä `peli`, esimerkiksi `peli.game.giants = 3`.

## Testit ja muotoilu

Tarvitset [Node.js](https://nodejs.org):n version 22 tai uudemman. Peli itse ei tarvitse sitä.

```bash
npm test
npm run format
```

## Suorituskyky

- Kentän kiinteät laatikot piirretään muutamalla piirtokutsulla (`InstancedMesh`).
- Varjot lasketaan vain kerran, koska kenttä ei liiku.
- Lumipallot ja lumipöly käyttävät valmiiksi varattuja paikkoja.
- Piirtotarkkuus laskee itsestään, jos kone hidastelee.

## Versiot

- **v2.6.0** Pyöristetyt kaapu-ukot ja zombit, yksityiskohtaisempi Kalma, taistelumusiikki ja uudet äänet
- **v2.5.0** Jäätynyt krypta, pomotaistelu, jääpuikkojousi, putoavat kattokruunut ja omien äänten tuki
- **v2.4.0** Kirkkosali: ovet torilta, kaapu-ukot, pikselipinnat, kynttilänvalo ja kaiku
- **v2.3.0** Uusi kenttä: lähiön piha
- **v2.2.0** Koodi jaettu selkeisiin osiin, tuki useille kentille, virheilmoitukset ja testit
- **v2.1.1** Terävämpi kuva, kun selain rajoittaa ruutunopeutta
- **v2.1** Lumilinko
- **v2.0** Aallot, uudet lumiukot, kerättävät esineet ja kombot
- **v1.0** Perusversio

## Tekijät

Suunnittelun suunta, pelitestaus ja päätökset: [Welger1](https://github.com/Welger1). Koodi on kirjoitettu yhdessä Anthropicin Clauden kanssa.

Pelin lisenssi on [MIT](LICENSE). Mukana on [Three.js](https://threejs.org) 0.187.0, jolla on oma [MIT-lisenssinsä](lib/LICENSE-three.txt).

Äänten tekijät ovat tiedostossa [sounds/LAHTEET.md](sounds/LAHTEET.md).
