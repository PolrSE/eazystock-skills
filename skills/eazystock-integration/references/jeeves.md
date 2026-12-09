# Jeeves som affärssystem

Den här filen gäller bara kunder som har Jeeves. Filerna och reglerna är desamma som för andra affärssystem (se
[SKILL.md](../SKILL.md)). Här beskrivs hur integrationen brukar byggas mot Jeeves och vilka anpassningar som är
vanliga. Kontrollera alltid hur just kundens integration är byggd innan du drar slutsatser. Anpassningarna skiljer
sig mellan kunder.

## Två sätt att bygga den

- **Jeeves EazyStock adapter**, som Jeeves säljer. Adaptern består av SSIS-paket och SQL Agent-jobb på kundens SQL
  Server (2012 eller senare), lokala mappar för in- och utfiler, en FTP-profil och ett selection ID per lagerställe.
  Bara en export- och en importparameter kan vara aktiv samtidigt. Konsulter som inte jobbar på Jeeves får installera
  den. Källa: adapterns installationsguide (2021).
- **Egen export.** Vyer och procedurer i kundens Jeeves-databas tar fram filerna. Ett schemalagt jobb skriver dem med
  `bcp` eller `sqlcmd` och flyttar dem över SFTP. Samma jobb hämtar exportfilerna från ES och läser in dem i Jeeves.

## Standardflödet

| Riktning | Vad | I Jeeves |
| --- | --- | --- |
| Till ES, dagligen | Item, Transactional Demand och Purchase Order | Artiklar per lagerställe med saldo och leverantörsdata, levererade kundorderrader och öppna inköpsorderrader |
| Till ES, vid behov | Forecast Adjustment, Item Override, Bill of Material, Replacement | Se respektive spec. Varje gränssnitt måste aktiveras av ES support |
| Från ES | Parameterexport | Beräknade parametrar (t.ex. beställningspunkt och orderkvantitet) skrivs till artikelns lagerställe |
| Från ES | Orderexport | Bekräftade order blir inköpsorder eller förslag i Jeeves |
| Från ES | Prognosexport | ES prognos per månad läses in som prognos i Jeeves. Exporten beställs av ES support |

## Vanliga anpassningar

- **Urval av artiklar.** Vilka artiklar som skickas styrs av ett urval, t.ex. aktiva, lagerförda eller bara vissa
  artikelkategorier. Ändras urvalet ändras också Full-filen, och artiklar som faller bort tas bort i ES.
- **Lagermappning.** Ett ES-lager kan samla flera lagerställen i Jeeves. En artikel kan också skickas på ett annat
  lagerställe än där den plockas, t.ex. inköpslagret. Kontrollera mappningen först när saldot i ES inte stämmer med
  Jeeves.
- **Enhetsomräkning.** En faktor används när Jeeves lagerför i en annan enhet än den man vill planera i, t.ex. meter
  mot styck. Samma faktor måste gälla åt båda hållen, även för order och prognos som läses tillbaka.
- **Prognos tillbaka till Jeeves.** Prognosen läses in per månad. Vissa kunder har flera prognostyper i Jeeves, t.ex.
  en för en särskild produktionsperiod. Stäm av att årssumman i Jeeves stämmer med ES F12.
- **Parametrar tillbaka till Jeeves.** Bestäm vilka fält i Jeeves som ska skrivas över och vilka som ägs av Jeeves.
  Kör inte Jeeves egna beställningsförslag parallellt med ES utan att kunden vet om det.
- **Orderexport.** Rader där leverantören är en lagerkod ska bli lageröverföringar i Jeeves, inte inköpsorder.
- **Prognosjusteringar från Jeeves.** Kända behov, t.ex. reserverade projekt, kan skickas som `RES`. `RES` är en
  golvnivå: prognosen blir minst summan av reservationerna. Eftersom `ADD`- och `RES`-rader alltid läggs in som nya
  måste exporten ta bort de gamla med en `D`-rad först. Annars höjs golvnivån för varje körning (se
  [forecast-adjustment.md](forecast-adjustment.md)).
- **Kontrollfrågor.** Frågor i Jeeves som hittar artiklar utan leverantör, MOQ som inte är en multipel av
  förpackningen och liknande. Kör dem före go-live och när ES visar orimliga förslag.

## Före go-live

- Kontrollera paketet. Professional ger bara parametrar, och säsong kräver Premium.
- Kunden testar i ungefär två veckor och godkänner sedan. Med strukturer (BOM) behöver kunden också validera buffer
  stock för strukturartiklarna och stämma av prognosen som läses in i Jeeves mot efterfrågan.

Källa: Polrs erfarenhet från Jeeves-integrationer och mejl med ES support. Uppgifterna är inte en del av ES spec.
