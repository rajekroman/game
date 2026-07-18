# Lovec vltavínů: Na zelené vlně — Full Release 7.0

Kompletní mobilní webová hra vytvořená v Canvas 2D bez externích runtime knihoven.

## Hlavní cíl

Projít pět jihočeských lokalit, sestavit co nejkvalitnější a doloženou sbírku vltavínů a dorazit do **KD Slávie** na vltavínovou akci **Na zelené vlně**.

## Levely

1. **Chlum** — souhlas Václava, povrchový sběr po dešti a velký traktor.
2. **Ločenice** — písčitý bor, geoložka Petra a rozlišování pravého vltavínu od skla.
3. **Nesměň** — lesník Milan, tři průzkumné díry a jejich povinné zahrabání.
4. **Besednice** — indicie, besednický ježek, krádež a třífázový boss Krystalový Karel.
5. **Malše a KD Slávie** — dokumentace sbírky, Feták Franta, vstup na akci a výběr tří kamenů pro porotu.

Každý level začíná krátkým briefingem, který vysvětluje situaci, důvod úkolů a konkrétní kroky.

## Ovládání

### Mobil

- levý joystick: pohyb;
- pravé tlačítko: rozhlédnutí, rozhovor, kopání, sběr, zahrabání, vstup nebo zásah bosse;
- nota: zapnutí/vypnutí zvuku;
- pauza: uložení, pokračování nebo návrat do menu.

### Klávesnice

- WASD nebo šipky: pohyb;
- mezerník: kontextová akce;
- P nebo Escape: pauza.

## Implementované požadavky

- kamera používá trvalý zoom **1,5×**, tedy přiblížení o 50 %;
- herní prostředí nepoužívá generické krychlové objekty;
- každá důležitá postava má vlastní proporce, barvy, obličej a doplněk;
- briefing na začátku všech pěti levelů;
- ukládání rozehrané lokality bez duplikování kamenů a dokumentů;
- funkční ukazatel nebezpečí, kužely vidění a bossové;
- pět samostatných hudebních stop;
- finální porota a několik výsledků podle kvality sbírky.

## Spuštění lokálně

Hru otevírejte přes HTTP/HTTPS, nikoli jako soubor `file://`.

```bash
python3 -m http.server 8080
```

Potom otevřete `http://localhost:8080`.

## GitHub Pages

Repozitář obsahuje hotový workflow `.github/workflows/pages.yml`. Podrobný postup je v [DEPLOY.md](DEPLOY.md).

## Technická architektura

- Canvas 2D;
- čistý JavaScript, HTML a CSS;
- žádný WebGL/Three.js;
- žádná externí CDN;
- hudba a ikony jsou součástí repozitáře;
- žádný service worker, aby po aktualizaci nezůstával na iPhonu starý JavaScript.
