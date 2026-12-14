---
name: eazystock-webb
description: Navigera och läsa i EazyStock-webben (ES, miljö.eazystock.cloud) med Claude in Chrome eller den inbyggda webbläsaren. Täcker Classic (/views/, JSF/RichFaces, fältvärden syns inte i sidtexten) och Go (/go/, Angular och AG Grid). Har menykartor med URL:er, lässkript för fält, tabeller, listval, menyer och användarguiden, hur sökningen skiljer sig mellan Classic och Go (jokertecken, stora och små bokstäver, inklistrad lista), recept för att räkna larm, läsa prognosparametrar och ta fram artiklar med risk för brist, kända fallgropar och regeln att bara läsa i kundens produktion. Beskriver också ES interna API (/api/es/), som läses med fetch i en inloggad flik, och alla kolumner i Items. Använd så fort något ska tittas på, kontrolleras eller hämtas i ES-gränssnittet, t.ex. prognosparametrar, en lista med artiklar, antal Item alerts, artiklar som riskerar att ta slut, vilken parameteruppsättning en artikel har, en artikel i Worksheet eller vad användarguiden säger om en vy eller parameter.
---

# EazyStock i webbläsaren

ES har två gränssnitt mot samma data. **Classic** (`/views/<område>/<vy>.xhtml`) är en JSF-applikation byggd på
RichFaces med Syncrons egna komponenter. **Go**, som EazyStock kallar Evolution UI, ligger på `/go/` och är byggt i
Angular med AG Grid-tabeller. Det mesta som är nytt sedan 2025 finns bara i Go, medan konfiguration, larmlistan och
rapporterna bara finns i Classic. Ta reda på vilket gränssnitt kunden använder innan du anger menyväg eller knapp.
Resten av den här filen gäller Classic. Go beskrivs i [references/go.md](references/go.md).

Båda går bra att läsa med webbläsarverktygen om man vet hur sidorna är byggda. Den här skillen visar hur du hittar rätt, läser av värden och
undviker att ändra något av misstag. Domänkunskapen finns i eazystock-grunder, eazystock-prognos och eazystock-larm.

## Läget: Go (Evolution UI) eller Classic

Håll reda på vilket gränssnitt du är i, hela tiden. Samma vy, knapp eller fält kan heta olika, finnas i bara det ena
eller fungera olika, och kontot kan sakna roller för Go. Läget avgörs av adressen:

| Läge | Adress | Betyder |
| --- | --- | --- |
| Go (Evolution UI) | `/go/...` | Nya gränssnittet. Skripten `las-go-*.js` och Go-läget i `las-orderforslag.js`. |
| Classic | `/views/...` | Gamla gränssnittet. `classic.js`, `las-falt.js`, `las-tabell.js`, `lista-*.js` och rapportskripten. |
| Go spärrat | `/go/non-compliant-account` | Kontot saknar roller för Go (*EazyStock Evolution: …*). Det ordnar EazyStock support. Arbeta i Classic så länge. |
| Inloggning | `/views/security/login/...` | Be användaren logga in. Logga aldrig in själv. |

- **Alla skript kontrollerar läget först.** Står sidan i fel läge returnerar skriptet `{ lage, fel }` med vad som ska
  göras, i stället för ett tomt eller missvisande resultat. Lyckade resultat har `lage`, eller nämner läget i
  "startat i …". API-skripten (`api-*.js`, `las-guide.js`, `las-orderforslag.js`) fungerar i både Go och Classic,
  men inte på Go:s spärrsida. Ändra inte kontrollen för att komma runt den.
- **Säg alltid i svaret vilket läge du läste i**, t.ex. "läst i Classic via API:t". Det som bara finns i Go, t.ex.
  raderna i *Recommended orders* i Go:s Item details och AI explanations, går inte att läsa när Go är spärrat. Säg
  det i stället för att fylla i luckan.
- **Ange menyvägar för användarens läge.** Använder kunden Go, ge Go-vägen. Använder kunden Classic, ge Classic-vägen.
  Vet du inte vilket, fråga eller ge båda.
- **Byt inte läge i tysthet.** Behöver du gå från Go till Classic, säg det.

## Regeln: bara läsa

Kundens ES är produktion, och sidfoten visar "Production environment". Orderförslag, parametrar och larm används i
det dagliga inköpet. Ett felklick kan ändra prognoser för tusentals artiklar eller skapa riktiga inköpsorder.

- **Fritt:** navigera, öppna menyer och flikar, fylla i sökfilter, klicka **Search** och **Clear**, sortera, bläddra,
  fälla ut rader, klicka "Click to show full summary", hovra för hjälptexter och läsa användarguiden. **Show usage**
  på en parameteruppsättning öppnar en skrivskyddad dialog enligt guiden.
- **Bara med uttryckligt ok** från användaren i chatten, för just den åtgärden: allt som sparar, skapar, tar bort,
  kopplar, startar, skickar eller laddar ner. Det gäller bland annat:
  - **Update** och **Save**. I Forecasting configuration öppnar Update en bekräftelsedialog (*Mark affected items for
    recalculation*, förvald) som kräver *Continue*; utan den sparas inget och inget fel visas. Andra vyer kan spara
    direkt. Verifiera alltid genom att ladda om och läsa värdena.
  - **Delete**, **New**, **Quick add** och **Add**, **Assign to warehouses**.
  - **Export**, som laddar ner en fil. Knappen finns bl.a. i Item alerts och Recommended orders. Att öppna dialogen
    är fritt, men *Start* och *Download file* kräver ok. Hur exporten går till står i
    [references/export.md](references/export.md).
  - I *Recommended orders*: **Confirm**, **Unconfirm**, **Draft**, **Reject** och **Order fill-up**. **Confirm all**
    och **Unconfirm all** gäller alla rader i sökresultatet, inte bara dem som syns. Bekräftade order går ut i
    orderexporten och blir inköpsorder i kundens affärssystem.
  - **Single item processing** i Worksheet och omberäkningsknappen i Go:s Item details, som räknar om artikeln.
  - **Mass update** i Items, och knapparna för säsongsprofiler där.
  - **Add manual orders** i Risk of run-out, som skapar orderförslag.
  - Fliken *Parameter set selection rules* i Warehouse configuration. Pilknapparna, **Add** och **Delete** sparar
    direkt, utan Update.
  - *Administration → File upload*, som läser in data i ES. Med *Replace all data* tas det bort som saknas i filen.
  - **Spara en sökning** under *Saved searches*. Det skapar data i kundens miljö.
- **I Go** gäller samma regel. Där skriver bl.a. Confirm, Ignore och Export (N) i Order lines, pennorna i Item
  details och Suppliers, omräkningsknappen och Add manual order line. Hela listan finns i
  [references/go.md](references/go.md).
- **Parameterändringar** görs först i en egen testuppsättning, aldrig direkt i lagrets standarduppsättning. Se
  eazystock-prognos.
- Är du osäker på vad en knapp gör, klicka inte. Läs vyns sida i användarguiden eller fråga.

**Inloggning:** logga aldrig in själv och skriv aldrig in lösenord. Om inloggningssidan visas
(`/views/security/login/login.xhtml`, titel "NES <version> – Login"), be användaren logga in i webbläsaren och fortsätt
när hen säger till. Sessionen går ut efter en stund utan aktivitet. Användarguiden svarar med HTTP 500 när du inte är
inloggad. Skickas du i Go till `/go/non-compliant-account` saknar användaren roller för Go. Det ordnar EazyStock
support, inte en ny inloggning.

## Verktygen

Båda webbläsarna har verktyg med samma namn efter prefixet. Claude in Chrome-verktygen är ofta deferred. Ladda dem då
i en enda ToolSearch-fråga, inte ett i taget.

| Uppgift | Inbyggd (`mcp__Claude_Browser__`) | Claude in Chrome (`mcp__claude-in-chrome__`) |
| --- | --- | --- |
| Lista flikar | `tabs_context` | `tabs_context_mcp` |
| Öppna URL | `preview_start` (ny flik) eller `navigate` | `tabs_create_mcp` + `navigate` |
| Läsa text | `get_page_text` | `get_page_text` |
| Struktur och refs | `read_page`, `find` | `read_page`, `find` |
| Klicka, tangenter | `computer` (`left_click`, `key`) | `computer` |
| Köra JavaScript | `javascript_tool` | `javascript_tool` |

`javascript_tool` returnerar värdet av det sista uttrycket. Skripten i `scripts/` är skrivna som ett enda uttryck.
Läs filen och skicka hela innehållet som `text`.

### Starta och läs av

**Claude in Chrome väntar inte in ett promise.** I NES 26.20.0 kom `{}` tillbaka för alla skript skrivna som
`(async () => {...})()`, medan samma sak skriven synkront fungerade. Den inbyggda webbläsaren är inte testad. Det
som fungerade var att starta arbetet utan att vänta, lägga resultatet i `window` och läsa av det i nya, synkrona
anrop:

```js
(() => {
  const UT = '__esJobb';
  const s = window[UT] = { klar: false, status: 'startat' };
  (async () => { /* fetch, bläddra, vänta */ return resultat; })()
    .then(r => { s.resultat = r; }, e => { s.fel = String(e?.message || e); })
    .finally(() => { s.klar = true; });
  return 'startat';
})()
```

Läs sedan av med `JSON.stringify(window.__esJobb)` tills `klar` är `true`. Mönstret fungerade både för `fetch` mot
`/api/es/` och för att bläddra igenom 79 sidor i en Classic-tabell. De asynkrona skripten (`las-guide.js`,
`api-artiklar.js`, `api-tidslinje.js`, `las-orderforslag.js` i eazystock-orderforslag och `las-justeringar.js` i
eazystock-parameteranalys) är byggda så. De returnerar `startat` och en rad om vilken variabel som ska läsas av.
Konstanten `VANTA = true` ger det gamla beteendet, ett promise, för verktyg som väntar in det. Variabler i `window`
försvinner när fliken navigerar, så läs av i samma flik och utan att byta sida.

### Blockerad utdata

Claude in Chrome filtrerar bort viss utdata. När `las-falt.js` kördes i Worksheet kom `[BLOCKED: Cookie/query string
data]` tillbaka i stället för fälten. Returnera därför inga URL:er, frågesträngar eller cookievärden, och korta ner
det som returneras till de värden som behövs. Blockeras det ändå, prova `get_page_text`. I Worksheet räcker den,
eftersom Worksheet visar de flesta värden som text (se *Läsa värden*).

Filtret slår också till på tecknen `=` och `&` i det som returneras. Ett eget skript blockerades när JSON-svaret hade
nycklar som `"sys<0.5 & value>=100"` eller strängar som `id=värde ; id=värde`. Samma data med nycklar utan `=` och `&`
gick igenom. Använd därför inte `=` eller `&` i returnerade nycklar och strängar. Skriv t.ex. `sysUnderNoll` i stället
för ett villkor, och lägg par som objekt eller listor i stället för `id=värde`.

## Skripten

Alla skript läser bara. Läslogiken är verifierad mot NES 26.20.0. Starta-och-läs-av-läget i `las-guide.js` och
API-skripten är nytt och inte provkört mot NES. De sju första gäller Classic, de två i mitten Go och de två sista det
interna API:t (fungerar från både Classic och Go).

| Skript | Gör | Använd när |
| --- | --- | --- |
| [classic.js](scripts/classic.js) | Klickar och läser i flera steg i ett anrop: sätter filter, söker, hämtar hela summeringen, bläddrar igenom alla sidor, byter flik och läser alla flikar. Klickar bara knappar på en vitlista | Allt som annars kräver många klick i Classic, se *Klicka i ES* |
| [las-falt.js](scripts/las-falt.js) | Flik, sektion, etikett, värde, typ och hjälptext för alla fält i den aktiva fliken, plus vilka flikar som inte är laddade | Parametrar, filter, artikeldata |
| [las-tabell.js](scripts/las-tabell.js) | Kolumner och rader (högst 200) i resultattabellerna, sidinfo och summeringstexten | Sökresultat, larmlistor |
| [lista-kolumner.js](scripts/lista-kolumner.js) | Alla kolumner i Column configuration, grupperade, och vilka som är synliga | Välja kolumner i Items innan sökning eller export |
| [lista-val.js](scripts/lista-val.js) | Valda värden och alla alternativ i listfälten | Kontrollera ett filter, se vilka larmtyper som finns |
| [lista-menylankar.js](scripts/lista-menylankar.js) | Länkarna i den toppmeny som är öppen, med undermenyer | Hitta en vy som saknas i menykartan |
| [las-guide.js](scripts/las-guide.js) | Söker i användarguidens innehållsförteckning eller läser en sida, med filter och länkar till undersidor | Vad betyder ett fält, ett larm, en knapp |
| [las-go-tabell.js](scripts/las-go-tabell.js) | Kolumner och rader i en AG Grid-tabell i Go, statusflikar med antal och pagerns total | Items, Order lines, Suppliers i Go |
| [las-go-falt.js](scripts/las-go-falt.js) | Alla rutor och fält i Item details i Go, plus sammanfattningens larm och justeringar | En artikel i Go |
| [api-artiklar.js](scripts/api-artiklar.js) | Urval med en fråga mot API:t, valda fält per artikel, fördelning per efterfrågetyp och trend i procent av nivån | Många artiklar, fält som saknas som kolumn (t.ex. trend) |
| [api-tidslinje.js](scripts/api-tidslinje.js) | Efterfrågan och prognos per månad för några artiklar, sparar och jämför före/efter i `localStorage` | Före och efter en parameterändring eller omräkning |

## Kolumner och internt API

Listor som Items visar valfria kolumner (kugghjulet ovanför tabellen). Alla 143 kolumner i Items står i
[references/kolumner-items.md](references/kolumner-items.md). Lägg till kolumner i stället för att öppna artiklar en
och en. Kolumnvalet sparas per användare och är inte kunddata, men fråga innan du sparar ett nytt val åt användaren.

Trend och prognos per månad finns inte som kolumn. De läses i Worksheet eller via ES interna API (`/api/es/`), som
Claude kan anropa med `fetch` i en inloggad flik via `javascript_tool`. Bara GET. Frågeformat, fält, fallgropar och
mått som inte finns i gränssnittet står i [references/api.md](references/api.md). API:t är odokumenterat och kan
ändras, så verifiera mot gränssnittet när ett värde ska vidare till kunden.

API:t gick att läsa från en Classic-flik även för ett konto som Go skickade till `/go/non-compliant-account`.
Verifierat i NES 26.20.0 med API-läget i `las-orderforslag.js` (eazystock-orderforslag), som fick svar på alla sina
anrop: artikeln, tidslinjen, efterfrågehistoriken, lagerprognosen, öppna order och `adjustments/replenishment`.
Andra anrop, t.ex. listorna i `api-artiklar.js`, är inte provade med ett sådant konto.

## Menykarta

Go:s meny och URL:er står i [references/go.md](references/go.md). Classic-huvudmenyn: **Orders · Items · Demand & forecast · Inventory policy · Reports · Resources · Administration ·
Configuration**. Alla vyer har en URL på formen `https://<miljö>.eazystock.cloud/views/<område>/<vy>.xhtml` och går
att öppna direkt. De vanligaste:

| Vy | Menyväg | URL |
| --- | --- | --- |
| Recommended orders | Orders | `/views/orderlinerecommendations/orderlinerecommendations.xhtml` |
| Worksheet | Items | `/views/worksheet/worksheet.xhtml` |
| Item alerts | Items | `/views/systemalerts/systemalerts.xhtml` |
| Item overrides | Items | `/views/itemoverrides/itemoverrides.xhtml` |
| Forecast adjustments | Demand & forecast | `/views/forecastadjustments/forecastadjustments.xhtml` |
| Forecasting configuration | Demand & forecast → Configuration | `/views/forecastingparameters/forecastingparameters.xhtml` |
| Inventory policy configuration | Inventory policy → Configuration | `/views/inventorypolicyadministration/inventorypolicyadministration.xhtml` |
| Replenishment configuration | Inventory policy → Configuration | `/views/replenishmentparameters/replenishmentparameters.xhtml` |
| Warehouse configuration | Configuration | `/views/warehousesettings/warehousesettings.xhtml` |
| Interface validation summary | Administration → Interface data | `/views/validationreport/validationreport.xhtml` |

Alla menyer och vyer finns i [references/menykarta.md](references/menykarta.md). Menyerna laddas först när man klickar
på dem. Därför syns de inte i `read_page` innan dess.

## Så är sidorna byggda (Classic)

Det här behöver du när ett skript ger tomt resultat eller när du skriver ett eget.

- **Fält:** etiketten är `label.field-lbl`. I formulär ligger etikett och fält i samma `.cell-content`
  (`label.field-lbl` + `div.field`). I sökfilter ligger etiketterna i en rad och fälten i raden under, i samma
  kolumnordning.
- **Komponenter:** `span.input.input-t-<typ>`, där typ är `select`, `text`, `date` eller `lookup`. Ett listfält visar
  texten i `.input-value` (klassen `prompt` betyder tomt). Det dolda fältet har de valda id:na som JSON, och
  `data-preloaded` har id och etikett för alternativen. `data-searchable` betyder att alternativen hämtas från servern
  medan man skriver, så listan i sidan kan vara ofullständig.
- **Hjälptexter** ligger som JSON i `data-sync-tooltip` på etiketten. `las-falt.js` läser dem.
- **Flikar:** `.sy-tabs > .tabs-hdr-list > span.tab-item[data-content=X]` och innehållet i `.tabs-content > div#…:X`.
  **Bara den aktiva flikens innehåll finns i sidan.** ES hämtar det när fliken klickas och tar bort det vid nästa
  flikbyte.
- **Knappar** är oftast `span.btn` som anropar `RichFaces.ajax`, inte `<button>`. Leta efter texten med `find`.
- **Tabeller:** `table.rf-dt`. Rader `tr.rf-dt-r` med id `…:N:row`, celler med id `…:N:<kolumn>`, och kolumnrubriken
  har id `…:<kolumn>`. Varje rad har en dold detaljrad som fälls ut. Rubrikraden finns två gånger (en flytande kopia).
- **Ikoner** är tecken från ett ikontypsnitt i Unicodes privata område. Skripten rensar bort dem.

## Läsa värden

- **`get_page_text` visar inte värden i fält, kryssrutor eller listor**, bara etiketter och tabelltext. Kör
  `las-falt.js`.
- **Worksheet är ett undantag.** Där står de flesta värden som text, och `get_page_text` på
  `/views/worksheet/worksheet.xhtml?itemId=<id>` gav bl.a. *Stock balance*, *Effective stock*, *Order level*, *Buffer
  stock*, *Constr. optim. OQ*, *Opt. order qty.*, *NOOPY*, *Min./Mult. order qty.*, *Lead time for refill*, *Target
  SL*, *VAU class*, *Picks class*, *Inventory policy*, *Combined sys. fcst.*, *Combined eff. fcst.*, *Unit cost* och
  *Purchase price*. Fliken *Annual* i efterfrågedelen (flikarna *FORECAST GRAPH*, *FORECAST* och *ANNUAL*) ger
  efterfrågan och plock per år och *Demand for last 12 months*, *Demand 13–24 months ago*, *Number of picks for last
  12 months* och *Forecast for next 12 months*. Använd `get_page_text` där, särskilt med Claude in Chrome, som
  blockerade utdata från `las-falt.js` i Worksheet.
- **Flikar:** kör `las-falt.js`, klicka sedan varje flik i `ejLaddadeFlikar` och kör skriptet igen efter varje klick.
  Flikarna kan vara nästlade, t.ex. *Forecasting › Statistical forecast › Parameters and limits*.
- **Tabeller visar en sida i taget**, 50 rader som standard. `las-tabell.js` ger `sida.flerSidor`. Räkna inte rader
  genom att bläddra. Använd summeringen ovanför tabellen.
- **Radantal:** står det "Total number of rows: more than 100", klicka "Click to show full summary". Då visas det exakta
  antalet. Klicket räknar bara och ändrar ingenting. Elementet ritas om efter en stund, så gör `find` igen om klicket
  missar.
- Skriv alltid vilken miljö, vilket lager, vilken parameteruppsättning och vilket beräkningsdatum värdena gäller.
  Utan det går de inte att jämföra.

## Klicka i ES

**Använd [classic.js](scripts/classic.js) i första hand.** Det klickar i sidan med JavaScript och väntar in ES
AJAX-svar via `jsf.ajax`, i stället för att ta ett varv med `find`, klick och skärmbild per steg. Skicka filen till
`javascript_tool` (den lägger funktionerna i `window.esk`), starta sedan ett jobb och läs av det:

```js
esk.start(async e => {
  await e.filter('Alert type', 'Large positive trend');   // listfält: text eller lista med texter, [] tömmer
  await e.sok();
  return { summering: await e.summering(), rader: (await e.allaSidor(500)).rader };
})
```

Läs av med `esk.status()` tills `klar` är `true`. I Worksheet ger `esk.start(e => e.allaFlikar())` fälten i alla
flikar, även nästlade, per fliksökväg. Flikar som heter lika får nummer, t.ex. `Forecast#2`. Kör skriptet igen efter
varje navigering.

**Sortera i stället för att bläddra.** Frågor om "störst", "viktigast", "mest bråttom" eller "först" löses med
`e.sortera('Value', 'desc')` och sida 1. `tabell()` ger per rad även `itemId` (ES interna id från artikellänken),
värden i inmatningsfält (t.ex. *Order quantity*), hela texten bakom avkortade celler ("3925 - Al…") och dolda
tooltipvärden som `<kolumn> (tooltip)`, t.ex. beloppet i leverantörens valuta. Sorteringen görs på servern över alla rader, så sida 1 är den riktiga
toppen. `allaSidor` klickar en gång per sida; använd den bara när du behöver alla rader (räkna, gruppera). Säg till
användaren innan du bläddrar igenom många sidor.

**"Working…"**: ES visar en toast (`.toast-message`) medan den arbetar. Den ligger ofta kvar cirka en sekund efter
att svaret har kommit. Skriptet väntar tills den är borta. Läs aldrig av tabellen medan den syns.

Spärren: `klicka` tar bara Search, Clear, Advanced search, flikar, bläddring, kolumnsortering, "Click to show full
summary" och stäng/avbryt. Allt annat (Save, Update, Export, Single item processing, Changelog …) ger ett fel. Gå inte runt
spärren. Behöver något annat klickas: fråga användaren och klicka manuellt efter ett uttryckligt ok. Skriptet ändrar
sökfiltren, och Classic minns dem för användaren, så säg vilka filter du lämnat kvar.

Uppmätt i NES 26.20.0 (inbyggda webbläsaren): filter, sökning och summering i Item alerts tog 3 s, att bläddra 6
sidor 4 s, sökning plus två sorteringar i Recommended orders (485 rader) 9 s mot cirka 20 s för att bläddra alla 10 sidor, och alla 6 flikar i Worksheet 6 s. Datumintervall, flerval och sökbara listfält (`data-searchable`, t.ex.
Warehouse och Demand type) fungerar också. Att välja i en sökbar lista tar 1–2,5 s per värde, eftersom listan
hämtar alternativen från servern. I sökbara listor returnerar `filter` och `falt` ibland id:t (t.ex. `ERRATIC`) i
stället för texten. Skriptet bygger på starta-och-läs-av-mönstret ovan och är inte provat i Claude in Chrome.

Klickar du manuellt i stället:

- **Ref:ar blir inaktuella efter AJAX-uppdateringar.** Gör en ny `find` före varje klick efter en sökning eller ett
  flikbyte.
- **Vänta in uppdateringen.** Läs igen om resultatet ser oförändrat ut.
- **Listfält:** klicka fältet, sedan alternativet. Flerval har kryssrutor och raderna *Select all visible* och *Select
  none*. Stäng listan med **Escape** innan du klickar Search, annars kan listan ligga över knappen. Kontrollera valet
  med `lista-val.js`. Ett val i en lista kan filtrera en annan: väljer man *Alert type group* visas bara den gruppens
  typer i *Alert type*.
- **Datumfält** tar formatet `YYYYMMDD`. Intervall har två fält, From och To.
- **Artikellänkar** i tabellerna öppnar Worksheet i en ny flik (`worksheet.xhtml?itemId=<id>`). `itemId` är ES
  interna id, inte artikelkoden.
- Meddelandet "Your action on … is complete" uppe till höger betyder bara att en sökning eller laddning är klar.

## Söka artiklar

Classic och Go söker olika. Det här är testat i NES 26.20:

| | Classic, filtret *Item* | Go, sökfältet i Items |
| --- | --- | --- |
| Stora och små bokstäver | Skiljer på dem. `abc1*` hittar inte `ABC12`. | Skiljer inte på dem. |
| Del av koden | Bara med `*`. `ABC1*` börjar med, `*BC1*` innehåller. Utan `*` krävs hela koden. | Alltid. `BC1` hittar `ABC12`. |
| `*` | Jokertecken. | Inget jokertecken. Ger noll träffar. |
| Flera koder | Klistra in en lista, t.ex. en kolumn ur Excel. Koderna kan skiljas med mellanslag, komma eller semikolon, och jokertecken går att blanda in. | Går inte i sökfältet. |

Tips och begränsningar:

- Classic-fältet tar upp till 50 000 tecken, så långa listor går bra. Komma och semikolon blir mellanslag i fältet.
- Andra textfilter i Classic, som Supplier och Master item, är inte testade.
- Go har också filtret *Item code* i filterpanelen, med flerval. Att klistra in en lista där är inte testat.
- En sökning i Go på ett ord ur beskrivningen gav ingen träff i testet. Sök på koden.

## Recept: artiklar med risk för brist

Rapporten *Risk of run-out* visar artiklar som riskerar att ta slut under ledtiden. Detaljerna står i
[references/risk-of-run-out.md](references/risk-of-run-out.md).

1. Gå till `/views/riskofrunout/riskofrunout.xhtml`. Kontrollera att filtren är tomma, eftersom Classic minns
   filtervärden från andra vyer.
2. Välj lager och vid behov leverantör. *Stock due with replaced* finns under *Advanced search*.
3. Välj filter efter frågan. Tabellen i referensfilen visar vilka filter som svarar på vilken fråga.
4. Klicka Search. Läs *Total number of rows* och *Total shortage value* ovanför tabellen, och raderna med
   `las-tabell.js`.
5. Redovisa lager, filter, antal och bristvärde. Klicka inte **Add manual orders** eller **Export**.

Go har samma lista men saknar filtren på det som är på väg in, bristtid och bristvärde.

## Recept: räkna larm per typ

1. Gå till `/views/systemalerts/systemalerts.xhtml`.
2. Sätt *Calculation date* (From och To, `YYYYMMDD`). Oftast gäller det den senaste beräkningen.
3. Välj typ i *Alert type*, eller en hel grupp i *Alert type group*, och tryck Escape. Kontrollera valet med
   `lista-val.js`.
4. Klicka Search. Gör `find` först.
5. Klicka "Click to show full summary" och läs *Total number of rows*. Det är antalet larmrader.
6. Upprepa för varje typ och för alla typer tillsammans. Redovisa miljö, datum, typ, filter och antal.

Vad larmen betyder, och varför rutan *Number of items* inte går att lita på, står i eazystock-larm.

## Recept: läsa prognosparametrar

1. Gå till `/views/forecastingparameters/forecastingparameters.xhtml`.
2. Välj uppsättning i *Forecasting parameter set* och klicka Search. Det visar bara uppsättningen. Ändra inga värden.
3. Kör `las-falt.js` och gå igenom flikarna. Kör skriptet igen efter varje flikbyte:
   - överst: *General info*
   - *Demand analysis* › *Demand Outliers* (sektionerna Transactional Demand Outliers, Period demand outliers och Step
     change) och *Demand type classification*
   - *Forecasting* › *Statistical forecast* › *General info* och *Parameters and limits*, samt *Effective forecast*
     eller *Final forecast*
   - *Seasonality*, som bara visas om säsong är aktiverat
4. Redovisa värdena i en tabell med uppsättningens namn. Jämför gärna med rekommendationerna i eazystock-prognos.

## Recept: vilken parameteruppsättning har en artikel?

- **Lagrets standard:** *Warehouse configuration*, fliken General, avsnittet Parameter sets.
- **Regler:** *Warehouse configuration* → fliken *Parameter set selection rules*, med en underflik per sorts
  uppsättning. Reglerna prövas uppifrån och ned och den första som stämmer vinner. Stämmer ingen gäller standarden.
  Läs bara, för ändringar här sparas direkt.
- **För en artikel:** öppna artikeln i Worksheet. I avsnittet Forecasting visar fältet *Parameter set* vilken
  uppsättning som används. Enligt guiden visar hovringen lagrets standard, den tillämpade uppsättningen och en eventuell
  överstyrning.

## Användarguiden

`?` uppe till höger öppnar guidesidan för den vy du står i. Guiden är en SPA, så `get_page_text` på den ger lite.
Använd `las-guide.js` i stället. Skriptet returnerar `startat`. Läs av texten med `window.__esGuide.resultat` när
`window.__esGuide.klar` är `true` (se *Starta och läs av*):

- `SOK = 'alert'` listar sidor vars rubrik innehåller ordet, med sökväg.
- `SIDA = 'screens/forecasting_configuration'` ger sidans text. Du kan också ta base64-delen sist i `?`-länken.
- `FILTER = 'Update'` ger bara raderna som nämner ordet.
- Många vyer har en kort huvudsida och en undersida per flik. Skriptet listar undersidorna sist. Parametrarna i
  Forecasting configuration står t.ex. på `screens/forecasting_configuration_parameters_and_limits`.

Guiden heter "Syncron Parts Planning User Guide" och beskriver hela Syncrons produkt. Funktioner som rotables, causal
forecasting och virtual planning finns sällan hos EazyStock-kunder, och kundanpassningar står inte med alls. Hänvisa
till guidesidan när du återger en regel eller rekommendation, men återge med egna ord.

## Fallgropar

- Summeringsrutor räknar inte alltid det man tror. *Number of items* i Item alerts kan vara större än antalet rader.
  Se eazystock-larm.
- Alla tal i ES gäller den senaste beräkningen. Ändringar som gjorts i dag syns oftast först efter nattens körning.
  Forecast adjustments gäller direkt, item overrides efter nästa beräkning.
- **Pågående omräkning syns inte i Scheduler.** I en delad miljö (t.ex. se01) syns en manuellt startad processing,
  som *Single WHS*, ofta inte under *Scheduler* eller *Execution history*. Det tecken som finns är en gul toast,
  *Items in selected warehouses are being processed*, på sidor som visar artiklar, t.ex. Item alerts. Den kommer inte
  med i `find` eller `get_page_text`. Läs den med JavaScript:
  `[...document.querySelectorAll('#syncToastContainer [data-toast-name]')].map(t => t.dataset.toastName)`
  ger `["WAREHOUSE_BEING_PROCESSED"]` medan körningen pågår. Larmen kan då redan ha fått dagens beräkningsdatum,
  så larm och prognoser är ett mellanläge. Dra inga slutsatser förrän toasten är borta.
- Menyerna och vyerna beror på användarens behörighet. Saknas en vy kan det vara behörigheten, inte fel URL.
- Classic minns filtervärden mellan vyerna under inloggningen. Ett *Item*-filter som sattes i Items fanns kvar i Risk
  of run-out och i Forecast adjustments. Kontrollera filtren innan du läser en summering.
- **Forecast adjustments:** *To date* var förifyllt med dagens datum och dolde alla framtida justeringar. Töm fältet
  innan du klickar *Search*. Vyn visar 50 rader per sida.
- **Rows per page:** att öppna listan *rows per page* under en tabell fick renderaren att frysa (Forecast
  adjustments, Claude in Chrome). Bläddra med *Next page* i stället, för många sidor med ett skript i
  starta-och-läs-av-mönstret som `las-justeringar.js` i eazystock-parameteranalys.
- **Blockerad utdata:** `[BLOCKED: Cookie/query string data]` kommer också när returnerade nycklar eller strängar
  innehåller `=` eller `&`. Se *Blockerad utdata*.
- Kunddata som artikelnummer, leverantörer, uppsättningsnamn och volymer stannar i ärendet. Lägg dem inte i skills,
  commits eller externa tjänster.

## Rapportera brister

Hittar du något som skillsen saknar eller har fel om, en fallgrop, ett skript som inte fungerar eller ett beteende i
ES som inte stämmer med beskrivningen, rapportera det som en issue i repot `PolrSE/eazystock-skills`. Det gäller alla
EazyStock-skills.

1. **Leta dubbletter** bland öppna och stängda issues:
   `gh api 'repos/PolrSE/eazystock-skills/issues?state=all&per_page=100' --jq '.[] | select(.pull_request == null) | "\(.number) \(.state) \(.title)"'`.
   Finns en, lägg till det nya som en kommentar i stället
   (`gh api repos/PolrSE/eazystock-skills/issues/<nr>/comments -f body=...`).
2. **Skapa issuen** med REST, eftersom GraphQL kan vara spärrat:
   `gh api repos/PolrSE/eazystock-skills/issues -f title=... -f body=...`. Går det inte (ingen `gh`, ingen åtkomst),
   skriv titel och text i chatten så att användaren kan lägga in den.
3. **Skriv på svenska:** vad som hände, i vilken ES-version (t.ex. NES 26.20.0, står bl.a. i inloggningssidans
   titel) och vilken webbläsare (Claude in Chrome eller den inbyggda), vad som fungerade i stället, och ett
   förslag på ändring med skill och fil.
4. **Inga kunddata:** inga kundnamn, miljönamn, artikelnummer, leverantörer, parameteruppsättningsnamn eller värden.
   Beskriv mönstret, t.ex. "justeringar på hundratals enheter per månad mot en systemprognos nära 0".

Säg till användaren vilken issue du skapade eller kommenterade, med länk.
