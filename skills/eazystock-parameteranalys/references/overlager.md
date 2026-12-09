# Överlager: orsaker och vad man gör åt dem

Den här filen används i steg 4 och 5 i arbetsgången: läs en artikel, bestäm orsaken och avgör om den pekar på en
parameter eller på en åtgärd för just den artikeln.

## Innehåll

- [Läsa en artikel](#läsa-en-artikel)
- [Följde man ES förslag?](#följde-man-es-förslag)
- [Orsaker](#orsaker)
- [Från orsaker till parameterförslag](#från-orsaker-till-parameterförslag)
- [Åtgärder för befintligt lager](#åtgärder-för-befintligt-lager)

## Läsa en artikel

Öppna artikeln i Go (`/go/item-details?id=<id>`, id från `las-overlager.js`) och kör `las-orderforslag.js` från
eazystock-orderforslag. Notera:

- **Saldo, order level, buffer stock, OOQ och COOQ** (`falt`). Är COOQ mycket större än OOQ styr inköpsreglerna.
- **Avvikelser** (`avvikelser`): parametrar där gällande värde skiljer sig från systemets, t.ex. ett överstyrt
  servicegradsmål eller en manuellt satt buffer stock.
- **Efterfrågan och prognos per månad** (`manader`, `nyckeltal`): F12 mot efterfrågan de senaste 12 månaderna, trend,
  flaggade outliers och forecast adjustments.
- **Öppna inköpsorder** (`oppnaIO`) och när de kommer. Överlager kan komma från en order som inte levererats än.
- **Simuleringen** (`simulering`): när saldot väntas komma ner till order level igen.

Hur artikeln köptes in, och vilka parametrar som gällde då, står i orderhistoriken (nästa avsnitt).

**Överstyrningar för varje toppartikel.** Läs `GET /api/es/items/entries/<id>/adjustments/replenishment` för varje
artikel i toppen, även när Go fungerar. Svaret visar systemvärde och gällande värde för buffer stock, order level,
servicegradsmål, NOOPY och lagerförd, med `logic` (t.ex. REPLACE) och värdet. I ett utrett fall låg en överstyrd
buffer stock på flera hundra gånger systemvärdet, vilket inte syntes lika tydligt i Worksheet. `las-orderforslag.js`
ger samma sak i `avvikelser`.

### När Go saknas

Skickas kontot till `/go/non-compliant-account` saknar det roller för Go. Läs artikeln i Classic:

- **Worksheet med `get_page_text`** (`/views/worksheet/worksheet.xhtml?itemId=<id>`, samma id som `las-overlager.js`
  ger). De flesta värden står som text: *Stock balance*, *Effective stock*, *Order level*, *Buffer stock*, *Constr.
  optim. OQ*, *Opt. order qty.*, *NOOPY*, *Min./Mult. order qty.*, *Lead time for refill*, *Target SL*, *VAU class*,
  *Picks class*, *Inventory policy*, *Combined sys. fcst.*, *Combined eff. fcst.*, *Unit cost* och *Purchase price*.
  Stor skillnad mellan *Combined sys. fcst.* och *Combined eff. fcst.* betyder att justeringar driver prognosen.
- **Fliken Annual** i efterfrågedelen: efterfrågan och plock per år, *Demand for last 12 months*, *Demand 13–24
  months ago*, *Number of picks for last 12 months* och *Forecast for next 12 months*. Efterfrågan som är mycket
  lägre än antalet plock är värd att notera, se orsak 4.
- **Överstyrningarna** via `adjustments/replenishment` ovan. Anropet gav HTTP 200 från en Classic-flik trots att Go
  var spärrat (NES 26.20.0). `las-orderforslag.js` har ett API-läge som hämtar resten (se eazystock-orderforslag,
  *När Go saknas*). API-läget är provkört i NES 26.20.0 från en Classic-flik med ett sådant konto.

## Följde man ES förslag?

Överlagret uppstod när artikeln köptes in, inte i dag. Orderhistoriken i ES visar vad ES föreslog vid varje
tillfälle, vad användaren bekräftade och vilka parametrar som gällde då. Det skiljer tre fall åt: användaren köpte
mer än förslaget (arbetssätt), förslaget var stort för att parametrarna var fel då (parameter), eller parametrarna var
rimliga men efterfrågan föll efteråt (ingen åtgärd i ES).

**Item refill history** (*Orders → Order history reports*, `/views/itemrefillhistory/itemrefillhistory.xhtml`).
Verifierad i NES 26.20.0. Allt i tabellen gäller läget när orderförslaget skapades, inte i dag.

- **Filter:** lager, *Order date* (standard senaste månaden), artikel, inköpare, *Order reason*, ordernummer,
  *Repl. compliant*, artikelgrupp och *Known demand*. Sök på artikeln och vidga orderdatum bakåt till inköpet som gav
  överlagret.
- **Kolumner:** *CM* (creation method, t.ex. Refill eller Manual), *Confirmed OQ* (bekräftad kvantitet), *ROQ* (ES
  förslag), *Known demand*, *Stocked*, *Eff. stk.* och *Ord. lvl.* då, *RPC* (*Replenishment policy compliant*),
  VAU- och plockklass.
- **Detaljraden** (pilen längst till höger, bara visning): *Unconstr. OQ* (kvantitet före inköpsreglerna), buffer
  stock, *Current forecast*, ledtid, *Min. OQ*, *Mult. OQ*, *Max. OQ*, *Inventory policy*, efterfrågetyp, *Coverage at
  due date*, *Decision by*, *Decision date*, *Ord. line mod.* (om raden ändrades) och kommentar.

Så läser du den:

| Det du ser | Betyder |
| --- | --- |
| Confirmed OQ > ROQ, eller *Ord. line mod.* visar en ändring | Användaren köpte mer än förslaget. Orsak 1 nedan |
| CM är Manual | Ordern lades utanför påfyllnadslogiken. Orsak 1 |
| ROQ mycket större än Unconstr. OQ | Inköpsreglerna (MOQ, multipel) drev upp kvantiteten. Orsak 2 |
| Confirmed OQ = ROQ, och prognosen eller buffer stock då var klart högre än efterfrågan blev | Parametrarna eller prognosen var fel då. Orsak 4–8 |
| Confirmed OQ = ROQ, och parametrarna var rimliga då | Efterfrågan föll efteråt. Orsak 3 |

Två saker att se upp med:

- Hos kunder som lägger inköpsordern i affärssystemet i stället för att bekräfta i ES kan *Confirmed OQ* vara 0 och
  *Decision by* tom på alla rader. Jämför då ROQ med de inköpsorder som faktiskt lagts: *Orders → Placed orders*
  (`/views/purchaseorder/purchaseorder.xhtml`), som bygger på Purchase Order-filen. *Order acceptance history* bygger
  däremot på ES eget arkiv och antar att allt bekräftat också beställts.
- **Inga rader alls** för en artikel i Item refill history sedan inköpet betyder att ES aldrig föreslog det inköpet.
  Det gäller också hos kunder som inte bekräftar i ES (Confirmed OQ 0 överallt): förslagen syns ändå som rader med
  ROQ. Lagret kom då in utanför ES förslag. Det är orsak 1. Kontrollera att filtret på orderdatum täcker inköpet,
  och kontrollera hur långt bakåt Item refill history sparas innan du drar slutsatsen. Sök t.ex. på en artikel som
  köps ofta och se vilket det äldsta orderdatumet med rader är. Ligger inköpet före det kan raderna ha rensats bort.
- Användarguiden definierar inte *RPC* närmare. Vi har sett rader med RPC Yes trots att Confirmed OQ var 0. Jämför
  därför kvantiteterna själv i stället för att lita på RPC.

För hela lagret finns KPI:erna *Compliance* och *Advanced compliance* under *Reports → KPIs*: andelen artiklar som
följer ES rekommendationer per period. De visas bara om *Collect data for compliance KPI* är Yes i Warehouse
configuration. Låg compliance betyder att överlagret troligen beror mer på arbetssätt än på parametrar.

## Orsaker

Gå igenom orsakerna i den här ordningen och stanna vid den första som stämmer. Flera kan gälla samtidigt.

| # | Orsak | Hur det syns | Parameter eller åtgärd |
| --- | --- | --- | --- |
| 1 | **Inköpt mer än ES föreslog** | I Item refill history: Confirmed OQ eller lagd order större än ROQ, CM Manual eller en ändrad orderrad. I Excess stock: *Latest delivery order date* är ny | Ingen parameter. Ta upp arbetssättet med kunden: följ förslagen eller ange orsak. I Go visar fliken Open PO i Order lines om en lagd order ger överlager |
| 2 | **Inköpsreglerna** | COOQ är mycket större än OOQ: minsta orderkvantitet, multipel, bulk eller pall | Inköpsreglerna kommer från affärssystemet eller leverantören (Item-filen). Förhandla, köp i mindre förpackning eller gör artikeln icke lagerförd. ES kan inte köpa mindre än regeln |
| 3 | **Efterfrågan har fallit** | Efterfrågan de senaste månaderna ligger klart under den när artikeln köptes in. Efterfrågetypen kan ha bytts till Slow, Lumpy eller Obsolete | Sällan en parameter. Lagret köptes på en riktig prognos. Kontrollera ändå att prognosen följer med nedåt (punkt 4 och 5) |
| 4 | **Prognosjustering från filintegrationen** | Stor skillnad mellan *Combined sys. fcst.* och *Combined eff. fcst.* i Worksheet. I Forecast adjustments har artikeln *Source* = *File interface*, ofta *Addition – value* eller *Override*, och justeringen är många gånger systemprognosen. Efterfrågetypen kan vara Obsolete eller Non-moving med hög *Ord. lvl.* (`olOverSaldo` i `las-overlager.js`) | Ingen parameter i ES. Åtgärden ligger i affärssystemet och Forecast Adjustment-filen (eazystock-integration, `references/forecast-adjustment.md`). Kontrollera enhetsomräkningen (eazystock-integration, `references/jeeves.md`): storleksordningar som inte stämmer och en efterfrågan som är mycket lägre än antalet plock tydde på ett enhetsfel i ett utrett fall. Hitta artiklarna med receptet *Prognosjusteringar som driver prognosen* i [SKILL.md](../SKILL.md) |
| 5 | **Prognosen är för hög** | F12 är klart högre än efterfrågan de senaste 12 månaderna utan att något förklarar det. Positiv trend, kvarglömda forecast adjustments, ej flaggade toppar eller fel säsongsprofil | Prognosparametrar, se eazystock-prognos: trend och trend suppressors, outlierrutinen, ta bort gamla adjustments |
| 6 | **Buffer stock är hög** | BS är stor i förhållande till månadsförbrukningen. Högt servicegradsmål i policycellen eller överstyrt, stor spridning i efterfrågan eller lång ledtid | Servicegradsmålet i policyn eller överstyrningen. Spridning från ej flaggade outliers rättas med outlierrutinen. Ledtiden, se punkt 7 |
| 7 | **Ledtiden är för lång** | Ett vanligt fel. Ledtiden är satt som värsta fallet i stället för den normala, och är längre än leveranserna brukar ta. Larmet *Dynamic lead time* kan finnas. Jämför med verkliga leveranser i *Placed orders* | Sätt den normala planeringsledtiden i affärssystemet, som skickar den till ES i Item-filen. Variationen täcks av buffer stock och servicegradsmålet. Se *Ledtiden ska vara normalfallet* nedan |
| 8 | **OOQ är stor** | COOQ ≈ OOQ men räcker länge. Få order per år för VAU-klassen, eller EOQ påslaget | NOOPY för VAU-klassen i lagerpolicyn, eller överstyrning per artikel. Fler order per år ger lägre lager men högre orderkostnad |
| 9 | **Inte lagerförd längre** | Order level −1. *Order level as if stocked* i rapportens tooltip visar vad OL vore som lagerförd | Ingen parameter för saldot som finns. Byter många artiklar fram och tillbaka mellan lagerförd och icke lagerförd, se över gränserna i policymatrisen |
| 10 | **Överlagergränsen är snäv** | Days är kort, ungefär en ordercykel, och artikeln fick nyss en normal leverans | Faktorerna för överlager per plockklass i *Inventory policy configuration*. Det ändrar bara rapporten, inte inköpen |
| 11 | **Stycklistekomponent** | Rapporten markerar att artikeln ingår i en stycklista | Efterfrågan kommer från tillverkning. Kontrollera att förbrukningen kommer med i efterfrågan till ES och att den inte räknas dubbelt |
| 12 | **Ersatt artikel** | *Excess value with repl.* skiljer sig från *Excess value* | Lagret ligger kvar på en gammal artikel i en ersättningskedja. Kontrollera kedjan i Item-filen |
| 13 | **Max stock saknas** | Lagerplatsen är begränsad men ordern kapas inte | Max stock i Item-filen. Ett för snävt max ger larmet *Maximum stock constraint* (eazystock-larm) |

### Ledtiden ska vara normalfallet

Ledtiden i ES ska vara den ledtid man planerar med i normalfallet, inte den längsta leverantören någonsin haft. Det
är ett vanligt fel att sätta värsta fallet för att vara på den säkra sidan. Det slår dubbelt:

- **Order level** blir högre, eftersom prognosen under ledtiden blir större.
- **Buffer stock** blir högre, eftersom bufferten ska täcka variationen under en längre ledtid.

ES skyddar redan mot variation genom buffer stock och servicegradsmålet. En uppräknad ledtid lägger en extra
säkerhet ovanpå den, och resultatet blir mer lager på alla artiklar från leverantören. Är leverantören osäker, låt
buffer stock och servicegradsmålet ta det i stället, och följ upp med larmet *Dynamic lead time*.

För Slow och Lumpy räknas order level enligt äldre utbildningsmaterial som buffer stock plus bara forecast
adjustments under ledtiden. Överlager på sådana artiklar kommer därför oftast från buffer stock, orderkvantitet eller
inköpsregler, inte från prognosen. Kontrollera i Item details.

## Från orsaker till parameterförslag

Räkna orsakerna för de artiklar du har läst och väg dem med överlagervärdet. Ett parameterförslag är motiverat när
samma orsak återkommer inom samma policycell, efterfrågetyp eller uppsättning. Vanliga mönster:

| Mönster | Förslag | Kostnad |
| --- | --- | --- |
| Många billiga artiklar (VAU C) med långa Days och COOQ ≈ OOQ | Höj NOOPY för VAU-klassen | Fler order och mer hantering |
| Många Slow eller Lumpy med hög buffer stock | Sänk servicegradsmålet i de cellerna, eller överväg CSL i stället för IFR om kunden accepterar det | Fler brister på långsamma artiklar |
| Många artiklar i en cell med överstyrt servicegradsmål | Ta bort eller sänk överstyrningarna | Lägre servicegrad där överstyrningen behövdes |
| Prognosen ligger systematiskt över utfallet för en efterfrågetyp | Se över trend och trenddämpning i prognosuppsättningen (eazystock-prognos) | Risk för brist om efterfrågan vänder uppåt |
| Många artiklar från samma leverantör med hög order level och buffer stock | Kontrollera leverantörens ledtid mot verkliga leveranser och sätt normalfallet | Mindre marginal om leverantören ofta är sen |
| Många artiklar i rapporten direkt efter normal leverans | Justera överlagerfaktorerna per plockklass | Ingen, men rapporten blir mindre brusig |
| Många artiklar med inköp över förslaget | Inget parameterförslag. Arbetssätt och uppföljning | – |
| Inköpsregler driver överlagret | Inget parameterförslag i ES. Lista artiklarna för kundens inköpare | – |

Testa förslaget innan det sätts i produktion:

- **Prognos- och påfyllnadsuppsättningar:** gör en testuppsättning, koppla några exempelartiklar och räkna om dem en
  och en (eazystock-prognos, *Testa en parameterändring*). Jämför OOQ, buffer stock, order level och förväntad
  servicegrad före och efter.
- **Lagerpolicyn:** ändra värdena i *Inventory policy simulation* och klicka *Simulate*. Jämför lagervärde och
  servicegrad. *Update* sparar policyn och kräver ok.

## Åtgärder för befintligt lager

Det här ändrar inga parametrar men frigör kapital:

- **Omfördela** till lager som behöver artikeln. Rapporten visar *Tot. redist.* och *Max. redist. val.*
- **Returnera** till leverantören om kunden har garanterad retur. Rapporten visar returrätter och närmaste returdatum.
- **Kampanj** för att sälja av. Använd *Exclude from forecasting* efter kampanjen så att den inte bygger upp nytt
  lager (eazystock-prognos, *Forecast adjustments*).
- **Köpstopp** med *Refill orders on hold* i Go, så att inga nya påfyllnadsorder skapas medan överlagret säljs av
  (eazystock-grunder).
- **Utrensning** eller nedskrivning av inkurans. Det beslutar kunden.
