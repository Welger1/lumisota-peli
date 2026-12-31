# Omat äänet ja musiikki

Peli tekee äänensä koodilla. Kun lisäät tähän kansioon oman tiedoston, se korvaa koodilla tehdyn äänen.

## Näin lisäät äänen

1. **Tarkista lisenssi.** Repo on julkinen, joten käytä vain ääniä, jotka saa jakaa edelleen.
   Helpoin on CC0. Freesoundissa lisenssin voi valita haun suodattimesta.
2. **Muunna mp3:ksi**, jos tiedosto on wav. Wav on noin kymmenen kertaa suurempi ja hidastaa pelin latausta.
   - Audacity: _File → Export Audio → MP3_, laatu 128–160 kbps
   - Komentorivi: `ffmpeg -i ääni.wav -b:a 160k ääni.mp3`
3. **Leikkaa hiljaisuus alusta pois.** Muuten ääni kuuluu myöhässä.
4. **Anna lyhyt nimi**, kuten `kello.mp3`. Vältä välilyöntejä ja ääkkösiä.
5. **Lisää rivi tiedostoon `index.js`.** Kirjoita tiedoston koko nimi päätteineen:

   ```js
   export const SOUND_FILES = {
     bell: 'kello.mp3',
     roar: { file: 'karjunta.mp3', volume: 1.2 },
   };
   ```

6. **Kirjaa ääni tiedostoon `LAHTEET.md`.**
7. **Kokeile.** Avaa peli osoitteessa, jonka lopussa on `#debug`, ja aloita peli. Paina F12 ja kirjoita konsoliin
   esimerkiksi `peli.sound.roar()`. Jos tiedostoa ei löydy, konsoli kertoo syyn ja peli käyttää koodilla tehtyä ääntä.

Kun haluat alkuperäisen äänen takaisin, poista rivi tiedostosta `index.js`.

## Äänten nimet

| Nimi         | Milloin kuuluu                             |
| ------------ | ------------------------------------------ |
| `step`       | Askel                                      |
| `jump`       | Hyppy                                      |
| `land`       | Kova lasku maahan                          |
| `hook`       | Koukku tarttuu                             |
| `hurt`       | Pelaajaan osuu                             |
| `launch`     | Lumilinko laukeaa                          |
| `latch`      | Ase on taas valmis                         |
| `bow`        | Jääpuikkojousi laukeaa                     |
| `enemyThrow` | Lumiukko heittää                           |
| `hit`        | Osuma lumiukkoon                           |
| `smash`      | Lumiukko hajoaa                            |
| `boom`       | Jättilumipallo räjähtää                    |
| `pick`       | Esine kerätään                             |
| `wave`       | Aalto alkaa                                |
| `waveDone`   | Aalto on voitettu                          |
| `tick`       | Lähtölaskenta                              |
| `end`        | Peli päättyy                               |
| `key`        | Avain löytyy                               |
| `chest`      | Arkku aukeaa                               |
| `doors`      | Ovet tai luukku aukeavat                   |
| `bell`       | Kirkonkello, kun saavut kirkkoon           |
| `creak`      | Kattokruunun ketju tai jää natisee         |
| `crash`      | Kattokruunu putoaa                         |
| `heartbeat`  | Esittelyklipin sydämenlyönnit              |
| `title`      | Kalman nimikyltti ilmestyy                 |
| `roar`       | Kalma karjuu ennen hyökkäystä              |
| `laugh`      | Kalma kutsuu apureita tai voittaa pelaajan |
| `stomp`      | Kalman askel                               |
| `slam`       | Jäänuija iskeytyy lattiaan                 |
| `iceBreak`   | Jää särkyy                                 |
| `bossHurt`   | Kalman sydämeen osuu                       |
| `bossDeath`  | Kalma kaatuu                               |

## Musiikki

Musiikki lisätään samassa tiedostossa kohtaan `MUSIC_FILES`. Nimi on kentän tunnus:
`senaatintori`, `lahio`, `kirkko` tai `kellari`.

```js
export const MUSIC_FILES = {
  kirkko: { file: 'urut.mp3', volume: 0.2 },
};
```

- `volume`: 0.2–0.3 on sopiva, jotta osumat kuuluvat musiikin yli.
- `loopFrom`: kohta sekunteina, josta kappale jatkuu loputtuaan. Näin alkusoitto kuuluu vain kerran.
- Kellarin musiikki alkaa esittelyklipistä. Jos klipin ohittaa, musiikki hyppää kohtaan `loopFrom`.
