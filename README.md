# Mycel

Ett psykedeliskt tower defense-spel i en levande svampskog. Du är nätverket under marken. Väx, lys upp mörkret och håll insekterna borta från hjärtat.

**[Spela här](https://anderbergpeter.github.io/mycel/)**

Spelet går att spela på dator och i mobilen. Öppna länken i Safari, Chrome eller Edge. Det kräver WebGL 2. Det har pulserande färger och ljus. Dra ner trippens styrka i inställningarna om du är känslig.

## Kontroller

| Knapp | Gör |
| --- | --- |
| Vänsterklick | Bygg eller välj |
| Högerdrag | Vrid och luta kameran |
| Hjul | Zooma |
| W A S D | Flytta kameran |
| 1 till 6 | Välj växt |
| T | Dra egen tråd |
| Mellanslag | Puls |
| N | Släpp fram nästa våg |
| F11 | Helskärm |

| I mobilen | |
|---|---|
| Ett finger | Flytta kameran |
| Nyp | Zooma |
| Vrid två fingrar | Vrid kameran |
| Två fingrar upp eller ner | Luta kameran |
| Tryck på en växt | Uppgradera eller ta bort |
| Välj en växt, dra den på plats och tryck på Plantera | Bygg |

## Bygga

```
npm install
node build.mjs
```

Då skapas `index.html`, som är hela spelet i en fil. `node bot.mjs 0.7 3` låter en bot provspela tre omgångar för att kontrollera balansen. `node pack.mjs` bygger ett Windowsprogram och kräver Go.

## Tack till

[three.js](https://threejs.org) (MIT), [fflate](https://github.com/101arrowz/fflate) (MIT) samt typsnitten Modak och Alegreya Sans (SIL Open Font License).
