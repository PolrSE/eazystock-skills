# Datakällor i Go

Item details i Go hämtar sina data från ett internt API under `/api/es/`. Det är inte dokumenterat och kan ändras
mellan versioner. Uppgifterna nedan är verifierade mot NES 26.20.0. `las-orderforslag.js` använder bara GET-anropen i
första tabellen. Sidan använder också POST för att hämta listor, men skriptet gör aldrig POST, så regeln om att bara
läsa blir enkel att hålla.

`<id>` är artikelns interna id, samma som i `/go/item-details?id=<id>`.

## Anropen skriptet använder

| Anrop | Svar | Används till |
| --- | --- | --- |
| `GET /api/es/items/entries/<id>/timeline?pastPeriods=24&futurePeriods=18` | `{ currentPeriod, timeline: [{ period, demand: { value, flag: { system, effective } }, picks, forecast: { system, effective }, outliers, forecastUncertainty }] }` | Efterfrågan, plock och prognos per månad. `forecast` saknas för perioder före prognosens start. |
| `GET /api/es/demand-and-forecast/demand/history/<id>` | `{ demands: { "<år>": [{ period, demand }] } }` | Efterfrågan per år så långt bakåt som ES har. Månader utan efterfrågan saknas. |
| `GET /api/es/stock-prediction-and-future-orders?numberOfMonths=6&itemId=<id>` | `{ itemId, futureOrders: [...], stockPrediction: { currentDate, timeline: [{ date, stockBalance, orderLevel, excessThreshold, bufferStock, effectiveStock, stockDue }] } }` | Simulerat lager per dag. `stockDue` är väntade inleveranser och räknar in orderförslaget. |
| `GET /api/es/items/<id>/open-placed-orders` | `[{ id, orderNumber, stockDue, supplier, expectedDeliveryDate, requestedDate, delayed }]` | Öppna inköpsorder. |
| `GET /api/es/items/entries/<id>/adjustments/replenishment` | `{ bufferStock, orderLevel, targetItemFillRate, numberOfOrdersPerYear, stocked }`, var och en `{ system, effective, adjustment?: { value, logic } }` | Systemvärde mot gällande värde. `targetItemFillRate` är en andel (0,99 = 99 %). |

I API-läget (inte på Item details, t.ex. från Classic när Go är spärrat) hämtar skriptet också
`GET /api/es/items/entries/<id>` och bygger `falt` ur den: sökvägen `replenishment.orderLevel` blir
`replenishment-order-level`, och så vidare. Värdena är API:ts råa värden, inte texten i Go. Slås artikeln upp på kod
används `GET /api/es/items/entries/ids?query=...` (se eazystock-webb, `references/api.md`). API-läget är provkört i
NES 26.20.0 från en Classic-flik med ett konto utan Go-roller: artikeln, `timeline`, `demand/history`,
`stock-prediction-and-future-orders`, `open-placed-orders` och `adjustments/replenishment` gav alla svar.

Några fält har andra id i Go än sökvägen i API:t. I API-läget är de null under Go-nyckeln. Läs dem under API-nyckeln:

| Värde | Go-nyckel (null i API-läget) | API-nyckel i `falt` | Sökväg i API:t |
| --- | --- | --- | --- |
| Ledtid | `replenishment-lead-time` | `supplier-lead-time` | `supplier.leadTime` |
| MOQ | `min-order-qty` | `supplier-minimum-order-qty` | `supplier.minimumOrderQty` |
| Multipel | `mult-order-qty` | `supplier-order-qty-granularity` | `supplier.orderQtyGranularity` |
| Servicegradsmål | `target-service-level` | `replenishment-target-item-fill-rate` | `replenishment.targetItemFillRate` (andel, 0,99 = 99 %) |
| NOOPY | `noopy` | `replenishment-orders-per-year` | `replenishment.ordersPerYear` |

Att Go-nycklarna är null i API-läget är provat. API-nycklarna är härledda från fälten i `GET /api/es/items/entries/<id>`
(eazystock-webb, `references/api.md`), utom `target-item-fill-rate` som sågs i testet. Kontrollera dem i `falt` vid
första körningen.

## Utan Go: Worksheet i Classic

Worksheet (`/views/worksheet/worksheet.xhtml?itemId=<id>`) läses med `get_page_text`. De flesta värden står som text.
Fliken *Annual* i efterfrågedelen ger efterfrågan och plock per år, *Demand for last 12 months*, *Demand 13–24 months
ago*, *Number of picks for last 12 months* och *Forecast for next 12 months*. Verifierat i NES 26.20.0 med Claude in
Chrome. Hela listan över fält står i SKILL.md, *När Go saknas*.

## Andra anrop som Item details gör

Skriptet använder inte de här anropen. De kan vara bra att känna till vid felsökning.

- `GET /api/es/seasonality/<id>` och `.../individual/effective-factors`, `.../group/effective-factors`: säsongsprofilen.
- `GET /api/es/items/entries/<id>/timeline/annual`: årsöversikten.
- `GET /api/es/item-details/in-transit-stock-with-replaced?id=<id>` och `binning-stock-with-replaced?id=<id>`: lager
  i transit och på lagerplats, inklusive ersatta artiklar.
- `GET /api/es/items/refill-orders-on-hold/<id>`: om artikeln har köpstopp (*Refill orders on hold*).
- `POST /api/es/items/entries` och `POST /api/es/orders/entries`: listor med filter. Används inte, eftersom de är POST.

## Items och Order lines

- **Sökning via URL:** `/go/items?itemsSearchPhrase=<text>`. Sökningen skiljer inte på stora och små bokstäver och
  matchar delar av artikelkoden. `*` är inget jokertecken, och flera koder i samma sökning ger noll träffar. Sökfältet
  säger att det även söker på leverantör, men det är inte testat. Parametern för Order lines är inte kontrollerad.
- **Kolumnen `forecastForNextYear`** i Items är ES egen F12.
- **Kolumnen `purchasePrice`** i Order lines är inköpspriset per enhet. Det finns inte i Item details.
