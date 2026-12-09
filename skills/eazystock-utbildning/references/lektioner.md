# Lektioner

Färdiga lektioner för en guidad genomgång med [markera.js](../scripts/markera.js). Varje lektion har ett mål, steg med
vad som ska ramas in och vad du kan säga, och en kontrollfråga. Säg det med egna ord och anpassa till användaren.

Selektorerna i Go och filtren i Classic Item alerts är provade i NES 26.20.0. I Classic Items och Risk of run-out
antas Search ha samma id som i Item alerts. Provkör ändå målen med markera.js innan användaren är med, eftersom ES ändras
mellan versionerna. `<id>` och `<ÅÅÅÅ-MM>` byts mot artikelns id och en månad. Lästa värden och vad de betyder står i
eazystock-grunder, eazystock-prognos, eazystock-larm och eazystock-orderforslag.

Typ anges som *klicka* (orange), *titta* (blå) eller *varning* (röd, sparar något).

## Innehåll

1. [Hitta runt](#1-hitta-runt)
2. [Söka fram en artikel](#2-söka-fram-en-artikel)
3. [Läsa en artikel](#3-läsa-en-artikel)
4. [Gå igenom orderförslagen](#4-gå-igenom-orderförslagen)
5. [Larmrutinen](#5-larmrutinen)
6. [Månadsrutin: outliers](#6-månadsrutin-outliers)
7. [Risk för brist](#7-risk-för-brist)
8. [Vanliga mål](#vanliga-mål)

## 1. Hitta runt

**Mål:** användaren vet skillnaden mellan Go och Classic och hittar de vanligaste vyerna.

| Steg | Var | Rama in | Typ | Säg |
| --- | --- | --- | --- | --- |
| 1 | Go, `/go/home` | `[data-unique-id="navbar-link-home-screen"]` | titta | Home är startsidan med det viktigaste i dag: risk för brist, orderförslag och larm |
| 2 | Go | `[data-unique-id="navbar-link-order-lines"]` | klicka | Order lines är där orderförslagen granskas och bekräftas |
| 3 | Go | `[data-unique-id="navbar-link-items-screen"]` | klicka | Items är artikellistan. Härifrån öppnas varje artikel |
| 4 | Go | `[data-unique-id="navbar-link-suppliers-screen"]` | titta | Suppliers har leverantörerna, deras ledtider och händelser |
| 5 | Classic, valfri vy | `#menu-items-trigger`, `#menu-orders-trigger` och `#menu-reports-trigger`, en ram per meny | titta | Classic har konfigurationen, larmlistan och rapporterna. Menyerna öppnas när man pekar på dem |

**Kontrollfråga:** var bekräftar du ett orderförslag, och var hittar du larmlistan? (Order lines i Go och *Items →
Item alerts* i Classic.)

## 2. Söka fram en artikel

**Mål:** användaren hittar en artikel i Go och i Classic och vet hur sökningarna skiljer sig.

Töm först sökfältet i Go om det har en gammal sökning kvar. Regler för sökningen finns i eazystock-webb, *Söka
artiklar*.

| Steg | Var | Rama in | Typ | Säg |
| --- | --- | --- | --- | --- |
| 1 | Go, `/go/items` | `[data-unique-id="table-search-items-search-input"]` | klicka | Skriv en del av artikelkoden eller beskrivningen. Go hittar delar av koden och bryr sig inte om stora och små bokstäver |
| 2 | Go | `[data-unique-id^="items-item-code-cell-item-details-link-"]` | klicka | Klicka på artikelkoden för att öppna artikeln |
| 3 | Go | `[data-unique-id="main-filter-button"]` | titta | Filtren avgränsar listan, t.ex. på lager, leverantör eller larm |
| 4 | Classic, `/views/items/items.xhtml` | `[id="coreForm:filter:ITEM_CODE_FILTER"]` | klicka | I Classic måste koden vara exakt, eller ha `*` som jokertecken. Här kan man också klistra in en lista med koder |
| 5 | Classic | `[id="coreForm:filter:actions:search"]` | klicka | Klicka Search. Classic söker först när man klickar |

**Kontrollfråga:** hur söker du fram alla artiklar som börjar på samma tre tecken i Classic? (Skriv tecknen följda av
`*`.)

## 3. Läsa en artikel

**Mål:** användaren kan läsa efterfrågan, prognos, lagernivåer och orderförslag för en artikel.

Öppna `/go/item-details?id=<id>` för en vanlig artikel med jämn efterfrågan.

| Steg | Rama in | Typ | Säg |
| --- | --- | --- | --- |
| 1 | `[data-unique-id="tile-demandAndForecast"]` | titta | Efterfrågan bakåt och prognosen framåt per månad. Demand type styr vilken prognosmetod ES använder |
| 2 | `[data-unique-id="timeline-picks-button-<ÅÅÅÅ-MM>"]` | klicka | Klicka på Picks för en månad. *Picks details* visar transaktionerna bakom siffran |
| 3 | `[data-unique-id="tile-stockOverview"]` | titta | Order level är nivån där ES föreslår en ny order. Buffer stock är säkerhetslagret |
| 4 | `[data-unique-id="tile-orderConstraints"]` | titta | Hur mycket ES föreslår per order, och regler som multipel och minsta kvantitet |
| 5 | `[data-unique-id="tile-orders"]` | titta | Orderförslag, öppna inköpsorder och kommande förslag för artikeln |
| 6 | `[data-unique-id="item-recalculation-button"]` | varning | Räknar om artikeln i produktion. Används när en ändring ska synas direkt |

Klicka inte på en cell i raden Demand för att titta. Det öppnar *Create adjustment*.

I Classic heter motsvarande vy Worksheet (`/views/worksheet/worksheet.xhtml?itemId=<id>`). Efterfrågan per månad finns
under fliken `span.tab-item[data-content="demandForecastTab"]`, och omberäkningen heter
`[id="coreForm:customAction_Single_20_item_20_processing"]` (varning).

**Kontrollfråga:** varför föreslår ES en order på den här artikeln just nu? (Effektivt lager har gått under order
level.)

## 4. Gå igenom orderförslagen

**Mål:** användaren kan granska, filtrera och bekräfta orderförslag i Go.

Hur ES räknar fram förslagen står i eazystock-orderforslag.

| Steg | Var | Rama in | Typ | Säg |
| --- | --- | --- | --- | --- |
| 1 | `/go/order-lines` | `text*:Pending` | klicka | Pending är förslag som ingen har tagit ställning till än |
| 2 | | `[data-unique-id="main-filter-button"]` | klicka | Filtrera på en leverantör i taget. Det är så man brukar arbeta |
| 3 | | `[data-unique-id="table-search-order-search-input"]` | titta | Sökfältet söker på artikel och leverantör |
| 4 | | `[data-unique-id^="order-lines-item-code-cell-item-details-link-"]` | titta | Öppna artikeln om förslaget ser konstigt ut, och läs den som i lektion 3 |
| 5 | | `[data-unique-id^="confirm-order-button-"]` | varning | Confirm bekräftar raden. Den går ut i orderexporten och blir en inköpsorder i affärssystemet |
| 6 | | `[data-unique-id^="ignore-order-button-"]` | varning | Ignore lägger förslaget åt sidan |
| 7 | | `[data-unique-id="order-fill-up-button"]` | varning | Order fill-up fyller på ordern till ett minsta värde, en vikt eller en volym |
| 8 | | `text*:Open PO` | titta | Open PO visar lagda order som inte har kommit in. *Delayed* betyder att de är sena |

**Kontrollfråga:** vad händer med en rad när du klickar Confirm? (Den går ut i orderexporten och blir en inköpsorder.)

## 5. Larmrutinen

**Mål:** användaren vet vilka larm som ska läsas när, hittar dem och vet vad hen gör med dem.

Rytmen och åtgärden för varje larm står i eazystock-larm, *references/rutiner.md*.

| Steg | Var | Rama in | Typ | Säg |
| --- | --- | --- | --- | --- |
| 1 | Go, `/go/home` | `[data-unique-id="alerts-tile-demand-to-date-alert-button"]` | klicka | Rutan Alerts på Home visar de vanligaste larmen. Knappen öppnar listan med artiklarna |
| 2 | Go, Items | `[data-unique-id="main-filter-button"]` | titta | Filtret *Alerts* visar vilket larm listan gäller |
| 3 | Classic, `/views/systemalerts/systemalerts.xhtml` | `[id="coreForm:filter:CALC_DATE_INTERVAL_FILTER__subview:from-outer"]` | klicka | Hela larmlistan finns i Classic. Välj först beräkningsdatum, oftast den senaste beräkningen |
| 4 | Classic | `[id="coreForm:filter:ALERT_TYPE_FILTER-outer"]` | klicka | Välj en larmtyp i taget. *Alert type group* ger en hel grupp |
| 5 | Classic | `[id="coreForm:filter:DEMAND_TYPE_FILTER-outer"]` | titta | Börja gärna med Fast och Erratic, där larmen oftast leder till en åtgärd |
| 6 | Classic | `[id="coreForm:filter:actions:search"]` | klicka | Search. Fäll sedan ut en rad för att läsa systemkommentaren |

**Kontrollfråga:** vilka larm går du igenom i början av månaden? (Outlierlarmen, nolla eller negativ senaste period,
trendlarmen och byte av efterfrågetyp.)

## 6. Månadsrutin: outliers

**Mål:** användaren kan gå igenom förra månadens outliers och bestämma vad som ska gälla.

Rutinen och beslutstabellen står i eazystock-prognos, *Månadsrutin: gå igenom outliers*. Gör lektionen i början av
månaden, efter den första beräkningen.

| Steg | Var | Rama in | Typ | Säg |
| --- | --- | --- | --- | --- |
| 1 | Go, `/go/home` | `[data-unique-id="alerts-tile-last-demand-outlier-button"]` | klicka | Listan med artiklar där förra månaden klassades som outlier |
| 2 | Go, Items | `[data-unique-id^="items-item-code-cell-item-details-link-"]` | klicka | Börja med en artikel med högt värde |
| 3 | Item details | `[data-unique-id="tile-demandAndForecast"]` | titta | Outlierperioden har egen färg i grafen. Jämför den med månaderna före |
| 4 | Item details | `[data-unique-id="timeline-picks-button-<ÅÅÅÅ-MM>"]` | klicka | Picks details visar vilka order som gav toppen. Var det en engångsorder eller en ny kund? |
| 5 | Item details | `[data-unique-id="item-summary-alert-button-last-demand-outlier"]` | titta | Larmet syns också i sammanfattningen till höger |
| 6 | Picks details | kolumnen *Outlier* (rama in när dialogen är öppen) | varning | Här tar man med eller utesluter en transaktion. Det ändrar prognosen vid nästa beräkning |
| 7 | Item details | `[data-unique-id="item-recalculation-button"]` | varning | Räkna om artikeln för att se effekten direkt |

**Kontrollfråga:** ES har flaggat en stor engångsorder från ett projekt. Vad gör du? (Ingenting. ES räknar redan inte
med den.)

## 7. Risk för brist

**Mål:** användaren hittar artiklar som riskerar att ta slut innan nästa leverans och vet vad hen ska titta på.

Rapporten och filtren förklaras i eazystock-webb, *references/risk-of-run-out.md*.

| Steg | Var | Rama in | Typ | Säg |
| --- | --- | --- | --- | --- |
| 1 | Go, `/go/home` | `[data-unique-id="ror-tile-report-button"]` | klicka | Rutan visar hur många artiklar som riskerar brist och värdet. Knappen öppnar listan, sorterad på största brist |
| 2 | Classic, valfri vy | `#menu-reports-trigger` | klicka | I Classic finns rapporten under *Reports → Stock analysis → Risk of run-out*, med fler filter |
| 3 | Classic, `/views/riskofrunout/riskofrunout.xhtml` | `[id="coreForm:filter:actions:search"]` | klicka | Search. Börja med de största bristerna |
| 4 | Classic | `text:Add manual orders` | varning | Skapar orderförslag. Används bara när ni har bestämt att lägga en extra order |

**Kontrollfråga:** en artikel har brist men en order på väg in. Hur ser du om ordern hinner fram? (Jämför
leveransdatumet med när bristen börjar, se rapportens kolumner.)

## Vanliga mål

| Vad | Selektor |
| --- | --- |
| Go-menyn | `[data-unique-id="navbar-link-home-screen"]`, `-dashboard`, `-items-screen`, `-inventory-policy-screen`, `-order-lines`, `-suppliers-screen` |
| Go Home, rutorna | `ror-tile-report-button`, `order-lines-tile-button`, `delayed-orders-tile-button`, `alerts-tile-<larm>-button` (t.ex. `demand-to-date-alert`, `dynamic-lead-time`, `last-demand-outlier`, `large-positive-trend`, `large-negative-trend`, `new-item-without-forecast`), `excess-stock-tile-report-button` |
| Go Items | `table-search-items-search-input`, `main-filter-button`, `filtering-input-alerts`, `apply-filter-btn`, `reset-filter-btn`, `items-item-code-cell-item-details-link-<id>` |
| Go Order lines | `table-search-order-search-input`, `main-filter-button`, `order-lines-item-code-cell-item-details-link-<id>`, `confirm-order-button-<id>`, `ignore-order-button-<id>`, `order-fill-up-button`, `add-manual-order-line-button` |
| Go Item details | `tile-<ruta>` (se eazystock-webb, *references/go.md*), `timeline-picks-button-<ÅÅÅÅ-MM>`, `item-recalculation-button`, `item-details-adjust-forecast-button`, `item-summary-alert-button-<larm>`, `summary-button-forecast-adjustments` |
| Classic-menyn | `#menu-orders-trigger`, `#menu-items-trigger`, `#menu-demand-and-forecast-trigger`, `#menu-inventory-policy-trigger`, `#menu-reports-trigger`, `#menu-resources-trigger`, `#menu-administration-trigger`, `#menu-configuration-trigger` |
| Classic filter | `[id="coreForm:filter:<FILTER>-outer"]`, t.ex. `ITEM_CODE_FILTER`, `ALERT_TYPE_FILTER`, `DEMAND_TYPE_FILTER`. Search och Clear: `[id="coreForm:filter:actions:search"]` och `[id="coreForm:filter:actions:clear"]` |
| Classic Worksheet | `span.tab-item[data-content="<flik>"]`, `[id="coreForm:customAction_Single_20_item_20_processing"]` |

Selektorer i Go skrivs `[data-unique-id="<id>"]`, eller `[data-unique-id^="<början>"]` när id:t slutar med ett radid.
