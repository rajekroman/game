# QA report — Lovec vltavínů Full Release 7.0

## Rozsah kontroly

Kontrola pokrývá statickou validaci zdrojů, mobilní runtime na výšku a naležato, ukládání rozehraného levelu, kritický průchod příběhem, bossy, nebezpečí a finální porotu.

## Požadavky uživatele

- Kamera o 50 % blíž: **PASS** — konstanta `CAMERA_ZOOM = 1.5`, potvrzeno ve všech pěti levelech.
- Odstranění krychlových objektů: **PASS** — žádné `cube`, `BoxGeometry` ani krychlové herní archetypy.
- Unikátní NPC: **PASS** — 8 samostatných vizuálních profilů (player, vaclav, petra, milan, jana, police, karel, franta).
- Briefing na začátku každého levelu: **PASS** — 5/5 levelů, každý má kontext, důvod a tři úkoly.
- Hlavní cíl Na zelené vlně v KD Slávie: **PASS** — uveden v menu, briefingu a finále.

## Mobilní runtime — 390 × 844

- titulní obrazovka: PASS;
- briefing prvního levelu: PASS;
- dotykové ovládání: PASS;
- rozhovor a souhlas Václava: PASS;
- kopání a přidání kamene: PASS;
- určovací obrazovka Ločenice: PASS;
- vykopání a zahrabání díry v Nesměni: PASS;
- Karlův kužel nebezpečí: PASS, heat po 0,45 s ≈ 26.55 %;
- Karel poražen po třech zásazích: PASS;
- finální výběr poroty: PASS;
- dosažený výsledek: **Hlavní cena Zelené vlny**;
- JavaScript runtime errors: 0;
- console errors: 0.

## Landscape runtime — 844 × 390

- inicializace všech pěti levelů: PASS;
- canvas 844 × 390 ve všech levelech: PASS;
- dotykové ovládání ve všech levelech: PASS;
- pohyb hráče: PASS;
- runtime errors: 0.

## Ukládání a celý příběh

- snapshot před uložením: Chlum, 2/4 nálezy, 6 kamenů;
- snapshot po obnovení: shodný, bez duplikace: **PASS**;
- dokončení Chlum → Ločenice → Nesměň → Besednice: 4/4 obrazovky dokončení: PASS;
- briefing levelů 2–5: všechny mají tři úkoly a vysvětlení: PASS;
- vstup do Slávie: PASS;
- počet dokončených lokalit ve finále: 5/5;
- finální porota: PASS;
- výsledek celého průchodu: **Hlavní cena Zelené vlny**;
- runtime errors: 0.

## Opravené logické problémy

- sběr na Chlumu je blokovaný před souhlasem Václava;
- Ločenice generuje čtyři pravé a dva falešné vzorky, takže požadavek tří pravých kamenů je vždy splnitelný;
- jedna chyba v Ločenici je tolerována;
- Nesměň nelze dokončit s otevřenou dírou;
- velké stromy, bagry a hluboké jámy mají kolize;
- noční maska nevymaže scénu pod hráčem;
- doprava v Malši nezačíná v bezprostřední kolizi s hráčem;
- pátý level se započítá do dokončených lokalit;
- uložení zachovává aktivní objekty, předměty, hotspoty, runtime a polohu hráče;
- storage má paměťový fallback, pokud prohlížeč odmítne `localStorage`;
- selhání načtení uložené hry nezanechá runtime s prázdným světem.

## Hudba

- city.wav: 36.23 s, 11025 Hz, 16 bit, 1 kanál
- field.wav: 50.00 s, 11025 Hz, 16 bit, 1 kanál
- forest.wav: 58.06 s, 11025 Hz, 16 bit, 1 kanál
- meadow.wav: 30.64 s, 11025 Hz, 16 bit, 1 kanál
- night.wav: 67.50 s, 11025 Hz, 16 bit, 1 kanál

## Omezení kontroly

Automatizovaný runtime proběhl v mobilní emulaci Chromia. Pinch-zoom, PWA zobrazení a chování zvuku na pozadí je implementováno pro iOS, ale fyzický Safari/iPhone může mít odlišnosti dané konkrétní verzí systému. Po publikaci je proto vhodná krátká finální kontrola na cílovém iPhonu.
