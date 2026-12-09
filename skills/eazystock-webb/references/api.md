# Internt API (`/api/es/`)

Både Classic och Go hämtar data från ett internt REST-API under `https://<miljö>.eazystock.cloud/api/es/`. Det är
inte dokumenterat av Syncron, kan ändras utan förvarning och ska bara användas för att **läsa**. Verifierat mot
NES 26.20.0.

## Kan Claude använda det?

Ja, via webbläsaren. Anropen görs med `fetch` i en flik där användaren redan är inloggad, med verktyget
`javascript_tool`. Sessionen följer med automatiskt eftersom anropet går till samma domän. Claude läser aldrig ut
cookies eller token och anropar aldrig API:t utanför webbläsaren.

- Alla anrop är `GET` med `headers: { Accept: 'application/json' }`. `POST`, `PUT` och `DELETE` används inte.
- Det fungerar från Classic-sidor också. En användare som saknar Go-roller (skickas till `/go/non-compliant-account`)
  kunde ändå läsa API:t från en Classic-flik. Verifierat i NES 26.20.0 för alla anrop som API-läget i
  `las-orderforslag.js` gör: artikeln (`items/entries/<id>`), `timeline`, `demand/history`, `stock-prediction-and-future-orders`, `open-placed-orders` och `adjustments/replenishment`. Andra anrop, t.ex. listorna i
  `api-artiklar.js`, är inte provade med ett sådant konto.
- **Claude in Chrome väntar inte in ett promise.** Ett `fetch`-skript skrivet som `(async () => {...})()` gav `{}`.
  Starta arbetet, lägg resultatet i `window` och läs av det i ett nytt synkront anrop, t.ex.
  `JSON.stringify(window.__esArtiklar)`, tills `klar` är `true`. Mönstret står i SKILL.md, *Starta och läs av*. Den
  inbyggda webbläsaren är inte testad.
- Är sessionen utgången svarar API:t med HTTP 401 eller en inloggningssida. Be användaren logga in igen.
- **Returnera inga URL:er** i resultatet av `javascript_tool`. Text med URL:er och frågesträngar kan blockeras av
  verktyget ("Cookie/query string data"). Ta bort dem ur felmeddelanden innan de returneras.
- **Variabler i `window` försvinner** när fliken navigerar. Spara det som ska överleva en navigering (t.ex. värden
  före en omräkning) i `localStorage` och städa efteråt.
- Kör högst 6–8 anrop parallellt. 20 000 artiklar läses på några minuter. Det belastar kundens miljö, så begränsa
  urvalet med en fråga när det går.

Färdiga skript: [api-artiklar.js](../scripts/api-artiklar.js) (urval + fält för många artiklar) och
[api-tidslinje.js](../scripts/api-tidslinje.js) (efterfrågan och prognos per månad för några artiklar). Båda
returnerar `startat` och läggs i `window.__esArtiklar` respektive `window.__esTidslinje`. Läs av med
`JSON.stringify(...)` tills `klar` är `true`. Raderna från `api-artiklar.js` finns i `window.__esArtiklarRader`.

## Hitta artiklar: `GET /api/es/items/entries/ids?query=<json>`

Returnerar en lista med artikel-id (en per artikel och lager). `query` är ett URL-kodat JSON-objekt. Nycklarna är
fältsökvägar i artikelposten nedan. Flera nycklar kombineras med OCH, en lista betyder ELLER.

| Fråga | Ger |
| --- | --- |
| `{}` | alla artiklar |
| `{"itemCode":"ABC123"}` eller `{"itemCode":["A","B"]}` | en eller flera artiklar |
| `{"itemCode":"ABC*"}`, `{"description":"*SL*"}` | jokertecken `*` |
| `{"forecast.demandType":["FAST","ERRATIC"]}` | efterfrågetyper |
| `{"replenishment.stocked":true}` | lagerförda |
| `{"riskOfRunOut.atRisk":true}` | risk för brist |
| `{"details.validForCalculation":true}` | giltiga för beräkning |
| `{"warehouseName":["<lager>"]}` | ett lager |

Fungerar inte (HTTP 400 "Invalid query"): `supplier.code`, `seasonality.status`, `alerts`, `alerts.type`, korta namn
som `demandType` eller `stocked`. Filtrera på de fälten i efterhand.

Efterfrågetyperna i `forecast.demandType`: `FAST`, `ERRATIC`, `SLOW`, `LUMPY`, `NON_MOVING`, `OBSOLETE`, `NEW`,
`ALL_VALID_DEMANDS_ZERO`.

## En artikel: `GET /api/es/items/entries/<id>`

Ungefär 100 fält. De viktigaste:

| Fält | Innehåll |
| --- | --- |
| `id`, `itemCode`, `description`, `warehouseName`, `warehouseGroupName` | identitet |
| `customFields.groupOne`, `groupTwo`, `freeTextOne` … `freeTextEight` | artikelgrupper och fritextfält |
| `details.trend` | trend per månad i styck. Finns bara för Fast och Erratic. **Finns inte som kolumn i Items** |
| `details.validForCalculation`, `details.buyerCode`, `details.unitCost`, `details.activationDate`, `details.weight` | artikeldata |
| `forecast.demandType`, `forecast.stdDev`, `forecast.stockCoverage`, `forecast.totalForecast` | prognos |
| `forecastForNextYear` | prognos de kommande 12 månaderna |
| `forecastDemandCalendar` | efterfrågekalender |
| `policy.name`, `policy.vau`, `policy.picksClass`, `policy.annualUsageValueClass`, `policy.picks`, `policy.demandDistribution` | lagerpolicy och klassning |
| `replenishment.bufferStock`, `orderLevel`, `optimumOrderQty`, `constrainedOptimumOrderQty`, `ordersPerYear`, `orderCycle`, `stocked`, `targetItemFillRate`, `stockMultiple`, `forecastOverLeadTime` | påfyllnad |
| `seasonality.status`, `statusReason`, `appliedProfileName`, `autocorrelationLevel`, `automatedIndividualProfileApplication` | säsong |
| `stock.balance`, `current`, `reserved`, `backOrders`, `effective`, `target`, `excessQuantity`, `excessDays`, `forecastedExcess`, `openKnownDemand`, `totalStockDueCalc` (+ `…WithReplaced`) | lager |
| `supplier.name`, `code`, `leadTime`, `minimumOrderQty`, `maximumOrderQty`, `orderQtyGranularity` | huvudleverantör |
| `riskOfRunOut.atRisk`, `maxQuantity`, `maxRunOutDays`, `totalRunOutDays`, `daysToNextOrder`, `totalKnownDemand` | risk för brist |
| `alerts` | lista med aktuella larm |
| `excessThreshold`, `bomStatus`, `isReplaced`, `isReplacing`, `overrideSummary`, `eventSummary` | övrigt |

Belopp (`unitCost`, `stock.currentValue`, `policy.vau` m.fl.) kommer som text med valuta.

## Efterfrågan och prognos per månad: `GET /api/es/items/entries/<id>/timeline?pastPeriods=24&futurePeriods=13`

`{ currentPeriod, timeline: [{ period: 'ÅÅÅÅ-MM', demand: { value, flag }, picks, forecast: { system, effective },
outliers, forecastUncertainty }] }`. `forecast.system` är systemets prognos, `effective` efter justeringar. Perioder
före prognosens start saknar `forecast`. Summera `forecast.system` för de 12 månaderna från innevarande månad för att
jämföra med `forecastForNextYear`.

Fler endpoints (lagerprognos per dag, öppna order, systemvärde mot gällande värde, säsongsprofil) står i
eazystock-orderforslag, `references/datakallor.md`.

## Mått som inte finns i gränssnittet

- **Trend i procent av nivån:** `details.trend / (forecastForNextYear / 12) × 100`. Så mäter vi hur nära en artikel
  ligger *Trend alert limit*. Antagande: ES jämför trenden med månadsnivån; användarguiden definierar inte måttet.
- **Efterfrågan senaste 12 mot föregående 12 månader:** summera `demand.value` i tidslinjen.
- **Före och efter en parameterändring:** läs tidslinjen och spara den i `localStorage` innan *Single item
  processing*, kör omräkningen och läs igen. Se eazystock-prognos.
