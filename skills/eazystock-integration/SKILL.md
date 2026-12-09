---
name: eazystock-integration
description: Filintegrationen mellan affärssystemet (ERP) och EazyStock (ES, Syncron). Täcker filerna in till ES (Item, Transactional Demand, Purchase Order, Forecast Adjustment, Item Override, Bill of Material/Assembly Component, Replacement) och ut från ES (parameterexport, orderexport, och prognosexport och Order Schedule Export som beställs av ES support), filnamn, format (pipe, UTF-8, CR LF), Full och Partial, radtyp M/D och felsökning av synkfel som "missing file detected". Använd när en ES-fil ska byggas, granskas eller tolkas (t.ex. free text 1–10, saldofälten, MOQ/multipel), när data i ES inte stämmer med ERP:t, när en ändring i exporten ska bedömas, när ES larmar om en saknad fil, eller när kunden vill ha prognosen eller kommande inköpsförslag som fil. Gäller oavsett ERP. För kunder med Jeeves finns standardflödet och vanliga anpassningar (artikelurval, lagermappning, enhetsomräkning, prognos och parametrar tillbaka till Jeeves, RES-rader).
---

# EazyStock: filintegration

ES får allt via filer på en SFTP-yta. Affärssystemet exporterar artiklar, efterfrågehistorik och öppna inköpsorder,
oftast dagligen. ES laddar filerna, räknar om och lägger tillbaka parametrar och bekräftade order, som affärssystemet
sedan läser in. Fel i ES-data beror oftast på exporten. Jämför därför alltid med källan innan du ändrar något i ES.
Har kunden Jeeves som affärssystem, se också [references/jeeves.md](references/jeeves.md).

## Filerna

| Riktning | Fil | Filnamn |
| --- | --- | --- |
| In | Item | `Item_<Full\|Partial>_<WHG>_<CCYYMMDDTHHMI>.txt` |
| In | Transactional Demand | `Transactional_Demand_<Full\|Partial>_<WHG>_<ts>.txt` |
| In | Purchase Order | `Purchase_Order_<Full\|Partial>_<WHG>_<ts>.txt` |
| In | Forecast Adjustment | `Forecast_Adjustment_<Full\|Partial>_<WHG>_<ts>.txt` |
| In | Item Override | `Item_Override_<Full\|Partial>_<WHG>_<ts>.txt` |
| In | Bill of Material (Assembly component) | `Bill_of_Material_<Full\|Partial>_<WHG>_<ts>.txt` |
| In | Replacement | `Replacement_<Full\|Partial>_<WHG>_<ts>.txt` |
| Ut | Parameterexport | Kontrollera i SFTP |
| Ut | Orderexport | `Orders_<WHG>_<ts>.txt` |
| Ut | Prognosexport | Beställs av ES support. Namn som innehåller `Forecast`, i `/output` |
| Ut | Order Schedule Export | Beställs av ES support. Excel med e-post, eller `Order_Schedule_<WHG>_<ts>.txt` |

`<WHG>` är koden för lagergruppen. Fältlistorna (filspecarna) är ES dokumentation och delas inte här. Kunder och
partner får dem av ES support. Det vi har lärt oss om exportfilerna står i [exportfiler.md](references/exportfiler.md)
och om prognosjusteringar i [forecast-adjustment.md](references/forecast-adjustment.md).

Från EazyStocks release notes (RN):

- Förutom flata filer över SFTP finns färdiga connectors. Nya kunder på Business Central använder
  transformationsfilerna `BC_NO_PREFIX_*` (RN 25.10).
- För automatiska gränssnitt har filmasken 24-timmarsklocka med sekunder (RN 25.10). Kontrollera vad kundens
  överföring använder.
- Etiketterna för Item group 1–2 och Free text 1–10 ändras i Go under *Eazystock configuration*, av en användare med
  rollen *In-app Configuration*. Tidigare gjorde support det. Där kan Item group också mappas mot fält i
  affärssystemet, om kundens connector stöder det (RN 25.13, 25.14).
- Manuell filuppladdning i Go kräver rollen *EazyStock Evolution: Manual import access* (RN 25.9).

## Alla gränssnitt i ES

Guiden (sidan *Interfaces*, `concepts/interfaces`) listar fler gränssnitt än dem vi använder. De flesta är filer som
laddas på natten. Kort, med egna ord:

| Gränssnitt | Innehåll |
| --- | --- |
| Item | Vilka artiklar ES ska räkna på och var de hör hemma |
| Stock | Saldon per artikel. Hos oss ingår saldot i Item-filen |
| Transactional demand | Efterfrågehistorik som orderrader |
| Aggregated demand | Efterfrågehistorik summerad per artikel och period, i stället för Transactional demand |
| Purchase order | Öppna inköpsorderrader, alltså vad som väntas in och när |
| Forecast adjustment | Prognosjusteringar: override, addition eller reservation (se eazystock-prognos) |
| Item override | Överstyrningar per artikel. *Override* är en äldre variant av samma gränssnitt |
| Assembly component | Strukturer (bill of materials) |
| Replacement | Ersättningar. Den ersättande artikeln kan ärva historik och saldo |
| Supplier data | Leverantör per artikel och lager, eller per marknad |
| Free Text | Namn och innehåll för egna textfält |
| Warehouse | Överstyr valda lagerdata |
| Planned event line | Planerade händelser, som sedan syns i Recommended orders |
| Causal factor value, Item failure profile | Underlag för causal och installed base forecasting |
| Rotable | Reparerbara artiklar, hel och trasig version |

Inläsningsfel syns i ES under *Administration → Interface data*. *Interface validation summary* sammanfattar fel per
lagergrupp, datum och gränssnitt, och *Item validation errors* visar felen per artikel. Båda går att söka i utan att
ändra något. Att markera ett fel som löst kräver Update och därmed ok. *Administration → Monitor → Received messages*
och *Scheduler status* visar vad som tagits emot och vilka jobb som körts.

*Administration → File upload* läser in data från en Excel-mall direkt i ES. Det är en ändring i kundens data och
kräver uttryckligt ok. Med *Replace all data* tas allt bort som finns i ES men saknas i filen, på samma sätt som en
Full-fil.

## Regler för alla filer

- Pipe-separerat (`|`), UTF-8, radslut CR LF. En radbrytning i ett textfält bryter raden, så tvätta texten i exporten.
  Decimaltecken är punkt, utan tusentalsavgränsare.
- Radtyp `M` = lägg till eller uppdatera. Radtyp `D` = radera. I Item-filen sätter `D` bara en delete-flagga.
- Ett tomt valfritt fält betyder "ingen ändring". Vissa fält kan nollställas med ett mellanslag.
- Fält som hör ihop, t.ex. MOQ, max och multipel, ska skickas tillsammans.
- Lager, lagergrupper och valutor måste finnas i ES innan en fil refererar dem. Nya artiklar kan bara skapas via
  Item-filen.

## Full eller Partial

- **Partial** gör bara upsert.
- **Full** betyder att det som finns i ES men saknas i filen avslutas. Item-filen delete-flaggar de artiklarna.
  Transactional Demand och Purchase Order stänger öppna rader: om inget levererats eller mottagits raderas raden,
  annars sätts beställt = levererat.
- En Full-fil måste ha **minst en rad per lager**. Saknas lagret i filen hoppas det lagret över.

**Fallgrop:** en Full-fil med för få rader är farlig, t.ex. efter ett trasigt urval eller en query som avbröts halvvägs.
ES delete-flaggar då artiklar och stänger öppna order. Det märks först som konstiga orderförslag eller artiklar som
försvunnit. Kontrollera radantalet mot förra körningen när en export har ändrats.

## Filerna i korthet

**Item** beskriver artiklarna och var de hör hemma, och skickas dagligen. Unit cost (> 0) och valuta är
obligatoriska. Ledtid, MOQ, max och multipel, saldofälten, ersättningsrelationer, Free text 1–10, Stocked override,
Max stock och Quantity per pallet är valfria. Saldofälten räknas så här i ES:

```
  Current stock     37        In-transit stock   2        Stock balance     32
- Reserved stock     5      + Open PO            7      + Total stock due    9
- Back orders        0      = Total stock due    9      = Effective stock   41
= Stock balance     32
```

**Transactional Demand** är efterfrågehistoriken: kundorderrader och förlorad försäljning. ES förväntar sig att en
transaktion uppdateras över tid. Exempel: en rad på 3 st där 1 levereras i går och 2 i dag skickas med supplied 1 i
går och supplied 3 i dag. Flaggorna *Use for forecasting*, *Use for service level* och *Use for classification*
(`Y`/`N`) undantar rader från prognos, servicegradsmätning och klassning. Använd dem för engångsefterfrågan. Vid
första laddningen skickas upp till 3 års historik.

**Purchase Order** innehåller alla öppna inköpsorderrader, dvs. beställda men inte mottagna. ES använder dem för
stock due och kan mäta ledtid. Saknas *Requested date* sätts extraktionsdatumet, men bara första gången.

**Parameterexport** innehåller VAU-klass, plockklass, COOQ, buffer stock, order level och stocked per artikel och lager.
Affärssystemet läser in den som artikelparametrar.

**Orderexport** innehåller order som planeraren bekräftat i ES: leverantör, inköpare, kvantitet, förfallodatum och
kommentar. Affärssystemet gör inköpsorder av dem. När någon bekräftar eller skickar order i ES får det alltså verklig
effekt i kundens inköp.

## "Missing file detected"

ES väntar sig varje filtyp enligt schema och larmar när en fil inte har kommit. Larmet anger vilken fil, t.ex.
`EasyStockItemEnd`, `SyncTransactionalDemandEnd`, `SyncPurchaseOrderEnd`, `SyncForecastAdjustmentEnd` eller
`SyncOverrideEnd`. Felsök i den här ordningen:

1. **Körde exportjobbet?** Kontrollera schemaläggaren och jobbloggen. En omstart av servern eller ett missat schema
   är vanliga orsaker.
2. **Skapades filen, och blev den hel?** En SQL-fråga som felar eller tar för lång tid kan döda exporten tyst. Det
   gäller särskilt äldre skript som inte fångar fel från `bcp`.
3. **Laddades filen upp till SFTP med rätt namn och lagergrupp?**
4. **Plockade ES upp filen?** Kontrollera vad som ligger i SFTP och jämför med en dag då det fungerade. Hur ES hanterar
   inlästa filer kan skilja mellan miljöer.
5. **Kör om** exporten för den filtypen och följ upp att larmet inte kommer tillbaka nästa dag.

Orsaker vi har sett:

- `bcp`/`sqlcmd` som uppgraderats till ODBC Driver 18, som krypterar som standard. Med ett SQL-certifikat som inte är
  betrott dör exporten tyst, eftersom äldre exportskript inte fångar felet från `bcp`. Kör `bcp`-kommandot för hand
  för att se felet ("The certificate chain was issued by an authority that is not trusted"). Åtgärd: ett betrott
  certifikat, eller `-u` (bcp) / `-C` (sqlcmd).
- Exportens SELECT blir deadlock-offer mot kundens nattjobb som startar samtidigt. Det ger en enstaka saknad fil medan
  resten är ok. Åtgärd: flytta exporten till en lucka i jobbschemat, försök igen vid deadlock, eller läs med
  `READ UNCOMMITTED`. Sätt aldrig `DEADLOCK_PRIORITY HIGH`, för då blir kundens jobb offret.
  Så hittar du det: leta efter fel 1205 i exportloggen, läs `xml_deadlock_report` i sessionen `system_health` och
  jämför med SQL Agent-jobbens schema i `msdb` runt exporttiden. Lägg `SET TRANSACTION ISOLATION LEVEL READ
  UNCOMMITTED;` före frågan i `bcp`. `WITH (NOLOCK)` direkt på vyerna kan ge fel 4138 om vyerna själva har låstips
  (utrett fall, 2026-12-08).

Har kunden Jeeves, läs också [references/jeeves.md](references/jeeves.md). Där står hur integrationen brukar byggas och
vilka anpassningar som är vanliga.

## När data i ES inte stämmer med affärssystemet

1. Ta fram värdet i affärssystemet och i den senaste exportfilen.
2. Är värdet fel redan i filen, ligger felet i exporten: urval, mappning, enhet eller pack size.
3. Är det rätt i filen men fel i ES: kontrollera att filen laddades och om raden avvisades (*Item validation errors*),
   Full/Partial, och om en överstyrning i ES (t.ex. Stocked override eller en item override) vinner över filen.
4. Kom ihåg att ES visar värden från senaste beräkningen. En ändring i filen syns först efter nästa beräkning.
5. Är prognosen eller order level orimligt hög, kontrollera forecast adjustments med *Source* = *File interface*.
   Fel enhet i Forecast Adjustment-filen kan ge justeringar som är många gånger efterfrågan. Se
   [references/forecast-adjustment.md](references/forecast-adjustment.md).

## Rapportera brister

Saknar skillen något, har den fel, eller beter sig ES inte som skillen beskriver, skapa en issue i `PolrSE/eazystock-skills` med
`gh api repos/PolrSE/eazystock-skills/issues` (REST). Leta dubbletter bland öppna och stängda issues först. Skriv på
svenska vad som hände, ES-version, webbläsare, vad som fungerade i stället och ett förslag. Inga kunddata. Går det
inte att skapa issuen, ge användaren texten. Detaljerna står i eazystock-webb, *Rapportera brister*.
