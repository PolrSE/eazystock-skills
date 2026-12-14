---
name: eazystock-orderforslag
description: Förklarar varför EazyStock (ES, Syncron) vill köpa en artikel, eller varför inte, för både slutanvändare (inköpare, planerare) och konsulter. Använd när någon frågar "varför vill ES köpa den här?", "varför föreslår ES 500 st?", "varför så mycket?", "varför nu?", "varför kommer inget förslag?" eller "varför har artikeln överlager?", undrar över en rad i Order lines eller Recommended orders, eller vill se orderhistorik, prognos, parametrar och policy för en artikel, gärna visuellt. Skillen läser artikeln i ES Go med ett färdigt skript, bara läsning. När Go är spärrat läser den Worksheet i Classic och samma API. Den går igenom kedjan effektivt lager → beställningspunkt → orderkvantitet och visar förklaringen med diagram. Varningar visas för överstyrningar och misstänkta datafel, t.ex. saknad leverantör eller orimligt pris. Använd den också när användaren bara klistrar in ett artikelnummer och frågar om förslaget.
---

# Varför vill ES köpa?

Den här skillen svarar på den vanligaste frågan från ES-användare: varför finns den här orderraden, och varför just
det här antalet? Svaret ska kunna läsas av en inköpare som aldrig hört ordet *order level*. En konsult ska ändå
kunna se exakt vilka värden förklaringen bygger på.

Bakgrunden, alltså hur ES räknar, finns i eazystock-grunder. Navigering i ES och lässkript för andra vyer finns i
eazystock-webb. Den här skillen innehåller det som behövs för just orderförslag.

## Regler

- **Bara läsa.** Kundens ES är produktion. Det är fritt att navigera, söka, öppna en artikel och köra lässkriptet.
  Klicka aldrig på Confirm, Ignore, Export, Order fill-up, Add manual order line, pennorna i Item details eller
  omräkningsknappen (ikonen sync) utan uttryckligt ok i chatten. Hela listan finns i eazystock-webb.
- **Logga aldrig in själv.** Visas inloggningssidan, be användaren logga in och fortsätt när hen säger till.
- **Kunddata stannar i samtalet.** Visa förklaringen i chatten. Publicera den inte som delbar sida eller artifact
  utan att användaren ber om det, och lägg aldrig in kunddata i ett repo.

## Läget

Kontrollera först om du är i Go (Evolution UI, `/go/`) eller Classic (`/views/`), se eazystock-webb, *Läget*.
Skriptet kontrollerar det också och säger till om sidan är fel. Skriv alltid i svaret vilket läge underlaget kommer
från. I Classic, eller när Go är spärrat, läses förslaget inte (`forslag` saknas). Säg då att raden i *Recommended
orders* inte är läst, och läs den i Classic om frågan gäller antalet.

## Recept: viktigaste orderförslagen

För "vilka orderförslag är viktigast?" eller "vad ska jag köpa först?".

1. **Kontrollera att kunden använder ES orderförslag.** Vissa kunder tar bara prognosen (och ibland buffertlagret)
   från ES och planerar inköpen i affärssystemet. Då styr Recommended orders inte inköpet, och svaret ska säga det.
2. **Classic:** öppna *Recommended orders* (`/views/orderlinerecommendations/orderlinerecommendations.xhtml`). Status
   är förvald till *Pending*. Kör `classic.js` (eazystock-webb) och:
   ```js
   esk.start(async e => {
     await e.sok();
     const sum = await e.summering();
     await e.sortera('Cov. at due', 'asc'); const bradskande = e.tabell().rader.slice(0, 25);
     await e.sortera('Value', 'desc');      const storst = e.tabell().rader.slice(0, 25);
     return { sum, bradskande, storst };
   })
   ```
   Bläddra inte igenom alla sidor för en topplista. *Cov. at due* är täckningen i dagar när ordern kommer fram:
   negativt betyder brist före leverans. Sortera stigande ger de mest brådskande först. Sida 1 av den listan består
   ofta bara av billiga C-artiklar med lång ledtid. Utgå därför från listan sorterad på Value och lyft fram raderna med
   negativ *Cov. at due*, särskilt i VAU-klass A–B. Varje rad har `itemId` (till steg 4), `Order quantity` och,
   när beloppet också finns i leverantörens valuta, `Value (tooltip)`.
3. **Go (Evolution UI):** *Order lines* har samma uppgifter i AG Grid. Läs med `las-go-tabell.js`. Sortering i Go
   är inte provkörd.
4. **Djupläs de tre till fem viktigaste** med `las-orderforslag.js` (API-läge med `ID` från artikellänken) och
   förklara dem enligt stegen nedan.
5. **Svara** med summeringen (antal rader och totalt värde), listan med varför varje rad är viktig, vad som bör
   kontrolleras (leverantör saknas, `(Saknas)` med runda värden, orimligt stora belopp) och i vilket läge du läste.
   Jämför alltid inköpspriset (`Value` / `Order quantity`) med styckkostnaden (`details.unitCost`). I ett test var
   den största raden i kronor en C-artikel med styckkostnad 1,71 kr och inköpspris cirka 470 kr. VAU-klassen, och
   därmed servicegraden, räknas på styckkostnaden, så en artikel kan vara en av de dyraste att köpa men ändå
   klassas som C.

## 1. Hitta artikeln

Item details i Go har adressen `/go/item-details?id=<id>`. `id` är ES interna id, inte artikelkoden.

- **Från en artikelkod:** öppna `/go/items?itemsSearchPhrase=<kod>`. Go skiljer inte på stora och små bokstäver och
  matchar delar av koden, så välj raden med exakt rätt kod. Länken på artikelkoden ger adressen. Läs den med `las-go-tabell.js` i eazystock-webb, i fältet
  `itemCode__lank`.
- **Från Order lines:** länken på artikelkoden (`item.itemCode__lank`) går direkt till Item details.
- **Flera lager:** samma artikel finns en gång per lager. Kontrollera `artikel.lager` i resultatet.
- **Go saknas eller är spärrat:** se *När Go saknas* nedan.

## 2. Läs artikeln

Kör [scripts/las-orderforslag.js](scripts/las-orderforslag.js) på Item details. Skicka hela filen som `text` till
`javascript_tool`. Skriptet läser rutorna på sidan och hämtar resten med GET-anrop mot samma API som sidan använder.
Vad som hämtas varifrån står i [references/datakallor.md](references/datakallor.md).

Skriptet returnerar `startat` direkt, eftersom Claude in Chrome inte väntar in ett promise (se eazystock-webb,
*Starta och läs av*). Läs av med `JSON.stringify(window.__esOrderforslag)` i ett nytt anrop tills `klar` är `true`.
Svaret står i `resultat`. Tabellen nedan anger fälten i `resultat`.

| Behöver | I resultatet |
| --- | --- |
| Effektivt lager (EFF) | `falt['stock-effective']` |
| Lagersaldo i dag | `simulering[0].saldo` |
| Öppna inköpsorder | `oppnaIO` |
| Beställningspunkt (OL) | `falt['replenishment-order-level']` |
| Buffertlager (BS) | `falt['replenishment-buffer-stock']` |
| Prognos under ledtiden | `falt['replenishment-forecast-over-lead-time']` |
| Ledtid | `falt['supplier-lead-time']` |
| OOQ och COOQ | `falt['replenishment-optimum-order-qty']`, `falt['replenishment-constrained-optimum-order-qty']` |
| MOQ och multipel | `falt['supplier-minimum-order-qty']`, `falt['supplier-order-qty-granularity']` |
| Order per år (NOOPY) | `falt['replenishment-orders-per-year']`, `falt['replenishment-order-cycle']` |
| Policy | `falt['inventory-policy']`, `['replenishment-target-item-fill-rate']`, `['policy-picks']`, `['policy-vau']`, `['policy-demand-distribution']` |
| Prognosens karaktär | `falt['forecast-demand-type']`, `['details-trend']`, `['seasonality-status']`, `['seasonality-applied-profile-name']` |
| Prognos och historik | `nyckeltal.f12`, `nyckeltal.efterfragan12`, `nyckeltal.efterfraganForeg12`, `manader`, `perAr` |
| Förslaget | `forslag[0]`: `quantity`, `expectedDeliveryDate`, `orderCost`, `knownDemand`, `orderType` |
| Överstyrningar | `avvikelser` (gällande värde skiljer sig från systemets) |
| Brist och larm | `nyckeltal.forstaBrist`, `larm` |
| Styckkostnad | `falt['details-unit-cost']` |

Inköpspriset finns inte i Item details. Läs det i Order lines (kolumnen `purchasePrice`) eller räkna
`orderCost / quantity`.

### När Go saknas

Skickar Go användaren till `/go/non-compliant-account` saknar kontot roller för Go. Det ordnar EazyStock support. Läs
artikeln i Classic så länge:

1. **Worksheet med `get_page_text`.** Öppna `/views/worksheet/worksheet.xhtml?itemId=<id>` (samma interna id som i
   Go, t.ex. från artikellänken i en Classic-tabell). Worksheet visar de flesta värden som text: *Stock balance*,
   *Effective stock*, *Order level*, *Buffer stock*, *Constr. optim. OQ* (COOQ), *Opt. order qty.* (OOQ), *NOOPY*,
   *Min./Mult. order qty.*, *Lead time for refill*, *Target SL*, *VAU class*, *Picks class*, *Inventory policy*,
   *Combined sys. fcst.*, *Combined eff. fcst.*, *Unit cost* och *Purchase price*. Använd `get_page_text`, inte
   `las-falt.js`. Med Claude in Chrome blockerades utdata från `las-falt.js` i Worksheet.
2. **Fliken Annual** i efterfrågedelen (flikarna *FORECAST GRAPH*, *FORECAST* och *ANNUAL*). Den ger efterfrågan och
   plock per år och *Demand for last 12 months*, *Demand 13–24 months ago*, *Number of picks for last 12 months* och
   *Forecast for next 12 months*. Det ersätter `nyckeltal` (`efterfragan12`, `efterfraganForeg12`, `f12`).
3. **API:t från Classic-fliken.** `GET /api/es/items/entries/<id>/adjustments/replenishment` gav HTTP 200 och JSON
   från en Classic-flik trots att Go var spärrat. Det visar överstyrningar, t.ex. en buffer stock satt med REPLACE,
   tydligare än Worksheet. `las-orderforslag.js` har ett API-läge för det här: sätt `ID` (eller `ARTIKEL` och vid
   behov `LAGER`) överst i skriptet och kör det på vilken inloggad ES-sida som helst. Då hämtas allt från API:t och
   `falt` får råa API-värden. Orderförslaget (`forslag`) läses inte, så läs det i *Recommended orders* i Classic.
   API-läget är provkört i NES 26.20.0 från en Classic-flik med ett konto utan Go-roller. Alla anrop gav svar.
   Ledtid, MOQ, multipel, servicegradsmål och NOOPY har andra nycklar i API-läget än i Go, se
   `references/datakallor.md`.

Kedjan i steg 3 är densamma. För frågan "hur bråttom?" kan du använda `simulering` från API-läget eller rapporten
*Risk of run-out* (eazystock-webb).

## 3. Bygg förklaringen

Svara på tre frågor i den här ordningen. Ange ES värden och räkna bara där det behövs för att visa sambandet.

**Varför nu?** Jämför EFF med OL. ES föreslår en order när EFF ≤ OL. Förklara båda med ord: effektivt lager är det som
finns plus det som redan är beställt, och beställningspunkten är buffertlagret plus vad som beräknas gå åt under
ledtiden. Finns inget förslag är EFF större än OL. Säg då hur stor marginalen är och när ES räknar med nästa order
(`framtida`, eller när det simulerade saldot närmar sig OL). Har artikeln larmet Excess stock ligger saldot över
`overlagergrans`.

**Varför så många?** Antalet är ungefär OOQ + (OL − EFF), avrundat uppåt till multipeln och minst MOQ. Visa uträkningen
med ES värden, t.ex. 300 + (128 − 125) = 303, avrundat till multipeln 120 blir 360. Förklara OOQ med ord: ungefär en
ordercykels förbrukning, ett halvår om artikeln beställs två gånger per år. Räkna inte ut OOQ själv utan läs den (se
Kända avvikelser). Skiljer det en enhet eller två mot förslaget är det avrundning. Större skillnader kan bero på känd
efterfrågan (`knownDemand`), max stock, pall- eller bulkregler eller att raden inte är en vanlig påfyllnad
(`orderType` är något annat än Refill).

**Hur bråttom?** Jämför `nyckeltal.forstaBrist` med leveransdatum. Tar lagret slut före leveransen blir det brist även
om ordern läggs i dag, och då har artikeln oftast larmet Risk of run-out. Simuleringen räknar med att förslaget
beställs.

Lägg sedan till sammanhanget:

- **Orderhistorik:** de senaste 12 månaderna mot de 12 före, toppmånader, och om någon månad är flaggad som avvikande
  (`flaggadeManader`).
- **Prognos:** F12 mot de senaste 12 månaderna. Ligger de långt isär, förklara det med trend, säsong eller
  efterfrågetyp. Säg om säsongsprofilen är artikelns egen eller en gruppprofil, och om prognosen är manuellt
  justerad (`prognosJusterad`). Djupare frågor om prognosen hör till eazystock-prognos.
- **Policy:** vilken lagerpolicy artikeln har, vilken servicegrad den ger och varför. Plockfrekvens och VAU (värde ×
  årsförbrukning) avgör klassen.
- **Överstyrningar:** förklara varje post i `avvikelser` och vad den ger för effekt. Vanligast är buffer stock satt
  till 0 med REPLACE. Det sänker beställningspunkten och ökar risken för brist.

## 4. Rimlighetskontroller

Gör alltid de här kontrollerna och visa det som slår till som varningar. Skriv "kontrollera", inte "fel", om du inte
är säker.

- **Leverantör saknas** (`(Saknas)` eller tomt). Pris och ledtid kan då vara standardvärden. I en kundmiljö hade alla
  rader utan leverantör samma runda inköpspris, och ordervärdet blev meningslöst.
- **Inköpspris och styckkostnad skiljer sig mycket**, t.ex. mer än tio gånger. Styckkostnaden styr VAU och därmed
  policyn och servicegraden.
- **Överstyrda parametrar** i `avvikelser`, särskilt buffer stock eller order level.
- **Antalet är större än F12**, alltså mer än ett års behov. Det beror oftast på MOQ eller multipel. Säg det rakt ut.
- **Brist före leverans:** det simulerade saldot är noll eller lägre före leveransdatum.
- **Prognosen avviker mycket från historiken**, t.ex. mer än 50 % åt något håll.
- **Lång ledtid.** Den driver upp beställningspunkten och gör förslaget känsligt för prognosfel.

## 5. Visa förklaringen

**Svaret** börjar med en eller två meningar med beslutet, t.ex. "ES vill köpa 360 st eftersom lagret plus det som är
beställt (125) har nått beställningspunkten (128)". Sedan kommer bilden och sist en kort lista med det som bör
kontrolleras. Visa inga formler för slutanvändare om de inte ber om det. Till konsulter tar du med uträkningen, fältens
id och vilka värden som är lästa i ES och vilka du har räknat fram.

**Visuellt:** finns verktyget `show_widget` (visualize), använd mallen
[assets/forklaring.html](assets/forklaring.html). Ersätt `__DATA__` med ett objekt med en nyckel per artikel. Har
objektet flera artiklar visas knappar att välja mellan.

```js
{ a: {
  kod: 'ART-1', txt: 'Beskrivning · leverantör · lager', badge: 'Köp 360 st · leverans 15 jan', knapp: 'ART-1 · 360 st',
  m: [['Effektivt lager','125','100 i lager + 25 på väg'], ['Beställningspunkt','128','systemet: 128'],
      ['Föreslaget antal','360','12 600 kr'], ['Ledtid','15 dagar','leverans 2027-01-15']],
  chain: [['ti-arrow-down','Varför nu','…'], ['ti-calculator','Varför 360','…'], ['ti-clock','Hur bråttom','…']],
  warn: [['w','Varning (gul)'], ['d','Allvarligt (röd)'], ['i','Information (grå)']],
  p: [['Policy','Standard'], ['Servicegrad','95 %'], ['Buffertlager','0','överstyrd']],
  d0: '2024-12', dem: [/* efterfrågan per månad från d0, hela månader */], f0: 11, fc: [/* prognos från månad d0 + f0 */],
  sim: [['12-08', 100, 128] /* MM-DD, saldo, order level, ur `simulering` */],
  simTitel: 'Simulerat lager framåt, förslaget inräknat'
} }
```

Diagrammen visar efterfrågan som staplar och prognosen som streckad linje, och det simulerade saldot mot
beställningspunkten. Varje artikel tar några tusen tecken, så visa högst fem åt gången.

Utan `show_widget` skriver du förklaringen som text: en rad med nyckeltalen, de tre frågorna som punkter, en kort
tabell med parametrar och policy, och varningarna.

## Kända avvikelser

- **OOQ ≠ F12 / NOOPY.** I en kundmiljö var OOQ ungefär 1,25 × F12 / NOOPY för alla artiklar med samma gruppsäsongsprofil.
  En artikel med egen profil stämde exakt. Orsaken är inte bekräftad, så läs OOQ i ES i stället för att räkna den.
- **Antalet kan skilja en enhet** mot formeln. Det är avrundning.
- **F12 i skriptet** räknas från månaden efter innevarande. Kolumnen *Forecast for next year* i Items kan skilja en
  enhet.
- **Simuleringen börjar** på senaste beräkningsdagen, som kan vara i går.
- **AI explanations** i Go förklarar också orderförslag. Funktionen är experimentell. Jämför den med siffrorna om
  användaren hänvisar till den.

## Rapportera brister

Saknar skillen något, har den fel, eller fungerar ett skript inte, skapa en issue i `PolrSE/eazystock-skills` med
`gh api repos/PolrSE/eazystock-skills/issues` (REST). Leta dubbletter bland öppna och stängda issues först. Skriv på
svenska vad som hände, ES-version, webbläsare, vad som fungerade i stället och ett förslag. Inga kunddata. Går det
inte att skapa issuen, ge användaren texten. Detaljerna står i eazystock-webb, *Rapportera brister*.
