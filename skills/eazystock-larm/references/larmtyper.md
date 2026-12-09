# Larmtyper i ES

Listan kommer från filtret *Alert type* i Item alerts, NES 26.20.0: 51 typer i fyra grupper. Gruppen är den som
filtret *Alert type group* ger. Förklaringarna bygger på guidesidan *Alerts* (`concepts/alerts`, läs den med
`las-guide.js` i eazystock-webb), återgivna med egna ord. Där guiden saknar typen står "inte i guiden". Då är
förklaringen vår tolkning av namnet.

Id är värdet i filtrets dolda fält. Det behövs bara om du läser filtret med skript.

Nya larmtyper kan komma med nya versioner. Läs listan med `lista-val.js` om du misstänker att den har ändrats.

## Forecast (21)

| Larmtyp | Id | Betyder |
| --- | --- | --- |
| Demand to date exceeds the forecast | `DEMAND_TO_DATE_ALERT` | Efterfrågan hittills i perioden ligger mer än tröskeln över prognosens andel hittills. Tröskel: *Demand to date alert threshold*. Se SKILL.md |
| Large positive trend | `LARGE_POSITIVE_TREND` | Trenden är positiv och över gränsen *Large positive trend alert limit factor* |
| Large negative trend | `LARGE_NEGATIVE_TREND` | Trenden är negativ och över gränsen *Large negative trend alert limit factor* |
| Demand type change – intermittent to normal | `DEMAND_TYPE_CHANGE_ALL_INTERMITTENT_TO_NORMAL` | Inte i guiden. Artikeln har gått från Slow/Lumpy till Fast/Erratic |
| Demand type change – normal to intermittent | `DEMAND_TYPE_CHANGE_ALL_NORMAL_TO_INTERMITTENT` | Inte i guiden. Artikeln har gått från Fast/Erratic till Slow/Lumpy |
| Demand type change to obsolete/non-moving | `DEMAND_TYPE_CHANGE_TO_OBSOLETE_NON_MOVING` | Inte i guiden. Artikeln har blivit Obsolete eller Non-moving |
| Demand type change from obsolete/non-moving | `DEMAND_TYPE_CHANGE_FROM_OBSOLETE_NON_MOVING` | Inte i guiden. Artikeln har lämnat Obsolete eller Non-moving |
| Applied individual seasonal profile not compliant | `APPLIED_INDIVIDUAL_SEASONAL_PROFILE_NOT_COMPLIANT` | Artikeln använder en individuell säsongsprofil som inte klarar gränserna för automatisk tillämpning (autokorrelation, amplitud, brus eller fitness) |
| Future forecast adjustment | `FUTURE_FORECAST_ADJUSTMENT` | Det finns forecast adjustments för kommande perioder |
| Insufficient history to process | `INSUFFICIENT_HISTORY_TO_PROCESS` | ES försökte initiera prognosen men har för få giltiga perioder. Artikeln klassas som *Insufficient history* |
| New product initialization | `NEW_PRODUCT_INITIALISATION` | En ny artikel har nu tillräckligt med historik, och prognosen har initierats |
| Uninitialized product initialization | `UNINITIALISED_PRODUCT_INITIALIZATION` | Inte i guiden. Troligen samma sak för en artikel som inte var initierad men inte heller klassad som ny |
| Latest demand period is an outlier | `LAST_DEMAND_OUTLIER` | Senaste perioden klassades som outlier |
| Latest demand period is manually flagged as an outlier | `LAST_DEMAND_MANUALLY_FLAGGED` | En användare har markerat senaste perioden så att den inte används i prognosen |
| Latest demand period has a zero value | `LAST_DEMAND_ZERO` | Senaste perioden hade noll i efterfrågan. Gäller inte Slow, Lumpy, Obsolete och Non-moving |
| Latest demand period has a negative value | `LAST_DEMAND_NEGATIVE` | Senaste perioden var negativ, alltså fler returer än försäljning |
| Latest demand period has a flagged forecast adjustment | `LAST_FORECAST_ADJUSTED` | Senaste perioden hade en forecast adjustment, så efterfrågan var väntat ojämn |
| Demand outlier flagged | `DEMAND_OUTLIER_FLAGGED` | ES flaggade en period som outlier |
| Demand outlier unflagged | `DEMAND_OUTLIER_UNFLAGGED` | ES tog bort outlierflaggan från en period |
| Maximum constrained standard deviation | `MAXIMUM_CONSTRAINED_STANDARD_DEVIATION` | Den beräknade standardavvikelsen var större än taket och begränsades. Gäller alltid Erratic. Taket sätts i tabellen *Standard deviation limit factors* på fliken *Parameters and limits* |
| Minimum constrained standard deviation | `MINIMUM_CONSTRAINED_STANDARD_DEVIATION` | Den beräknade standardavvikelsen var mindre än golvet och höjdes. Samma tabell |

Guiden placerar de två standardavvikelselarmen under Replenishment, men ES filter lägger dem under Forecast.

## Replenishment (16)

| Larmtyp | Id | Betyder |
| --- | --- | --- |
| Service level alert | `SERVICE_LEVEL_ALERT` | Inte i guiden. Läs systemkommentaren på raden |
| Dynamic lead time | `DYNAMIC_LEAD_TIME` | Den uppmätta medelledtiden skiljer sig mycket från systemets ledtid. Tröskeln sätts av administratören |
| Invalid bulk order quantities | `INVALID_BULK_ORDER_QUANTITY` | Bulkkvantiteten krockar med andra regler. Under multipeln blir varje order bulk. Över maxkvantiteten blir ingen order bulk |
| Maximum stock constraint … decrease the target service level … | `MAX_STOCK_DECREASED_TSL` | Max stock är så snävt att artikeln beställs oftare och servicegradsmålet inte nås |
| Maximum stock constraint … negative buffer stock … | `MAX_STOCK_NEGATIVE_BUFFER_STOCK` | Som ovan, men så snävt att buffer stock kan bli negativ |
| Stock for non-moving products | `STOCK_FOR_NON_MOVING_PRODUCTS` | Det finns saldo på en artikel som är Obsolete eller Non-moving |
| Orders for non-moving products | `ORDERS_FOR_NON_MOVING_PRODUCTS` | Det finns en order på en artikel som är Obsolete eller Non-moving |
| Override ignored | `OVERRIDE_IGNORED` | En överstyrning av påfyllnadsparametrar på en artikel som står på en critical stock list. Den har ingen effekt |
| Item is on last time buy, and has no LTB orders | `MISSING_LAST_TIME_BUY_ORDER` | Inte i guiden. Artikeln är markerad för last time buy men saknar en sådan order |
| Item has no supplier data | `PLANNED_EVENT_ITEM_HAS_NO_SUPPLIER_DATA` | Inte i guiden. Enligt id:t gäller det planned events: artikeln saknar leverantörsdata |
| Planned event is close to preferred delivery | `PLANNED_EVENT_IS_CLOSE_TO_PREFERRED_DELIVERY` | Inte i guiden. Ett planerat event ligger nära önskat leveransdatum |
| Supply chain has a cycle | `SUPPLYING_CYCLE` | Försörjningskedjan mellan lager går i cirkel och måste rättas |
| BOM structure has a cycle | `BOM_CYCLE` | Strukturen i Bill of materials går i cirkel och måste rättas |
| There is no master supplier for the virtual main warehouse item | `MASTER_SUPPLIER_MUST_EXIST_FOR_MAIN_ITEM` | Virtual planning: huvudartikelns leverantör saknar master supplier |
| Item has an invalid supplier override | `ITEM_HAS_INVALID_SUPPLIER_OVERRIDE` | En leverantör har överstyrts av en verkstad. En leverantör får bara ersättas av en annan leverantör |
| Item has an invalid workshop override | `ITEM_HAS_INVALID_WORKSHOP_OVERRIDE` | En verkstad har överstyrts av en leverantör. En verkstad får bara ersättas av en annan verkstad |

## Configuration (6)

| Larmtyp | Id | Betyder |
| --- | --- | --- |
| There is no master supplier for the warehouse | `MASTER_SUPPLIER_MUST_BE_DEFINED_FOR_WAREHOUSE` | Ett lager som används för redistribution eller virtual planning saknar master supplier. Kontrollera filerna |
| Invalid replacements | `INVALID_REPLACEMENTS` | Inte i guiden. Guiden har en liknande typ: artikeln som ersätts är markerad som ogiltig. Kontrollera ersättningsrelationerna i Item-filen |
| Replacement chain has a cycle | `REPLACEMENT_CYCLE` | Ersättningskedjan går i cirkel och måste rättas |
| Target item is out of scope | `TARGET_ITEM_IS_OUT_OF_SCOPE` | Problem med data owner scope. Kontakta Syncron |
| Disallowed a used supplier order reason mapping | `DISALLOWED_USED_SUPPLIER_ORDER_REASON_MAPPING` | Kopplingen mellan order reasons och leverantörer har ändrats så att ett val som används inte längre är tillåtet. Kontakta Syncron |
| Extension prohibits creation of a required item supplier data | `EXTENSION_PROHIBITED_USED_ITEM_SUPPLIER_DATA` | En kundanpassning ger fel. Kontakta Syncron |

## Rotables (8)

Rotables är reparerbara artiklar som finns i två versioner, hel (serviceable) och trasig (unserviceable). Funktionen
är ovanlig hos EazyStock-kunder. Larmen pekar oftast på fel i filerna eller i uppsättningen. Kontrollera filerna eller
kontakta Syncron.

| Larmtyp | Id |
| --- | --- |
| Inventory control type for rotable items is automatically reset to FOQ | `FOC_ROTABLE` |
| Non-rotable item is part of a rotable relation | `NON_ROTABLE_IS_PART_OF_ROTABLE_RELATION` |
| Non-rotable item has a workshop supplier | `NON_UNSERVICEABLE_ITEM_HAS_WORKSHOP_SUPPLIER` |
| Unserviceable item has no workshop supplier | `UNSERVICEABLE_ITEM_HAS_NON_WORKSHOP_SUPPLIER` |
| Stock multiple for unserviceable item | `STOCK_MULTIPLE_FOR_UNSERVICEABLE_ITEM` |
| Unused unserviceable stock | `UNUSED_UNSERVICEABLE_STOCK` |
| Master supplier must be defined for a warehouse creating reverse orders | `MASTER_SUPPLIER_MUST_BE_DEFINED_FOR_WAREHOUSE_CREATING_REVERSE_ORDERS` |
| Rotable has invalid item | `INVALID_ROTABLE_ITEM` |

## Bara i guiden

De här typerna beskrivs i guiden men finns inte i filtret i NES 26.20.0: *Indirect demand detected for supply chain
end-point item*, *Indirect picks detected for supply chain end-point item*, *Insufficient history to process—new
product*, *New product under manual control*, *Order for an inactive or replaced item* och *Replacement for invalid
item*.
