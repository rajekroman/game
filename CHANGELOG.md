# Changelog

## Full Release 7.0

### Kamera a prostředí

- kamera přiblížena přesně o 50 % (`CAMERA_ZOOM = 1.5`);
- odstraněn koncept generických krychlových objektů;
- organické stromy, valy, díry, haldy zeminy, borový les, bagry, řeka a architektura Slávie;
- kolize s velkými stromy, bagry a hlubokými výkopy.

### Postavy

- samostatný design hráče, Václava, Petry, Milana, Jany, policisty, Karla a Franty;
- rozdílné proporce, oblečení, vlasy, pokrývky hlavy, obličejové prvky a vybavení;
- bossové mají vlastní fáze a vizuální chování.

### Příběh a cíle

- briefing s kontextem, důvodem a třemi úkoly před každým levelem;
- sjednocený hlavní cíl: nejlepší sbírka a cesta na akci Na zelené vlně v KD Slávie;
- závěrečný výběr tří kamenů a hodnocení porotou.

### Opravy a logika

- Chlum neumožňuje kopání před souhlasem Václava;
- Ločenice garantuje dostatek pravých vzorků a toleruje jednu chybu;
- Nesměň vyžaduje zahrabání všech děr;
- noční viditelnost v Besednici nemaže scénu pod hráčem;
- bezpečný start dopravy v Malši;
- pátý level se správně započítá do dokončených lokalit;
- ukládá se přesný snapshot rozehrané lokality;
- ukládání funguje i v omezeném režimu bez `localStorage` pomocí paměťového fallbacku;
- odstraněny runtime pády při neúspěšném načtení uložené hry.
