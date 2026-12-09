# Go: ES nya gränssnitt (Evolution UI)

ES har två webbgränssnitt som visar samma data och samma beräkning:

- **Classic**, med sidor på `/views/<område>/<vy>.xhtml`. Det är JSF/RichFaces och beskrivs i
  [menykarta.md](menykarta.md) och i SKILL.md.
- **Evolution UI**, som kallas Go i vardagslag efter adressen `https://<miljö>.eazystock.cloud/go/`. Release notes
  säger "Evolution UI" eller "new UI" och kallar det gamla "Classic UI" eller "legacy pages".

Båda använder samma inloggning. Det mesta som är nytt sedan 2025 finns bara i Go, enligt release notes från 25.9 och
framåt. Kontrollera därför vilket gränssnitt kunden använder innan du anger en menyväg eller en knapp.

Den här sidan är verifierad mot Go i NES 26.20.0, december 2026. Där uppgiften i stället kommer från release notes
står versionen inom parentes, t.ex. (RN 26.9).

## Åtkomst

- Det krävs egna roller, som börjar med *EazyStock Evolution:*. Exempel är *Evolution UI access*, *Legacy pages
  access*, *In-app Configuration* och *Order export button*. Rollerna för Classic börjar med *EazyStock:*. EazyStock
  support tilldelar dem, och användaren kan behöva logga ut och in igen innan de gäller (RN 25.9).
- **Har användaren ingen åtkomst** skickas hen till `/go/non-compliant-account`. Sidan säger att det är ett problem
  med åtkomstkonfigurationen och hänvisar till EazyStock support. Det är alltså inget inloggningsfel.
- Vissa funktioner slås på per miljö. Det gäller t.ex. long-term stock prediction och fill-up baserad på pallar.
  Saknas en funktion som release notes beskriver kan den vara avstängd för kunden.

## När Go öppnas

- **"What's new in <version>"** är en ren informationsdialog. Next och stängning ändrar ingenting.
- **Notisen om underbiträden** (DPA) har en OK-knapp. Ett OK där är användarens godkännande, så klicka inte. Be
  användaren ta ställning, eller läs det som syns runt dialogen.

## Sidhuvudet

Huvudmenyn: **Home · Dashboard · Items · Inventory policy · Order lines · Suppliers**. Längst till höger finns
**Other Tools**, Eazy AI, Knowledge center, Help Center, språkval och användarmenyn.

| Vy | URL | Motsvarar i Classic |
| --- | --- | --- |
| Home | `/go/home` | Saknas |
| Dashboard | `/go/dashboard`, fliken Stock overview med `?dashboardView=stock-overview` | Saknas, närmast Reports |
| Items | `/go/items` | Items-listan |
| Item details | `/go/item-details?id=<id>&tableId=itemsTable` | Worksheet |
| Inventory policy | `/go/inventory-policy` | Inventory policy configuration |
| Order lines | `/go/order-lines` | Recommended orders och Placed orders |
| Suppliers | `/go/suppliers` | Configuration → Suppliers |
| Events | `/go/events` | Saknas |

- **Other Tools** har *Received messages* och *Interface validation summary*. Båda öppnar Classic-vyn i en ny flik.
- **Eazy AI** (BETA) är en chatt. Enligt panelen svarar den på frågor om EazyStocks dokumentation. Skriv inget där
  utan att användaren bett om det, och aldrig kunddata.
- **Knowledge center** (ikonen `info`) har guidade turer, release notes, länkar för förbättringsförslag och
  felrapporter samt webbinarier.
- **Help Center** är ikonen `?`.

Go har ingen meny för Forecasting configuration, Item alerts, Item overrides, Reports, Administration eller
Customers. De finns i Classic.

## Home

Rutorna och deras knappar (`data-unique-id`):

- **Summary**, med knapp till Dashboard (`summary-tile-dashboard-button`).
- **Risk of run-out**, med rapportknapp (`ror-tile-report-button`). Listan saknar Classics filter, se
  [risk-of-run-out.md](risk-of-run-out.md).
- **Order lines** (`order-lines-tile-button`) och **Delayed orders** (`delayed-orders-tile-button`).
- **Alerts**, med en knapp per larmtyp: Demand to date, Dynamic lead time, Last demand outlier, Large positive trend
  och Large negative trend (`alerts-tile-<typ>-button`).
- **New items to manage**, med *New items without forecast*.
- **Excess stock**, med rapportknapp (`excess-stock-tile-report-button`).

Knapparna öppnar filtrerade listor och ändrar ingenting. Rutan Alerts visar bara ett urval av larmtyperna. Räkna larm
i Classic enligt receptet i SKILL.md. *Delayed* och signalerna för excess och run-out på öppna order är inte Item
alerts (RN 25.13, 25.15, 26.4).

## Dashboard

- **Business performance** (förvald) visar Service level, Stock turn och Stock health i diagram per månad, med
  aktuell period, snitt och skillnad.
- **Stock overview** visar *Demand types* (All valid demands zero, Erratic, Fast, Lumpy, New, Non-moving, Obsolete,
  Slow), med val mellan värde och kvantitet. Den visar också *Stock distribution* med Current stock, Reserved stock,
  Stock balance, Back orders och Target stock.
- Filterknappen (`main-filter-button`) avgränsar urvalet.

## Items

- Tabellen är AG Grid med 25 rader per sida. Läs den med [las-go-tabell.js](../scripts/las-go-tabell.js). Pagern
  visar totalen, t.ex. "1 - 25 of N records".
- Kolumnernas `col-id` i standarduppsättningen: `itemCode`, `description`, `supplier.name`, `stock.current`,
  `details.unitCost`, `supplier.leadTime`, `replenishment.stocked`, `replenishment.orderLevel`,
  `replenishment.bufferStock`, `replenishment.constrainedOptimumOrderQty` och `forecastForNextYear`.
- **Column sets:** listan bredvid kugghjulet byter uppsättning. Kugghjulet (*Personalize table*) öppnar
  kolumnvalet, grupperat i Identifiers, Stock details, Seasonality, Replenishment details, Risk of run-out och
  Inventory policy. **Apply** och **Cancel** påverkar bara din vy. **Save as** skapar en sparad uppsättning och kräver
  ok. Uppsättningen följer med i URL:en (`itemsColumns=[...]`). Ta bort query-delen för att få standardvyn.
- **Sökfältet** söker i textfält. Tal och uppräkningsfält filtreras i filterpanelen (RN 26.15, 26.16). Sökningen
  skiljer inte på stora och små bokstäver och matchar alltid delar av koden. `*` är inget jokertecken, och en lista
  med flera koder ger noll träffar. Classic gör tvärtom på alla punkter, se *Söka artiklar* i SKILL.md.
- **Go kommer ihåg** sökning, filter och kolumner i Items under webbläsarfliken. En knapp på Home kan därför öppna
  listan med en gammal sökfras. Töm sökfältet om antalet rader inte stämmer.
- **Filterpanelen** (`main-filter-button`) har **Apply** och **Reset all**, som motsvarar Search och Clear i Classic.
  **Save as** sparar en filteruppsättning och kräver ok.
- **Change view** (`change-view-button`) byter vy:

  | Val (`data-unique-id`) | URL |
  | --- | --- |
  | `change-view-button-pivot--items-` | `/go/items/pivot` |
  | `change-view-button-group-item-details` | `/go/items/group-item-details` |
  | `change-view-button-demand---forecast-timeline` | `/go/items/demand-and-forecast` |
  | `change-view-button-stock-prediction` | `/go/items/stock-prediction` |
  | `change-view-button-order-lines` | `/go/order-lines` |
  | `change-view-button-pivot--order-lines-` | `/go/order-lines/pivot` |

  I vyn Demand and forecast kan man massjustera negativ prognos (RN 25.16). Det skriver och kräver ok.
- **Long-term stock prediction** (BETA, `long-term-stock-prediction-button`) visar lagervärdet ett år framåt i en
  dialog. Den läser bara. Stäng med Escape.
- **Download** laddar ner en fil och kräver ok. Filen följer sökning och filter.

## Item details

Ersätter Worksheet (RN 26.1, gamla vyn borttagen i 26.5). Öppnas från artikelkoden i Items eller Order lines. `id` är
ES interna id. `tableId` anger vilken lista pilarna längst ned ("Item N of M") bläddrar i.

**Sidhuvudet** (`es-title-bar`) visar artikelkod, beskrivning, lager och standardleverantör.

- **`item-recalculation-button`** (ikonen sync, tooltip *Recalculate this item*) räknar om artikeln, som *Single item
  processing* i Worksheet. Knappen finns bara om ES support har aktiverat funktionen för kunden. Kräver ok.
- **`item-details-cog-button`** anpassar layouten. Layouten sparas per användare (RN 26.7).

**Rutorna** har `data-unique-id="tile-<namn>"`. Läs fälten med [las-go-falt.js](../scripts/las-go-falt.js).
Diagrammen går inte att läsa på sidan. Skriptet `las-orderforslag.js` i eazystock-orderforslag hämtar månadshistorik,
prognos, simulering och överstyrningar med samma GET-anrop som sidan gör.

| Ruta | Innehåll |
| --- | --- |
| `generalInfo` | Stocked, enhetsdata, Buyer code, kundens egna fält, Activation date, Replaced/Replacing, BOM, Notes |
| `demandAndForecast` | Demand type, Trend och Demand deviation, plus diagram och en tabell per månad (Forecast, Demand, Picks) |
| `stockPrediction` | Simulerat lager framåt, med val av period. Bara diagram. |
| `orders` | Recommended orders, Open placed orders och Predicted future orders (AG Grid) |
| `stockOverview` | Effective stock, Order level, Buffer stock, Forecast over lead time, Target service level, Lead time, Dynamic lead time, Supplier events |
| `orderConstraints` | Constrained optimum order quantity, Optimum, Multiple, Minimum, Number of orders per year, Order cycle, Stock multiple |
| `supplierDetails` | Standardleverantörens namn och kod, Supplier events |
| `annualDemand` | Demand pattern, Applied profile, Autocorrelation, Calculation status |
| `inventoryPolicy` | Inventory policy, Target service level, Picks, Demand distribution group, VAU |
| `yearlyDetails` | Årsöversikt. Bara diagram. |

Fälten har `data-unique-id="item-details-field-<grupp>-<fält>"`, t.ex. `item-details-field-replenishment-order-level`.
Kundens egna fält heter `custom-fields-group-one`, `custom-fields-group-two` och `custom-fields-free-text-one` till
`-ten`, och etiketterna är kundens egna.

**Sammanfattningen** till höger listar artikelns larm (`item-summary-alert-button-<typ>`) och justeringarna:

- Forecast adjustments
- Replenishment adjustments
- Demand flag adjustments
- Copy forecast from item

Knapparna öppnar listor eller dialoger. Allt som sparas i dem kräver ok.

## Order lines

Ersätter Recommended orders och Placed orders.

- **Statusflikar** (`mat-button-toggle`) med antal: All, Pending, Confirmed, Ignored, Exported, Open PO och Closed
  PO. `las-go-tabell.js` läser dem som `flikar`. Open PO visar försening i dagar och har filtret Delayed. Closed PO
  visar ett år bakåt. Lagda order går inte att ändra (RN 25.13, 25.15).
- **Summeringen** ovanför tabellen: Total orders, Total order quantity, Total value, Total weight, Total volume, Total
  pallets och Order date.
- **Kolumner** (`col-id`): `item.itemCode`, `supplier`, `item.description`, `quantity`, `item.stock.current`,
  `item.stock.totalStockDueCalc`, `purchasePrice`, `orderCost` och `expectedDeliveryDate`.
- **Export** görs från fliken Confirmed. Alla rader är förvalda och knappen heter *Export (N)* (RN 26.9). Exporterade
  order blir inköpsorder i kundens affärssystem.

## Suppliers och Events

- **Suppliers:** kolumnerna `name`, `code`, `warehouseName`, `events`, `description` och `warehouseGroupName`.
  Pennan i Description sparar direkt (RN 25.19).
- **Events** (`/go/events`) är en kalender över leverantörshändelser med förklaringen Supplier closure, Lead time
  issue, Ordering days, Unable to receive och Non-trading days.

## Inventory policy

En lista (`inventory-policy-policy-selector-select`) väljer policy, och vyn visar policymatrisen. Den fungerar med
policyer som skapats i Classic (RN 26.4). I testet laddade vyn inte färdigt: spinnern stod kvar efter 15 sekunder,
trots att anropet till `/api/es/inventory-policies` lyckades. Läs policyn i Classic om det händer.

## Skrivande knappar i Go

Klicka bara efter uttryckligt ok, för just den åtgärden. Id:n som slutar på ett tal har artikelns eller radens
interna id sist.

| Var | Knapp (`data-unique-id` eller text) | Gör |
| --- | --- | --- |
| Item details | `item-recalculation-button` | Räknar om artikeln |
| Item details | `labeled-button-stocked`, `-notes`, `-order-level`, `-buffer-stock`, `-target-service-level`, `-number-of-orders-per-year` (pennor) | Överstyr värdet för artikeln |
| Item details | `item-details-adjust-forecast-button`, `timeline-forecast-button-<ÅÅÅÅ-MM>`, `timeline-demand-button-…`, `timeline-picks-button-…` | Justerar prognos, flaggar efterfrågan. I Picks details tar kolumnen *Outlier* med eller utesluter transaktioner (RN 25.14). |
| Item details | Säsongsreglagen, Copy forecast from item, layoutens Save | Sparar |
| Item details, Order lines | `add-manual-order-line-button` | Skapar en orderrad |
| Order lines | `confirm-order-button-<id>`, `ignore-order-button-<id>` | Bekräftar eller ignorerar raden |
| Order lines | `order-line-actions-magic-wand-dialog-button-<id>` | Öppnar åtgärder för raden |
| Order lines | Pennorna i Supplier name, Order quantity och Expected delivery date | Ändrar raden |
| Order lines | `order-fill-up-button`, Export (N) | Fyller upp order, exporterar |
| Suppliers | `create-non-trading-days-button`, `create-event-button`, kalenderikonen per rad, `table-editable-cell-edit-button-<id>-description` | Skapar händelser, ändrar beskrivningen |
| Items, Order lines | Save as (column set och filter), Download | Skapar sparad uppsättning, laddar ner fil |
| Överallt | OK i notisen om underbiträden | Användarens godkännande |

Fritt att använda: menyerna, Change view, statusflikarna, sökfältet, Apply och Reset all i filterpanelen, Apply och
Cancel i kolumnvalet, sortering, pagern, hjälpikonerna och dialogen Long-term stock prediction.

## Så är sidorna byggda

- **Angular Material.** Knappar och fält har stabila `data-unique-id`. Använd dem i stället för text eller position.
- **Tabellerna är AG Grid:**
  - Rubriker är `.ag-header-cell[col-id]`. Texten ligger inte i `.ag-header-cell-text`, så läs hela cellen.
  - Rader är `.ag-row[row-index]`. En rad är uppdelad på flera behållare (den fästa vänsterkolumnen och mitten), så
    slå ihop delarna på `row-index`.
  - AG Grid ritar bara det som syns. Vid många kolumner kan de längst till höger saknas.
- **Ikoner är Material-ligaturer** och syns som ord i `innerText`, t.ex. "closeIgnore" och "checkConfirm". Rensa bort
  `mat-icon` innan du läser texten. Skripten gör det.
- **Dialoger och listor** öppnas i `.cdk-overlay-container`. Stäng dem med Escape eller Cancel.
- **`get_page_text`** fungerar bättre än i Classic, eftersom värdena står som text. Tabellerna är ändå enklast att
  läsa med skript.
- Vyerna laddar data efter att sidan visats. Vänta några sekunder och läs igen om resultatet är tomt.
