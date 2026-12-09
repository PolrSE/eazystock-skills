# Menykarta för ES

Kartan gäller Classic (`/views/…`). Det nya gränssnittet Go (`/go/…`) beskrivs i [go.md](go.md).

Verifierad mot NES 26.20.0 med [scripts/lista-menylankar.js](../scripts/lista-menylankar.js). Alla URL:er är relativa
till `https://<miljö>.eazystock.cloud` och går att öppna direkt. Menyerna visar bara de vyer användaren har behörighet
till, så en annan användare kan se fler eller färre punkter. Kör skriptet om något saknas eller ser annorlunda ut.

Kolumnen *Guide* är sökvägen till vyns sida i användarguiden, för [scripts/las-guide.js](../scripts/las-guide.js).
Där den saknas har vi inte slagit upp sidan. Sök fram den med `SOK`.

## Orders

| Vy | Menyväg | URL | Guide |
| --- | --- | --- | --- |
| Recommended orders | Orders | `/views/orderlinerecommendations/orderlinerecommendations.xhtml` | |
| Placed orders | Orders | `/views/purchaseorder/purchaseorder.xhtml` | |
| Order schedule | Orders | `/views/orderschedule/orderschedule.xhtml` | Framtida förslag per orderdatum för artiklar med orderkalender. Inte samma sak som Order Schedule Export, som beställs av ES support (eazystock-integration) |
| Order refill history | Orders → Order history reports | `/views/orderrefillhistory/orderrefillhistory.xhtml` | |
| Item refill history | Orders → Order history reports | `/views/itemrefillhistory/itemrefillhistory.xhtml` | |
| Order acceptance history | Orders → Order history reports, även Reports → Orders | `/views/orderacceptancehistory/orderacceptancehistory.xhtml` | |
| Order blocking configuration | Orders → Configuration, även Configuration → Orders | `/views/blockingparameters/blockingparameters.xhtml` | |

## Items

| Vy | Menyväg | URL | Guide |
| --- | --- | --- | --- |
| Worksheet | Items | `/views/worksheet/worksheet.xhtml`, en artikel: `?itemId=<id>` | |
| Items | Items | `/views/items/items.xhtml` | |
| Item alerts | Items | `/views/systemalerts/systemalerts.xhtml` | `screens/item_alerts` |
| Item overrides | Items | `/views/itemoverrides/itemoverrides.xhtml` | `screens/item_overrides` |
| Bill of materials | Items | `/views/billofmaterial/billofmaterial.xhtml` | |

## Demand & forecast

| Vy | Menyväg | URL | Guide |
| --- | --- | --- | --- |
| Demand transactions | Demand & forecast | `/views/demandtransactionreport/demandtransactionreport.xhtml` | |
| Forecast adjustments | Demand & forecast | `/views/forecastadjustments/forecastadjustments.xhtml` | `screens/forecast_adjustments` |
| Forecast report | Demand & forecast | `/views/forecastreport/forecastreport.xhtml` | `screens/forecast_report` |
| Forecast accuracy | Demand & forecast | `/views/forecastaccuracy/forecastaccuracy.xhtml` | `screens/forecast_accuracy` |
| Seasonal profiles | Demand & forecast | `/views/seasonalprofiles/seasonalprofiles.xhtml` | `screens/seasonal_profiles` |
| Forecasting configuration | Demand & forecast → Configuration, även Configuration → Demand & forecast | `/views/forecastingparameters/forecastingparameters.xhtml` | `screens/forecasting_configuration` |

## Inventory policy

| Vy | Menyväg | URL | Guide |
| --- | --- | --- | --- |
| Replenishment policy archive | Inventory policy | `/views/replenishmentpolicyarchive/replenishmentpolicyarchive.xhtml` | `screens/replenishment_policy_archive` |
| Critical stock lists | Inventory policy → Critical stock | `/views/criticalstocklists/criticalstocklists.xhtml` | |
| Critical stock list details | Inventory policy → Critical stock | `/views/criticalstocklistdetails/criticalstocklistdetails.xhtml` | |
| Item critical stock | Inventory policy → Critical stock | `/views/itemcriticalstock/itemcriticalstock.xhtml` | |
| Missing critical stock items | Inventory policy → Critical stock | `/views/missingitemcriticalstock/missingitemcriticalstock.xhtml` | |
| Inventory policy simulation | Inventory policy | `/views/inventorypolicy/inventorypolicy.xhtml` | |
| Target service level simulation | Inventory policy | `/views/targetservicelevel/targetservicelevel.xhtml` | `screens/target_service_level_simulation` |
| Inventory policy configuration | Inventory policy → Configuration, även Configuration → Inventory policy | `/views/inventorypolicyadministration/inventorypolicyadministration.xhtml` | |
| Replenishment configuration | Inventory policy → Configuration, även Configuration → Inventory policy | `/views/replenishmentparameters/replenishmentparameters.xhtml` | `screens/replenishment_configuration` |

## Reports

| Vy | Menyväg | URL |
| --- | --- | --- |
| Summary | Reports | `/views/summary/summary.xhtml` |
| Stock health | Reports → Stock analysis | `/views/stockhealth/stockhealth.xhtml` |
| Risk of run-out | Reports → Stock analysis | `/views/riskofrunout/riskofrunout.xhtml` |
| Excess stock | Reports → Stock analysis | `/views/excessstock/excessstock.xhtml` |
| Stock age report | Reports → Stock analysis | `/views/kpistockage/kpistockage.xhtml` |
| Sales value | Reports → KPIs | `/views/kpisalesvalue/kpisalesvalue.xhtml` |
| Service level | Reports → KPIs | `/views/kpiservicelevel/kpiservicelevel.xhtml` |
| Service index | Reports → KPIs | `/views/kpiserviceindex/kpiserviceindex.xhtml` |
| Advanced service index | Reports → KPIs | `/views/kpiadvancedserviceindex/kpiadvancedserviceindex.xhtml` |
| Stock turn | Reports → KPIs | `/views/kpistockturn/kpistockturn.xhtml` |
| Stock value | Reports → KPIs | `/views/kpistockvalue/kpistockvalue.xhtml` |
| Compliance | Reports → KPIs | `/views/compliancekpi/compliancekpi.xhtml` |
| Sales order fulfillment | Reports → KPIs | `/views/kpisalesorderfulfillment/kpisalesorderfulfillment.xhtml` |
| Fill rate | Reports → KPIs | `/views/kpidailystocktorealdemand/kpidailystocktorealdemand.xhtml` |
| Advanced compliance | Reports → KPIs | `/views/kpiadvancedcompliance/kpiadvancedcompliance.xhtml` |
| Sales value (dynamic) | Reports → Dynamic KPIs | `/views/kpiitemsalesvalue/kpiitemsalesvalue.xhtml` |
| Service level (dynamic) | Reports → Dynamic KPIs | `/views/kpiitemservicelevel/kpiitemservicelevel.xhtml` |
| Service index (dynamic) | Reports → Dynamic KPIs | `/views/kpiitemserviceindex/kpiitemserviceindex.xhtml` |
| Stock turn (dynamic) | Reports → Dynamic KPIs | `/views/kpiitemstockturn/kpiitemstockturn.xhtml` |
| Stock value (dynamic) | Reports → Dynamic KPIs | `/views/kpiitemstockvalue/kpiitemstockvalue.xhtml` |
| Fill rate (dynamic) | Reports → Dynamic KPIs | `/views/kpiitemdailystocktorealdemand/kpiitemdailystocktorealdemand.xhtml` |

## Resources, Administration och Configuration

| Vy | Menyväg | URL | Guide |
| --- | --- | --- | --- |
| Schedules | Resources | `/views/businesscalendar/schedules.xhtml` | |
| Scheduler status | Administration → Monitor | `/views/scheduler/scheduler.xhtml?tab=monitorScheduler` | |
| Received messages | Administration → Monitor | `/views/mim/receivedmessages/receivedmessages.xhtml` | |
| Execution history | Administration → Logs | `/views/scheduler/scheduler.xhtml?tab=executionHistory` | |
| Interface validation summary | Administration → Interface data | `/views/validationreport/validationreport.xhtml` | `screens/interface_validation_summary` |
| Item validation errors | Administration → Interface data | `/views/validationreport/itemvalidationerrors.xhtml` | `screens/item_validation_errors` |
| File upload | Administration | `/views/fileupload/fileupload.xhtml` | `screens/file_upload` |
| Scheduler | Configuration | `/views/scheduler/scheduler.xhtml` | |
| Suppliers | Configuration | `/views/suppliers/suppliers.xhtml` | |
| Currencies | Configuration | `/views/currencies/currencies.xhtml` | |
| Warehouse configuration | Configuration | `/views/warehousesettings/warehousesettings.xhtml` | `screens/warehouse_configuration` |
| Customers | Configuration | `/views/customer/customers.xhtml` | |

## Sidhuvudet

| Vad | URL |
| --- | --- |
| Användarguide (`?`) | `/docs/userguide/`. Från en vy går `?` direkt till vyns guidesida. |
| Notifieringar | `/views/notification/notificationboard.xhtml` |
| Profil | `/views/securitymanagement/profile/profile.xhtml` |
| Logga ut | `/logout`. Klicka inte, då måste användaren logga in igen. |
| Inloggning | `/views/security/login/login.xhtml` |
