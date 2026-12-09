---
name: eazystock-larm
description: Larm i EazyStock (ES, Syncron), vyn Items → Item alerts. Täcker alla 51 larmtyper i grupperna Forecast, Replenishment, Configuration och Rotables, vad som utlöser dem (t.ex. Demand to date exceeds the forecast, trendlarmen och Demand type change), vilka trösklar i Forecasting configuration som styr dem, och hur man räknar larm per typ och beräkningsdatum. Har en rutin per larmtyp med tolkning och åtgärd, och förslag på hur ofta larmen ska läsas. Använd när en kund tycker att de får för många eller för få larm, när ett larm på en artikel ska förklaras, när en planerare undrar vad de ska göra med ett larm eller vill lägga upp en larmrutin, när en tröskel ska justeras, eller när antalet larm per larmtyp ska tas fram före och efter en ändring.
---

# EazyStock: larm

Larmen är planerarens att-göra-lista. ES skapar dem vid den dagliga beräkningen. Varje rad gäller en artikel på ett
lager, en larmtyp och ett beräkningsdatum (*calculation date*). Vissa larm kräver åtgärd, andra berättar bara att ES
har gjort något. Ger larmen för mycket brus slutar kunden läsa dem, och då missas även de viktiga. Därför handlar de
flesta larmärenden om att hitta en bra nivå, inte om att få bort larmen.

## Vyn

*Items → Item alerts* (`/views/systemalerts/systemalerts.xhtml`). Där filtrerar man på bl.a. lager, leverantör,
efterfrågetyp, larmgrupp, larmtyp och beräkningsdatum, och söker. Utfälld visar en rad en systemkommentar
(*System comment*) som ofta förklarar larmet. Vyn har också knappen **Export**, som laddar ner en fil och därför kräver
ok. Hur man läser och räknar i vyn med webbläsaren står i eazystock-webb.

Larmlistan finns bara i Classic. Go visar ett urval av larmtyperna i rutan *Alerts* på Home och artikelns larm i
*Item details*. Go har också signaler som **inte** är Item alerts och inte syns i larmlistan (RN 25.13, 25.15,
26.4):

- *Delayed* på en lagd order i fliken Open PO, och rutan *Delayed orders* på Home.
- Excess stock och risk of run-out per lagd order, från stock prediction.
- Supplier events på en orderrad. De gäller radens leverantör, inte artikelns standardleverantör (RN 25.14).

Vilka artiklar som riskerar att ta slut under ledtiden visar rapporten *Risk of run-out* i Classic. Den har filter på
det som är på väg in och på bristtid, se receptet i eazystock-webb.

## Larmtyper

ES har 51 larmtyper i fyra grupper: **Forecast** (21), **Replenishment** (16), **Configuration** (6) och **Rotables**
(8). Alla typer med förklaring finns i [references/larmtyper.md](references/larmtyper.md). Listan kan ändras mellan
versioner. Läs den i kundens miljö med `lista-val.js` i eazystock-webb om något inte stämmer.

**Vad man gör med varje larm** står i [references/rutiner.md](references/rutiner.md): vad larmet betyder, hur man
tolkar det och vilken åtgärd som passar, och ett förslag på hur ofta varje larm bör läsas. Outlierlarmen har en egen
månadsrutin i eazystock-prognos.

Trösklarna för prognoslarmen finns i *Forecasting configuration* → *Forecasting* › *Statistical forecast* ›
*Parameters and limits*, i den parameteruppsättning som gäller för artikeln (se eazystock-prognos).

### Demand to date exceeds the forecast

**Regel:** larm när efterfrågan hittills i perioden ligger mer än tröskeln över prognosens andel hittills. ES har bara
larm för för hög efterfrågan, inte för för låg.

- Förväntad efterfrågan hittills = periodens prognos × (dag i perioden / dagar i perioden).
- Larm när efterfrågan hittills > förväntad × (1 + tröskel).
- **Tröskel:** *Demand to date alert threshold* (%). Guiden anger 80–100 % som typiskt.

**Exempel** (från guiden): dag 10 av 30 och månadsprognos 90 ger förväntat 30. Med tröskeln 100 % blir det larm över
60, så 65 ger larm.

**Varför larmet ofta brusar:** tidigt i månaden är den förväntade andelen liten. På dag 7 av 31 är den ~23 %. Med
tröskeln 100 % blir det då larm redan när efterfrågan når ~45 % av månadsprognosen. Har artikeln en liten prognos,
t.ex. under lågsäsong, och klumpig efterfrågan, räcker en enda order. Larmet säger då mest att efterfrågan är ojämn,
inte att prognosen är fel.

**Åtgärder att föreslå:**
1. Höj tröskeln, t.ex. till 200–300 %. Testa först i en testuppsättning och jämför antalet larm.
2. Låt kunden filtrera larmlistan på efterfrågetyp, t.ex. bara Fast och Erratic, och på klass.
3. Ta reda på om larmtypen kan prioriteras eller stängas av per grupp i ES. Det har vi inte undersökt.

### Trendlarm (Large positive trend, Large negative trend)

Larm när artikelns trend är större än gränsen *Large positive trend alert limit factor* respektive *Large negative
trend alert limit factor* (%). Guiden rekommenderar 30 % och 20–40 % är typiskt. En låg gräns ger många larm som inte
går att agera på. Trend finns bara för de icke-intermittenta efterfrågetyperna Fast och Erratic (se eazystock-prognos).

### Demand type change

Fyra larm när artikeln byter efterfrågetyp: från intermittent (Slow, Lumpy) till normal (Fast, Erratic) och tillbaka,
och till eller från Obsolete eller Non-moving. De står inte i guiden. Bytet påverkar prognosmetoden och därmed
orderförslaget, så det är värt att titta på artiklar med högt värde. Många byten varje dag tyder på att trösklarna för
efterfrågetyp (*Demand type classification*) ligger nära kundens typiska efterfrågan.

### Övriga larmtyper

Slå upp typen i [references/rutiner.md](references/rutiner.md) och [references/larmtyper.md](references/larmtyper.md). Läs också systemkommentaren på raden och guidesidan
*Alerts*. Larmen i gruppen Configuration och Rotables pekar oftast på fel i filerna eller i uppsättningen, inte på
något planeraren kan åtgärda. Skriv in det du lär dig i referensfilen, med regel, tröskel och var tröskeln ställs in.

## Räkna larm

Gör så här när kunden vill veta hur många larm de får, eller före och efter en ändring:

1. Välj ett beräkningsdatum, oftast den senaste beräkningen. Datumfiltret tar formatet `YYYYMMDD`.
2. Räkna en larmtyp i taget och dessutom alla typer tillsammans. Filtret *Alert type group* ger en hel grupp.
3. Klicka "Click to show full summary" och läs *Total number of rows*. Det är antalet larmrader.
4. **Lita inte på rutan *Number of items*.** Enligt guiden räknar den artiklar med larm, men vi har sett den visa fler
   än antalet rader, vilket inte går ihop. Använd radantalet och skriv vad du har räknat.
5. Redovisa miljö, lager, beräkningsdatum, larmtyp, filter och antal. Upprepa med samma datum och filter efter
   ändringen, annars går siffrorna inte att jämföra.

## Förklara ett larm på en artikel

1. Läs larmraden: artikel, lager, larmtyp och beräkningsdatum. Fäll ut raden och läs systemkommentaren.
2. Läs artikelns prognos för perioden och efterfrågan hittills, eller trenden. Artikellänken öppnar Worksheet.
3. Läs tröskeln i den uppsättning som gäller för artikeln. Hur du ser vilken uppsättning det är står i
   eazystock-webb.
4. Räkna regeln med de faktiska värdena och visa uträkningen. Säg också om larmet pekar på ett verkligt
   prognosproblem eller bara på ojämn efterfrågan.

## Rapportera brister

Saknar skillen något, har den fel, eller beter sig ES inte som skillen beskriver, skapa en issue i `PolrSE/eazystock-skills` med
`gh api repos/PolrSE/eazystock-skills/issues` (REST). Leta dubbletter bland öppna och stängda issues först. Skriv på
svenska vad som hände, ES-version, webbläsare, vad som fungerade i stället och ett förslag. Inga kunddata. Går det
inte att skapa issuen, ge användaren texten. Detaljerna står i eazystock-webb, *Rapportera brister*.
