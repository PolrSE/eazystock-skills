---
name: eazystock-parameteranalys
description: Utvärdera parametrarna i EazyStock (ES, Syncron) utifrån utfallet och föreslå justeringar, med överlager som huvudfall. Claude läser rapporten Excess stock, delar in överlagret efter trolig orsak (inkurans, ej lagerförda artiklar, intermittent efterfrågan, lagerförda artiklar), läser de största artiklarna och deras inköp i orderhistoriken (vad ES föreslog, vad som bekräftades och vilka parametrar som gällde då), skiljer parameterfel från engångshändelser och föreslår ändringar i lagerpolicy, påfyllnad, inköpsregler eller prognos, med hur de testas och vad de kostar i servicegrad. Använd när någon vill analysera överlager, förstå varför lagret eller lagervärdet är för högt, sänka kapitalbindningen, se över NOOPY, servicegradsmål, buffer stock eller överlagergränser, utvärdera en kunds parameterinställningar, se om användarna följer ES förslag (compliance), göra en lagerhälsokontroll eller förbereda ett parametermöte med kunden, även om ordet parameter inte nämns.
---

# EazyStock: utvärdera parametrar

Den här skillen går från utfall till parameter: vilka artiklar har för mycket lager, varför, och vilken inställning
skulle ha gett ett bättre utfall. Huvudfallet är överlager. Hur ES räknar står i eazystock-grunder, prognosen i
eazystock-prognos, och hur ett enskilt orderförslag förklaras i eazystock-orderforslag.

Två saker att ha med sig från början:

- **Allt överlager är inte ett parameterfel.** Mycket kommer från manuella inköp, stora minsta orderkvantiteter, en
  efterfrågan som föll efter inköpet eller artiklar som slutat säljas. En parameterändring påverkar framtida inköp,
  inte lagret som redan finns. Befintligt överlager hanteras med åtgärder som omfördelning, retur eller kampanj.
- **Lägre lager kostar servicegrad.** Varje förslag som sänker lagret ska säga vad det gör med servicegraden och med
  antalet order per år.

## Regler

- **Bara läsa i kundens produktion.** Det är fritt att öppna rapporter, klicka *Search*, bläddra och köra
  lässkripten. *Export* laddar ner en fil och kräver ok. Ändringar i uppsättningar, policyer och överstyrningar görs
  aldrig utan uttryckligt ok, och då först i en testuppsättning (se eazystock-prognos, *Testa en parameterändring*).
  Hela listan över knappar som sparar står i eazystock-webb.
- **Logga aldrig in själv.** Be användaren logga in och fortsätt när hen säger till.
- **Kunddata stannar hos kunden.** Analysen innehåller artikelnummer och lagervärden. Visa den i samtalet eller lämna
  den som fil till användaren. Publicera den inte och lägg den aldrig i ett repo.

## Arbetsgång

1. **Avgränsa.** Fråga vilket lager, vad målet är (sänka lagervärdet, rensa inkurans, förbereda ett kundmöte) och om
   något nyligen ändrats i uppsättningarna. Notera vilka uppsättningar lagret använder (eazystock-grunder,
   *Parameteruppsättningar*).
2. **Hämta överlagret.** Öppna *Reports → Stock analysis → Excess stock* i Classic, välj lager och klicka *Search*.
   Kör [scripts/las-overlager.js](scripts/las-overlager.js) på varje sida (se nedan). Go har rutan *Excess stock* på
   Home med en rapportknapp, men skriptet läser bara Classic-rapporten.
3. **Dela in.** Skriptet delar raderna i fyra segment och summerar värdet per segment och efterfrågetyp. Oftast står
   ett fåtal artiklar för större delen av värdet. Börja där.
4. **Läs de största artiklarna.** Ta de 3–5 största i varje segment och läs dem i Go *Item details* med
   `las-orderforslag.js` från eazystock-orderforslag. Läs också inköpet som gav överlagret i *Item refill history*:
   vad ES föreslog, vad som bekräftades och vilka parametrar som gällde då. Bestäm orsaken med tabellen i
   [references/overlager.md](references/overlager.md).
   - **När Go saknas** (kontot skickas till `/go/non-compliant-account`): läs Worksheet i Classic med
     `get_page_text`, fliken *Annual* för efterfrågan per år, och överstyrningarna med
     `GET /api/es/items/entries/<id>/adjustments/replenishment` från Classic-fliken. Se *Läsa en artikel* i
     [references/overlager.md](references/overlager.md).
   - Läs `adjustments/replenishment` för varje toppartikel, även när Go fungerar. En överstyrd buffer stock (REPLACE)
     syns tydligare där.
   - Flaggar `las-overlager.js` rader i `olOverSaldo`, eller ligger *Combined eff. fcst.* långt över *Combined sys.
     fcst.*, kör receptet *Prognosjusteringar som driver prognosen* nedan.
5. **Leta mönster.** Följde användarna inte förslagen är det ett arbetssätt, inte en parameter. KPI:n *Compliance*
   ger en bild för hela lagret. En orsak som bara gäller en artikel är en åtgärd för den artikeln. Ett parameterförslag kräver att
   flera artiklar med samma klass, efterfrågetyp eller uppsättning har samma orsak.
6. **Föreslå och testa.** Skriv förslagen enligt mallen nedan. Varje förslag testas på några exempelartiklar innan
   standarduppsättningen eller policyn ändras.

## Rapporten Excess stock

Verifierad i NES 26.20.0, `/views/excessstock/excessstock.xhtml`.

- **Filter:** lager, artikel, inköpare, leverantör och leverantörsklass, *Stocked*, artikelgrupp 1 och 2, *Demand
  type*, *Min. excess value*, *No sales since*, *Inventory policy*, *Active CSL*, *Stock due* och returdatum. Med
  *Inventory policy* eller *Demand type* går det att analysera en del i taget.
- **Antal rader:** rapporten är sorterad på överlagervärde och visar 50 rader per sida. Den är inte begränsad till 100
  rader. Den hämtar fler rader medan man bläddrar: i testet stod det "more than 100" före bläddring och "more than 150"
  efter sida 2, och då dök nästa sida upp i pagern. Summeringen överst gäller de rader som hämtats hittills. *Click to
  show full summary* räknar på alla och visar hur många rader rapporten har totalt.
- **Kolumner:**

  | Kolumn | Betydelse |
  | --- | --- |
  | Excess stk. / Excess value | Överlager i antal och värde: saldo över överlagergränsen |
  | … with repl. | Samma sak inklusive ersatta artiklar |
  | Days | Excess days, hur länge överlagret räcker med nuvarande prognos. 9 999 betyder att prognosen är 0 |
  | Stk. bal. | Saldo (stock balance) |
  | Tot. redist. / Max. redist. val. | Hur mycket som kan omfördelas till andra lager, i antal och värde |
  | Ord. lvl. | Order level. −1 betyder att artikeln inte är lagerförd. Tooltipen visar orsaken (*Order level reason*), system- och policyvärdet och order level *as if stocked* |
  | VAU class / Picks class | Artikelns klasser i lagerpolicyn. Tooltipen visar VAU och klassgränsen |
  | Latest delivery order date | När ordern med senast leveransdatum lades. Ett nytt datum på en artikel med överlager tyder på att någon köpt in nyligen |
  | Guar. return rights, Predicted value/quantity, Closest guaranteed return process date | Garanterad retur till leverantör, om kunden har det |

- **Överlagergränsen** är ungefär OL + OOQ med standardfaktorer, men faktorerna sätts per plockklass i *Inventory
  policy configuration* (formeln står i eazystock-grunder). Läs faktorerna innan du drar slutsatser. Med snäva faktorer
  hamnar artiklar i rapporten direkt efter en normal leverans.

### Läsa rapporten med skript

Klicka *Search*, vänta tills raderna syns och skicka hela `las-overlager.js` som `text` till `javascript_tool`. Bläddra
till nästa sida med pilarna under tabellen och kör igen. Raderna samlas i `window.__overlager`, så resultatet gäller
alla sidor som lästs. Sätt `NOLLSTALL = true` i skriptet när filtret ändrats.

Skriptet ger segment, värde per efterfrågetyp, orsaken till order level, summeringen som par av etikett och värde och
de största raderna med ES interna id (samma id som i `/go/item-details?id=`). Segmenten:

| Segment | Villkor | Vad det oftast betyder |
| --- | --- | --- |
| `inkurans` | Obsolete eller Non-moving, eller Days 9 999 | Artikeln säljer inte längre. En åtgärd, sällan en parameter |
| `ejLagerford` | Order level −1 | Inte lagerförd men har saldo. Rester eller inköp utanför ES |
| `intermittent` | Slow eller Lumpy med mer än 365 dagars överlager | Orderkvantitet eller buffert stor i förhållande till efterfrågan |
| `lagerford` | Allt annat | Här finns oftast parameterorsakerna |

Gränsen 365 dagar är en tumregel. Ändra den om kunden har en annan syn på hur mycket lager en långsam artikel får ha.

Segmentet `ejLagerford` underskattar, eftersom en rad hamnar i `inkurans` först. Skriptet ger därför också flaggan
`ejLagerford` (antal rader och värde), oberoende av segmentet. Även den bygger bara på *Ord. lvl.* under 0 och
underskattar: i ett test var ungefär en tredjedel av de största raderna inte lagerförda enligt API:t
(`replenishment.stocked`), men bara ett fåtal hade order level under 0. Behövs rätt andel, kör rapporten med filtret
*Stocked* = No, eller läs `replenishment.stocked` via API:t för de största raderna (`api-artiklar.js` i
eazystock-webb).

Skriptet ger också `olOverSaldo`: rader där efterfrågetypen är Obsolete eller Non-moving och *Ord. lvl.* är mer än tio
gånger saldot. En artikel som knappt säljer ska inte ha en hög order level. Det tyder starkt på att en forecast
adjustment eller en överstyrning driver den. Provkörd i NES 26.20.0: signalen flaggade just de artiklar med hög order
level som den var tänkt för.

## Recept: prognosjusteringar som driver prognosen

Forecast adjustments som läses in från affärssystemet (*Source* = *File interface*) kan driva upp order level och ge
nya inköpsförslag, även på artiklar som klassas som Obsolete. I ett utrett fall var det den största orsaken till
överlagret i toppen av rapporten: justeringar på hundratals eller miljontals enheter per månad på artiklar med en
systemprognos nära 0. Alla justeringar i det lagret kom från *File interface*, med typerna *Addition – value* och
*Override*.

1. Öppna *Demand & forecast → Forecast adjustments* i Classic (`/views/forecastadjustments/forecastadjustments.xhtml`).
2. Kontrollera att *Item* är tomt. Classic minns Item-filtret från andra vyer.
3. **Töm *To date*.** Det var förifyllt med dagens datum och dolde alla framtida justeringar.
4. Välj lager och klicka *Search*. Vyn visar 50 rader per sida. Öppna inte listan *rows per page*, för renderaren
   frös när den öppnades.
5. Kör [scripts/las-justeringar.js](scripts/las-justeringar.js) på sida 1. Det bläddrar med *Next page* och returnerar
   `startat`. Läs av med `JSON.stringify(window.__esJusteringar)` tills `klar` är `true`. Bläddringen är provkörd i
   NES 26.20.0: 79 sidor tog ungefär 4 minuter (cirka 3 s per sida). Skriptet klickar aldrig *Delete*, *Delete all*
   eller *Export*.
6. Resultatet summerar per artikel (artikel och lager) *Sys. fcst.*, *Eff. fcst.*, antal rader, *Source* och
   *Adjustment type*. Effekten är `effekt` = Σ *Eff. fcst.* − Σ *Sys. fcst.*, räknat en gång per period. Den gäller
   alla typer av justeringar. För *Override* är *Value* den nya prognosen och inte ett tillägg, och *Res. addition* var
   0 i testet, så en överstyrning syns bara i effekten. `value` är summan av *Value* för Addition-raderna. Flaggorna:

   | Flagga | Villkor |
   | --- | --- |
   | `storAndel` | Effekten är mer än 10 × summan av *Sys. fcst.* |
   | `nollprognos` | Snittet av *Sys. fcst.* per period är under 0,5 och effekten är minst 100 |
   | `sankt` | Effekten är under −100: justeringen, oftast en *Override*, sänker prognosen mycket, ofta till 0 |

   `perFlagga` ger antal artiklar och summan av effekten per flagga, och `topp` de största artiklarna efter effektens
   storlek. Gränserna står överst i skriptet (`FAKTOR`, `NOLL`, `STOR`). Effekten och `sankt` är nya och inte provkörda
   mot NES.
7. Jämför de flaggade artiklarna med överlagret och läs några i Worksheet. Artiklar med `sankt` ger inte överlager
   men kan ge brist: en överstyrning till 0 på en artikel som säljer stoppar påfyllnaden. Stor skillnad mellan *Combined sys. fcst.*
   och *Combined eff. fcst.* bekräftar att justeringen driver prognosen.

Är källan *File interface* ligger åtgärden i affärssystemet och Forecast Adjustment-filen, inte i ES parametrar. Se
orsaken *Prognosjustering från filintegrationen* i [references/overlager.md](references/overlager.md). Ta inte bort
justeringarna i ES utan uttryckligt ok, och då bara om filen inte skickar dem igen.

## Förslag till kunden

Skriv varje förslag så här:

| Fält | Innehåll |
| --- | --- |
| Parameter | T.ex. NOOPY för VAU-klass C i policyn X |
| Var | Skärm och uppsättning i ES |
| Nu → förslag | Nuvarande värde och föreslaget |
| Varför | Orsaken och antal artiklar och värde den gäller, från analysen |
| Effekt | Ungefärlig ändring i lager, order per år och servicegrad |
| Test | Testuppsättning och exempelartiklar, eller *Inventory policy simulation* för policyändringar |

Lägg åtgärder för befintligt lager i en egen lista: omfördelning, retur, kampanj, köpstopp (*Refill orders on hold*)
eller utrensning. Håll isär vad som är läst i ES och vad som är uppskattat.

## Mer information

- [scripts/las-justeringar.js](scripts/las-justeringar.js): läser alla sidor i Forecast adjustments och flaggar
  artiklar där justeringarna höjer prognosen mycket i förhållande till systemprognosen eller sänker den kraftigt.
- [references/overlager.md](references/overlager.md): orsaker till överlager, hur de syns och vilken parameter eller
  åtgärd som hör till.
- *Inventory policy simulation* (*Inventory policy*-menyn i Classic) visar effekten av ändrade värden i policyns matris
  innan något sparas. *Simulate* räknar, *Update* sparar. Klicka *Update* bara med uttryckligt ok.
- Larmet *Maximum stock constraint …* och andra larm som pekar på parametrar beskrivs i eazystock-larm.

## Rapportera brister

Saknar skillen något, har den fel, eller fungerar ett skript inte, skapa en issue i `PolrSE/eazystock-skills` med
`gh api repos/PolrSE/eazystock-skills/issues` (REST). Leta dubbletter bland öppna och stängda issues först. Skriv på
svenska vad som hände, ES-version, webbläsare, vad som fungerade i stället och ett förslag. Inga kunddata. Går det
inte att skapa issuen, ge användaren texten. Detaljerna står i eazystock-webb, *Rapportera brister*.
