---
name: eazystock-prognos
description: Prognoser i EazyStock (ES, Syncron). Täcker efterfrågetyper (Fast, Erratic, Slow, Lumpy, New, Step change, Non-moving, Obsolete, Zero demand), prognosmetoder (exponentiell utjämning, glidande medelvärde, Boylan-Syntetos), trend och trenddämpning (trend smoothing factor, manuella eller automatiska trend suppressors), säsongsprofiler, outliers och en månadsrutin för att gå igenom dem, omberäkning av en enskild artikel (Single item processing), statistisk kontra effektiv prognos, forecast adjustments och hur en artikel får sin parameteruppsättning. Använd när någon säger att prognosen är för hög eller för låg, att trenden "inte fungerar", att säsongen inte slår igenom, när parametrarna i Forecasting configuration ska tolkas, jämföras med rekommendationerna eller ändras, när en parameterändring ska testas innan den slås på för ett helt lager, eller när outliers ska gås igenom i början av månaden.
---

# EazyStock: prognos

Prognosen är första steget i ES beräkningskedja (se eazystock-grunder). Allt efter den, som buffer stock, order level
och orderförslag, ärver dess fel. Ser prognosen rätt ut men orderförslaget fel, ligger felet senare i kedjan.

## Var parametrarna finns

*Demand & forecast → Configuration → Forecasting configuration*, även via *Configuration → Demand & forecast*
(`/views/forecastingparameters/forecastingparameters.xhtml`). Parametrarna ligger i namngivna uppsättningar. Vyn har
de här flikarna:

- **General info** överst, med *Max. periods included in calculation*.
- **Demand analysis** › *Demand Outliers* (transaktioner, perioder och step change) och *Demand type classification*.
- **Forecasting** › *Statistical forecast* › *General info* och *Parameters and limits*, samt *Effective forecast*
  eller *Final forecast*.
- **Seasonality**, som bara visas om säsong är aktiverat.

Alla fält med guidens rekommendationer finns i [references/parametrar.md](references/parametrar.md). Fältvärdena syns
inte med vanlig sidtext, och bara den aktiva flikens fält finns i sidan. Läs dem enligt eazystock-webb.

**Update öppnar en bekräftelsedialog** (*Confirmation*, kryssrutan *Mark affected items for recalculation* är
förvald) som måste bekräftas med *Continue*. Stängs dialogen eller missas den sparas ingenting, och inget felmeddelande
visas (NES 26.20). Ladda om sidan och läs värdena för att verifiera. Med kryssrutan markeras berörda artiklar för
omräkning, och ändringen slår på alla artiklar som använder uppsättningen vid nästa beräkning. Ändra aldrig utan uttryckligt ok, och testa först enligt *Testa en parameterändring* nedan.

## Vilken uppsättning gäller för en artikel?

1. **Lagrets standard:** *Configuration → Warehouse configuration*, fliken General, avsnittet Parameter sets. Knappen
   **Assign to warehouses** i Forecasting configuration sätter också standarden (kräver ok).
2. **Regler:** *Warehouse configuration* → *Parameter set selection rules* → *Forecasting*. Reglerna prövas i
   prioritetsordning, översta raden först, och den första regel som stämmer avgör. Villkoren i en regel (upp till sex)
   måste alla stämma. Stämmer ingen regel gäller lagrets standard. Ändringar i reglerna sparas direkt, utan Update.
3. **Per artikel:** Worksheet → avsnittet Forecasting → fältet *Parameter set*. Enligt guiden visar hovringen lagrets
   standard, den tillämpade uppsättningen och en eventuell överstyrning.

När du redovisar parametrar, ange alltid vilken uppsättning värdena kommer från och vilka artiklar den gäller.

## Efterfrågetyper

ES klassar varje artikel i tre steg: livscykel, sedan intermittens, sedan variation. Gränserna sätts på fliken *Demand
type classification*.

| Efterfrågetyp | Kännetecken | Grupp |
| --- | --- | --- |
| Fast | Säljs ofta, i jämna mängder | Normal (icke-intermittent) |
| Erratic | Säljs ofta, i mycket varierande mängder | Normal (icke-intermittent) |
| Slow | Säljs sällan, i små mängder | Intermittent |
| Lumpy | Säljs sällan, ofta i stora eller varierande mängder | Intermittent |
| New | För kort historik för att klassas. Gränsen är ofta 3–6 månader | Livscykel |
| Step change | Många outliers åt samma håll i följd, alltså en bestående nivåförändring | Livscykel |
| Non-moving | Försäljningen har i praktiken upphört | Livscykel |
| Obsolete | Ingen försäljning på länge | Livscykel |
| Zero demand | Alla giltiga perioder är noll, men gränserna för Non-moving och Obsolete är inte nådda | – |
| Insufficient history | För få giltiga perioder för att avgöra typen | – |

Byter en artikel typ ger det ett *Demand type change*-larm (se eazystock-larm).

## Prognosmetoder

ES har fyra statistiska metoder och dessutom maskininlärning. Iterativa: **exponentiell utjämning** och
**Boylan-Syntetos**. Icke-iterativa: **glidande medelvärde** och **nollprognos**.

| Efterfrågetyp | Metod | Trend? |
| --- | --- | --- |
| Fast, Erratic | Exponentiell utjämning av nivå (*EOD smoothing factor*) och trend (*Trend smoothing factor*) | Ja |
| Slow, Lumpy | Glidande medelvärde, eller Boylan-Syntetos om *Enable Boylan-Syntetos* är på | Nej |
| New | Initieras när historiken räcker. Innan dess bygger prognosen på en uppskattning | – |
| Non-moving, Obsolete, Zero demand | Troligen nollprognos. Inte kontrollerat i guiden | – |

- Med glidande medelvärde sjunker prognosen för varje nollperiod. Boylan-Syntetos räknar storlek och intervall var för
  sig, så en följd nollperioder drar inte ner prognosen på samma sätt.
- *Max. periods included in calculation* och *Max. periods included in moving average* sätter hur långt bakåt
  historiken används. Guiden rekommenderar 24/24. Kortare fönster reagerar snabbare men brusar mer.
- För nya artiklar har vi sett ungefär dessa steg: period 1–3 manuellt, 4–5 glidande medelvärde, från period 6 normal
  beräkning. Kontrollera mot *Minimum periods for forecasting* och *New threshold* i kundens uppsättning. *Activation
  date* i Item-filen bestämmer från vilket datum efterfrågan räknas.
- **Följden:** trendparametrarna påverkar bara Fast och Erratic. Om de flesta artiklarna är Slow eller Lumpy ändrar en
  ny trendinställning nästan ingenting. Kontrollera därför fördelningen på efterfrågetyp innan du lovar kunden något.

## Trend

**Trend smoothing factor (α)** styr hur snabbt trendskattningen följer förändringar. Minnet är ungefär 1/α perioder.
Guiden rekommenderar 0,05, alltså ett minne på ca 20 månader, och 0,01–0,20 är typiskt. Det låga värdet är avsiktligt.
Enligt guiden motverkar en låg faktor och en längre initiering (*Periods included in initialization*) den vanliga
fällan att en stark negativ trend drar prognosen mot noll.

**Trenddämpning (trend suppression).** Varje period framåt har en faktor som månadstrenden multipliceras med.
Prognosen för månad *h* blir nivå + (f₁ + f₂ + … + fₕ) × månadstrenden.

- **Manuell** (*Enable manual trend suppression* = Yes): faktorerna f₁–f₁₃ anges en per period och används som de
  står. Guiden beskriver dämpningen som kumulativ, men i en kundmiljö (NES 26.20) var steget mellan två månaders
  prognos delat med trenden exakt periodens faktor, inte produkten av faktorerna dittills.
- **Automatisk** (*Automatic trend suppression factor* s): samma faktor varje period, så period *k* får sᵏ. Guiden
  rekommenderar 0,95, och 0,8–0,9 är typiskt. Den här varianten har vi inte kontrollerat mot prognoser.

När *Enable manual trend suppression* sätts till No blir fältet för automatisk faktor redigerbart. De manuella
faktorerna ligger kvar i uppsättningen men används inte.

Knappen *Trend suppression graph* visar kurvan för de 13 närmaste perioderna. Två exempel visar skillnaden:

| Dämpning | Faktor per månad | Tillskott från trenden |
| --- | --- | --- |
| Manuell 0,8 / 0,6 / 0,4 / 0,2 / 0,1 / 0 … | 0,8 · 0,6 · 0,4 · 0,2 · 0,1 · 0 | Planar ut efter 5 månader på nivå + 2,1 × månadstrenden |
| Automatisk 0,95 | 0,95 · 0,90 · 0,86 · … | Månad 12 ligger på nivå + ~8,7 × månadstrenden (taket är 19×) |

Med branta manuella faktorer syns trenden alltså knappt i F12 eller i beställningspunkten. Det är en vanlig
förklaring när kunden säger att trenden "aldrig fungerat". Summan av de manuella faktorerna är taket för hur många
månaders trend prognosen kan få.

**Trendlarm:** *Large positive/negative trend alert limit factor* (%). Guiden rekommenderar 30 % och 20–40 % är
typiskt. En låg gräns, t.ex. 15 %, fyller larmlistan med brus (se eazystock-larm).

### När kunden säger att trenden inte fungerar

1. Fråga vad kunden förväntar sig, och be om 2–3 exempelartiklar. Menar de att prognosen inte följer en ökning år
   mot år, eller något annat?
2. Kontrollera efterfrågetypen på exemplen. Bara Fast och Erratic har trend.
3. Kontrollera vilken uppsättning artiklarna faktiskt använder (se ovan). Läs trend smoothing factor, dämpningen och
   *EOD smoothing factor* i den, och räkna fram tillskottet från trenden enligt tabellen ovan. Kontrollera gärna mot
   en artikel: steget mellan två månaders prognos delat med trenden ska vara periodens faktor.
4. Har artiklarna säsongsprofil räknas trenden troligen på säsongsrensad efterfrågan. Det är inte verifierat.
5. Föreslå en ändring och testa den enligt *Testa en parameterändring* nedan.

I en kundmiljö där kunden undrade varför det inte blev några trender var det fyra saker tillsammans:

- Bara hälften av de lagerförda artiklarna var Fast eller Erratic. Resten kan inte få trend.
- *Trend smoothing factor* 0,05 gav små trender. För nio av tio artiklar var trenden under 2 % av månadsnivån, och
  ingen nådde gränsen för trendlarm.
- Den manuella dämpningen 0,8 / 0,6 / 0,4 / 0,2 / 0,1 / 0 stoppade trenden efter fem månader, med högst 2,1 månaders
  trend som tillskott.
- *EOD smoothing factor* 0,10 gjorde att nivån släpade efter en snabb ökning.

Artiklar som hade dubblat sin efterfrågan på ett år fick därför en F12 under det senaste årets utfall.

## Säsong

Säsongsprofilen fördelar prognosen på årets perioder. Det finns tre slags profiler:

- **Individuell (beräknad):** ES räknar den per artikel ur historiken. Den sätts på automatiskt bara om den klarar
  gränserna under *Automatic application*: autokorrelation, amplitud, brus och fitness. Guiden föreslår t.ex.
  autokorrelation 58 % för månadsperioder och amplitud 30 %. Profilen räknas om när *Profile lifetime* har gått ut.
  I ett fall vi utrett var kravet en autokorrelation på minst 50 %, och profilerna räknades om var 30:e dag.
- **Grupp:** en gemensam profil för en grupp artiklar. Den kan sättas på artiklar som saknar en bra egen profil.
- **Manuell:** en fast profil som användaren lägger in.

Inställningarna finns på fliken *Seasonality*, och profilerna i *Demand & forecast → Seasonal profiles*. Måtten
förklaras på guidesidan `concepts/seasonality_measures`.

**Kundanpassning: gruppprofiler per fritextfält.** Hos minst en kund har Syncron byggt en anpassning, alltså inte
standard. Den skapar en gruppsäsongsprofil per värde i ett av Item-filens fritextfält, t.ex. *Free text 8*
med produktkategori. Så fungerar den:

- **Medlemmar** som bygger upp profilen måste ha samma fritextvärde, vara giltiga för beräkning, inte vara markerade
  för borttag eller ersatta, ha en beräknad individuell profil och ha minst 12 plock totalt.
- **Gruppprofilen sätts på** artiklar med samma värde som saknar individuell eller manuell profil, eller som har en
  individuell profil med för låg korrelation.
- **Ett värde utan kvalificerade medlemmar får ingen gruppprofil.** Då får artiklarna ingen säsong alls, om de inte
  har en egen profil. Det drabbar oftast små kategorier och paketartiklar som säljs sällan.
- Profilerna räknas om löpande. De är **inte fasta**. Vill kunden ha fasta profiler är manuella profiler rätt verktyg.
- Om grupperna fungerar ser du i ES: profilerna skrivs om av användaren SYSTEM, och nya grupper dyker upp över tid.
  Jämför listan med fritextvärdena i Item-filen för att hitta värden som saknar profil.

## Outliers och engångsefterfrågan

ES letar efter avvikande efterfrågan på två nivåer, i enskilda transaktioner och i hela perioder. Inställningarna
finns under *Demand analysis › Demand Outliers*:

- *Enable outlier evaluation* styr vad ES gör: Off, Apply overrides, Calculate, Calculate and apply eller Calculate and
  apply only overrides. Med bara *Calculate* hittas outliers men prognosen påverkas inte.
- Gränserna bygger på kvartiler (*IQR factor*, *Quartile threshold factor*). Det krävs ett minsta antal positiva
  transaktioner, och transaktionerna analyseras ett visst antal dagar bakåt.
- *Step change*: många outliers åt samma håll i följd tolkas som en ny nivå, inte som avvikelser.

En användare kan också markera en period manuellt så att den inte används. Känd engångsefterfrågan, t.ex. en
projektorder, undantas hellre redan i källan: *Use for forecasting* = `N` i Transactional Demand-filen (se
eazystock-integration). Då påverkar den inte prognosen, men den räknas fortfarande i servicegraden om man vill det.

**I Go** går det att ta med eller utesluta enskilda transaktioner (RN 25.14, 26.3). Öppna *Item details*, klicka på
en cell i raden Picks i rutan *Demand and forecast*, så öppnas *Picks details*. Där visas total efterfrågan och den
efterfrågan som används i prognosen. I kolumnen *Outlier* kan man ta med eller utesluta en transaktion eller lägga
till en manuell outlier. Ändringen gäller först när artikeln räknas om. Transaktioner som integrationen redan
uteslutit (*Use for forecasting* = `N`) är låsta. Det skriver i kundens data, så gör det bara med ok. I grafen i
*Demand and forecast* har outlierperioder en egen färg. Klickar man på en cell i raden Demand skapar man en forecast
adjustment, så klicka inte där för att titta.

**I Classic** finns samma uppgifter i Worksheet, i tabellen med efterfrågan per period. En utesluten period har en ikon
med förklaringen, t.ex. *Demand is excluded from calculations due to a reason: Abnormal demand – outlier*. I cellen
Demand finns också valet *Exclude this demand from calculations*, som utesluter perioden. Även det skriver och kräver
ok.

### Månadsrutin: gå igenom outliers

Gå igenom outliers i början av varje månad, efter den första beräkningen i den nya månaden. Då har ES just stängt och
bedömt förra månaden, och det du bestämmer hinner påverka orderförslagen under resten av månaden. En outlier som
ingen tittar på kan annars antingen hålla nere prognosen när efterfrågan verkligen har ökat, eller dra upp den efter
en engångsorder.

1. **Lista artiklarna.** Snabbast är Go: rutan *Alerts* på Home har knappen *Last demand outlier*, som öppnar Items
   med de artiklar där förra månaden blev outlier. Alla fyra larmtyperna finns i *Items → Item alerts* i Classic:
   välj det senaste beräkningsdatumet och *Latest demand period is an outlier*, *Demand outlier flagged*, *Demand
   outlier unflagged* och *Latest demand period is manually flagged as an outlier*. Börja med de artiklar som betyder mest, t.ex. Fast och Erratic med högt
   årsvärde. Hur man filtrerar och räknar står i eazystock-larm.
2. **Titta på historiken.** Öppna artikeln, i Go *Item details* och i Classic Worksheet. Jämför den flaggade perioden
   med de senaste 12–24 månaderna. Öppna *Picks details* för perioden och se vilka transaktioner som gav toppen.
3. **Ta reda på orsaken.** Typiska orsaker är en stor engångsorder, ett projekt, en kampanj, en ny eller tappad kund,
   eller fel i datat, t.ex. en felregistrerad kvantitet eller en intern flytt som räknats som försäljning.
4. **Bestäm vad som ska gälla:**

   | Situation | Gör så här |
   | --- | --- |
   | Engångsefterfrågan som ES har flaggat | Ingenting. ES räknar redan inte med perioden, och prognosen är oförändrad |
   | Engångsefterfrågan som ES inte har flaggat | Uteslut transaktionen i *Picks details* eller perioden i Worksheet. Be kunden markera sådana order med *Use for forecasting* = `N` i affärssystemet framöver |
   | Bestående förändring, t.ex. en ny kund, som ES har flaggat | Ta med perioden igen, eller lägg en forecast adjustment så att prognosen följer med direkt. Flera outliers åt samma håll i följd tolkar ES själv som en ny nivå (*Step change*) |
   | Fel i datat | Rätta i källan och uteslut perioden tills rättelsen har kommit in |
   | ES har tagit bort en flagga | Kontrollera att perioden ska räknas med. Gör ingenting om den ska det |
   | Manuellt flaggad period | Kontrollera att skälet fortfarande gäller. Ta med perioden igen om det inte gör det |

5. **Kontrollera resultatet.** Räkna om artikeln (se *Räkna om en enskild artikel*) eller vänta på nattberäkningen,
   och läs prognosen och orderförslaget igen.
6. **Skriv ner beslutet**, t.ex. i *Notes* i Go:s *Item details*, så att nästa genomgång inte gör om samma bedömning.

Steg 4 och 6 skriver i kundens data. Gör dem bara med användarens ok.

## Statistisk, slutlig och effektiv prognos

- **Statistisk prognos:** det modellen räknar fram ur historiken.
- **Slutlig prognos (final forecast):** en viktad blandning av statistisk, kausal och aggregerad prognos. Vikterna
  sätts på fliken *Final forecast* eller *Effective forecast*. Med vikten 0 för kausal och aggregerad är den slutliga
  prognosen lika med den statistiska.
- **Effektiv prognos:** prognosen som påfyllnaden använder, efter forecast adjustments och överstyrningar.

Ser den effektiva prognosen konstig ut men inte den statistiska, leta efter justeringar.

## Forecast adjustments

Forecast adjustments är kända avvikelser framåt, t.ex. kampanjer eller aviserade storordrar. De läggs i *Demand &
forecast → Forecast adjustments* eller skickas som fil från affärssystemet (Forecast Adjustment). Fallgroparna med filen
står i eazystock-integration. Additions och reservations i filen läggs alltid till som nya rader. Det finns fyra sorter:

| Sort | Effekt |
| --- | --- |
| Addition (value) | Lägger till eller drar av ett antal |
| Addition (percent) | Lägger till eller drar av en procent av prognosen |
| Reservation (`RES`) | Golvnivå: prognosen blir minst så hög |
| Override | Ersätter prognosen |

Flera justeringar i samma period räknas så här enligt guiden:

1. Alla procentsatser räknas på grundprognosen, sedan läggs alla antal till.
2. En override ersätter resultatet, och additionerna ignoreras.
3. En reservation vinner om den är högre. Flera reservationer summeras.

Flaggan *Exclude from forecasting* gör att periodens faktiska efterfrågan inte används i prognosen när perioden har
passerat, så att kampanjen inte driver upp prognosen efteråt. Forecast adjustments gäller direkt, medan item overrides
gäller först efter nästa beräkning. Framtida justeringar ger larmet *Future forecast adjustment*.

Justeringar från filintegrationen kan driva prognosen långt över efterfrågan, även på artiklar som klassas som
Obsolete. För att hitta dem i hela lagret: läs alla sidor i *Forecast adjustments* med `las-justeringar.js` i
eazystock-parameteranalys (receptet *Prognosjusteringar som driver prognosen*). Töm *To date* före *Search*, eftersom
det kan vara förifyllt med dagens datum och då dölja framtida justeringar. En *Override* kan också sänka prognosen,
ofta till 0. Skriptet flaggar det som `sankt`.

I Go kan justeringar göras direkt i *Item details* (knappen *Adjust forecast* och månadscellerna) (RN 26.4).
Negativa justeringar kan också läggas på många artiklar på en gång: *Items → Change view → Demand and forecast*,
med ett filter. Har artiklarna redan justeringar väljer man om de ska behållas eller skrivas över (RN 25.16).

## Testa en parameterändring

En ändring i en uppsättning slår på alla artiklar som använder den vid nästa beräkning. Gör så här:

1. Läs av och spara nuvarande värden i uppsättningen.
2. Skapa en testuppsättning (t.ex. `<uppsättning>_test`) med *Quick add* och *Copy parameters from*, och ändra bara
   där. Allt som sparar i ES kräver användarens uttryckliga ok, se eazystock-webb.
3. Koppla testuppsättningen till några representativa exempelartiklar: olika efterfrågetyper, med och utan säsong.
   Det görs med en regel under *Parameter set selection rules* → *Forecasting* i Warehouse configuration, om kundens
   regelvillkor kan peka ut artiklarna. Regeln sparas direkt, så den kräver också ok.
4. Räkna om exempelartiklarna en och en (se nedan), eller låt nattberäkningen gå. Jämför sedan F12, månadsprognosen
   1–12 och antalet larm före och efter.
5. Skriv ner resultatet och ändra i standarduppsättningen först när kunden sagt ok. Ta bort testregeln efteråt.

### Räkna om en enskild artikel

ES kan räkna om en artikel direkt, i stället för att vänta på nattberäkningen. Det är det snabbaste sättet att se vad
en parameterändring, en ny regel, en forecast adjustment eller en ändrad outlierflagga gör med just den artikeln.

- **Classic:** knappen *Single item processing* i Worksheet.
- **Go:** ikonen sync (*Recalculate this item*) i sidhuvudet i *Item details*.

Funktionen ingår inte alltid. Saknas knappen, be ES support att aktivera den. De slår på den per kund, och sedan syns
den för alla användare. Omberäkningen ändrar artikelns prognos, parametrar och orderförslag i produktion, precis som
nattberäkningen, så den kräver ok. Bakom kulisserna skapar ES en tillfällig data owner som ett schemalagt jobb tar bort
senare (RN 25.14).

Så går det till i Classic (NES 26.20): klicka *Single item processing*, låt *Run in background* vara av och klicka
*OK*. Sidan visar *Working...* i 10–20 sekunder och dialogen stängs. Worksheet visar fortfarande de gamla värdena, så
klicka *Search* igen för att se resultatet. *Last proces. date* ändras inte av en enskild omräkning, så använd inte
datumet för att se om den gått. Jämför prognosen i stället.

Räkna om en artikel i taget och läs av före och efter: efterfrågetyp, prognosmetod, nivå, trend, F12, buffer stock och
orderförslag. Omberäkningen gäller bara den artikeln. Andra artiklar som använder samma uppsättning räknas om först i
nattberäkningen.

## Vanliga frågor

- **"Prognosen är för hög efter en stor order":** troligen en outlier eller engångsefterfrågan. Kontrollera om
  outlierhanteringen är på, och undanta ordern med *Use for forecasting* = `N`.
- **"Prognosen sjunker mot noll":** för Slow och Lumpy kan glidande medelvärde vara orsaken, och Boylan-Syntetos
  hjälper. För Fast och Erratic kan det vara en negativ trend, och då hjälper en lägre trend smoothing factor och
  längre initiering.
- **"Säsongen slår inte igenom":** kontrollera om artikeln har en profil och vilken sort. Har den ingen individuell
  profil som klarar gränserna, och ingen grupp att ärva från, får den ingen säsong.
- **"Ny artikel har noll i prognos":** kontrollera *Activation date* och om den manuella startprognosen är satt.
- **"Trenden fungerar inte":** se *När kunden säger att trenden inte fungerar* ovan.

## Rapportera brister

Saknar skillen något, har den fel, eller beter sig ES inte som skillen beskriver, skapa en issue i `PolrSE/eazystock-skills` med
`gh api repos/PolrSE/eazystock-skills/issues` (REST). Leta dubbletter bland öppna och stängda issues först. Skriv på
svenska vad som hände, ES-version, webbläsare, vad som fungerade i stället och ett förslag. Inga kunddata. Går det
inte att skapa issuen, ge användaren texten. Detaljerna står i eazystock-webb, *Rapportera brister*.
