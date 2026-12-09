---
name: eazystock-grunder
description: Hur EazyStock (ES, Syncron) fungerar, alltså domänmodellen bakom prognos, lagerpolicy och påfyllnad. Använd när någon frågar hur ES räknar eller vad ett ES-begrepp betyder, t.ex. lagergrupp/lager, VAU- och plockklass, stock holding class, efterfrågetyp, servicegrad (IFR/PFR/CSL) och kedjan av target service levels, buffer stock, order level, NOOPY, OOQ/COOQ, EOQ, effective stock, orderförslag, överlager och excess threshold, item overrides, order reasons, parameteruppsättningar och lagerpolicy. Använd den också när ett orderförslag eller en parameter ser konstig ut och du behöver förstå varför, eller när ES ska förklaras för en kund. Börja här och gå vidare till eazystock-prognos (prognos, trend, säsong), eazystock-larm (Item alerts), eazystock-integration (filer, synkfel), eazystock-webb (läsa i ES-webben) eller eazystock-orderforslag (förklara ett enskilt orderförslag).
---

# EazyStock: grunder

EazyStock (ES) är Syncrons SaaS för lageroptimering. Gränssnittet visar versionen som "NES", t.ex. NES 26.20.0, och
användarguiden heter "Syncron Parts Planning User Guide". Varje kund har en egen miljö på
`https://<miljö>.eazystock.cloud`. ES får data från kundens affärssystem som filer: artiklar, efterfrågehistorik och
öppna inköpsorder. Varje natt räknar ES om prognoser och lagerparametrar per artikel och lager. Sedan lämnar ES
tillbaka parametrar och orderförslag. Planeraren arbetar i webben med orderförslag, larm och prognoser.

Webben har två gränssnitt mot samma data: **Classic** och **Go**, som EazyStock kallar Evolution UI. Det mesta som är
nytt sedan 2025 finns bara i Go, medan konfigurationen finns i Classic (se eazystock-webb). ES bygger på Syncron Parts
Planning och uppgraderades till version 25.2 SR1 i maj 2025 (release notes 25.9).

## Beräkningskedjan

Så här hänger stegen ihop:

```
efterfrågehistorik → prognos → klassning (VAU, plock, efterfrågetyp) → lagerpolicy (servicegrad, NOOPY)
  → buffer stock och order level → jämförelse med effective stock → orderförslag
```

Varje steg har egna parametrar. Ser ett resultat fel ut, gå bakåt i kedjan och leta upp det första steget som
avviker. Oftast är felet tidigare i kedjan än där det märks. Ett för stort orderförslag beror sällan på själva
orderformeln. Vanligare är fel saldo i filen, en prognos som drivits upp av en engångsorder, eller en MOQ som rundar
upp.

## Lagerstruktur

- **Warehouse group** (lagergrupp) innehåller **warehouses** (lager), och lagren innehåller **items** (artiklar).
  Nyckeln i alla filer är lagergrupp + lager + artikelkod. Samma artikelnummer i två lager blir alltså två
  ES-artiklar, var och en med egen prognos och egna parametrar.
- Lager och lagergrupper läggs upp i ES. Filerna kan bara referera lager som redan finns.
- Item-filen har fälten *Item group 1/2* och *Free text 1–10*. De används för gruppering och filtrering och ibland för
  att styra kundanpassningar (se eazystock-prognos om gruppsäsongsprofiler).

## Klassning

ES räknar inte varje artikel för sig fullt ut. Artiklarna delas in i klasser, och samma regler gäller för alla i en
klass eller en kombination av klasser. Gränserna sätts i lagerpolicyn.

- **VAU-klass:** VAU (Value of Annual Usage) = F12 × styckkostnad, där F12 är prognosen för de kommande tolv
  månaderna. VAU-klassen är en klassning efter värde, t.ex. A1–C2.
- **Plockklass** (picks class, t.ex. P0–P8) räknas på antalet plock under historikperioden, oavsett kvantitet. Ett
  plock är en försäljning: 100 st på en orderrad är ett plock, 1 st i dag och 1 st i morgon är två. P0 betyder inga
  plock.
- **Frekvensklass:** andelen perioder med försäljning. **Volymklass** (demand volume class): antal sålda enheter under
  historikperioden. De två kan vara avstängda i installationen.
- **Stock holding class** är en kombination av plock-, VAU-, frekvens- och volymklass.
- **Efterfrågetyp** (demand type) sätts av prognosen. De vanligaste är *Fast* och *Erratic* (normala, säljs ofta) och
  *Slow* och *Lumpy* (intermittenta, säljs sällan). Dessutom finns *New*, *Step change*, *Non-moving*, *Obsolete* och
  *Zero demand*. Hela listan och vad typen styr i prognosen står i eazystock-prognos.

## Lagerpolicy och servicegrad

Lagerpolicyn finns i *Inventory policy → Configuration → Inventory policy configuration* i Classic. Go visar den som en
matris i vyn *Inventory policy*, även för policyer som skapats i Classic (release notes 26.4).

- **Target service level** sätts per kombination av plockklass, VAU-klass, volymklass och efterfrågetyp. Den kan mätas
  som:
  - **IFR** (Item Fill Rate): andelen efterfrågad kvantitet som levereras direkt från lager.
  - **PFR** (Pick Fill Rate): andelen plock (orderrader) som levereras i sin helhet.
  - **CSL** (Cycle Service Level): sannolikheten att inte få brist under en påfyllnadscykel.

  Guiden rekommenderar IFR för alla artiklar, även intermittenta. CSL kan väljas för intermittenta artiklar om
  verksamheten vill det.
- **Kedjan av servicegradsmål.** Målet kan ändras i flera led, och det sista ledet vinner:

  | Nivå | Var den kommer ifrån |
  | --- | --- |
  | Policy target service level | Lagerpolicyn, per klasskombination |
  | Optimal target service level | Resultatet av en policyoptimering. Behöver inte användas |
  | System target service level | Det som gäller efter optimeringen, eller policyn om ingen optimering används |
  | Total system target service level | Efter centrala överstyrningar för grupper av artiklar |
  | Effective target service level | Efter lokala överstyrningar på lagret. Högst prioritet |
  | Expected service level | Räknas fram av ES när parametrar har ändrats manuellt: vad man kan vänta sig |

- **NOOPY** (Number Of Orders Per Year) per VAU-klass. Dyra artiklar beställs ofta i små mängder och billiga sällan i
  stora. NOOPY är standard i ES. **EOQ** (Wilson) går att slå på, men den tar ingen hänsyn till risk som utgående
  artiklar eller osäker efterfrågan. Därför är NOOPY oftast det bättre valet.
- **Överlagergränsen** styrs av faktorer per plockklass (se nedan).

## Parametrarna på en artikel

| Parameter | Betydelse | Formel (förenklad) |
| --- | --- | --- |
| F12 | Prognos kommande 12 månader | – |
| OOQ | Optimal orderkvantitet | F12 / NOOPY |
| COOQ | OOQ efter inköpsregler (MOQ, multipel, max, bulk, pall) | ⌈OOQ / multipel⌉ × multipel, minst MOQ |
| Buffer stock (BS) | Säkerhetslager mot variation under ledtiden, utifrån servicegradsmålet | Räknas av ES |
| Order level (OL) | Beställningspunkt | BS + prognos under ledtiden (F12 × LT/365) |
| Stock balance | Tillgängligt saldo | Current − Reserved, och − Back orders om inställningen säger det |
| Effective stock (EFF) | Saldo efter väntade inleveranser | Stock balance + öppna IO + in transit |
| Orderförslag | Ges när EFF ≤ OL | OOQ + (OL − EFF), avrundat enligt inköpsreglerna |
| Target stock | Medellager över cykeln (bara info) | BS + COOQ / 2 |
| Excess threshold | Gräns för överlager | Med standardfaktorer ungefär OL + OOQ eller COOQ |
| Excess stock | Fysiskt överlager | max(0, Stock balance − Excess threshold) |

- **Back orders:** om restorder dras från saldot styrs av *Use back orders in effective stock calculation* i
  *Replenishment configuration*.
- **Excess threshold** är enligt guiden det största av OL + 1 och (OL × *excess order level factor* + OOQ ×
  *optimum order quantity factor* + ett tillägg för prognos över tid), plus känd efterfrågan fram till första möjliga
  leveransdag. Om OOQ eller COOQ används styrs av *Excess threshold computation OOQ* i Replenishment configuration.
  Faktorerna sätts per plockklass i Inventory policy configuration.
- **Ledtiden** ska vara den normala planeringsledtiden, inte värsta fallet. Den ingår i både order level och buffer
  stock, så en uppräknad ledtid ger mer lager två gånger om. Variationen tas av buffer stock och servicegradsmålet.
- *Max stock* i Item-filen kapar ordern om saldot vid ankomst skulle bli för högt. Är max stock för snävt får man
  larm om att servicegradsmålet inte nås (se eazystock-larm).

Ett räknat exempel steg för steg finns i [references/berakningsexempel.md](references/berakningsexempel.md).
Översättning av ES-termer finns i [references/ordlista.md](references/ordlista.md).

Formlerna är förenklade och följer best practice. Med trend, säsong eller andra parameterval räknar ES delvis
annorlunda. Använd tabellen för att resonera om storleksordningar. Ska du förklara ett exakt värde, läs det i ES.

## Parameteruppsättningar

ES har flera sorters parameteruppsättningar: prognos (*Forecasting configuration*), lagerpolicy (*Inventory policy
configuration*), påfyllnad (*Replenishment configuration*) med flera. Alla fungerar på samma sätt:

- Varje lager har en standarduppsättning av varje sort, i *Warehouse configuration*, fliken General.
- Under *Warehouse configuration → Parameter set selection rules* kan regler ge andra uppsättningar till vissa
  artiklar. Reglerna prövas uppifrån och ned, och den första som stämmer vinner. Påfyllnadsparametrar kan också
  överstyras per leverantör eller artikel.
- När en ny kund sätts upp väljs en *business type*, som ger kundens första uppsättningar. Typerna är Fast, Medium
  och Slow moving, var och en som monthly eller weekly. De ersatte de gamla branschtyperna i 25.19, och befintliga
  kunders konfiguration ändrades inte.
- En ändring i en uppsättning slår på alla artiklar som använder den vid nästa beräkning. Testa därför i en kopia
  (t.ex. `<uppsättning>_test`) på några exempelartiklar först. Jämför resultatet och byt i standarduppsättningen först
  när kunden sagt ok. Hur det går till står i eazystock-prognos.

## Överstyrningar och orderorsaker

**Item overrides** (*Items → Item overrides*) ändrar enskilda parametrar på en artikel. Värdet finns på tre nivåer:
systemets, det centrala (policyvärdet) och det lokala (det effektiva värdet). En överstyrning kan ersätta värdet,
lägga till, sätta ett golv eller tak (i enheter eller dagars täckning) eller ta bort en tidigare överstyrning. Den kan
gälla tills vidare, under en period, återkommande eller tills efterfrågan överstiger en nivå. Överstyrningar gäller
först efter nästa beräkning. De kan också komma som fil (Item Override, se eazystock-integration).

**Order reasons** anger varför en orderrad finns: *Refill* (vanlig påfyllnad), *Manual*, *Custom*, *On-demand*,
*Planned event*, *Redistribution*, *Reverse unserviceable* och *Rush*.

## Funktioner som bara finns i Go

Uppgifterna kommer från EazyStocks release notes (RN) och gäller Go. Flera av dem slås på per miljö, så kontrollera
i kundens ES innan du lovar något.

- **Refill orders on hold** (RN 26.7–26.9). En artikel som sätts on hold får inga nya påfyllnadsorder. On-demand- och
  rush-order skapas fortfarande, och artikeln är fortfarande lagerförd och med i simuleringar och summeringar.
  Befintliga orderrader ligger kvar tills artikeln räknas om. Order fill-up visar en ikon för köpstopp, men artikeln
  kan ändå läggas till. Items har ett filter för artiklar on hold. Release notes säger inte var inställningen görs.
- **Order fill-up** har ett automatiskt läge, där användaren väljer ett kriterium, och ett manuellt läge, där alla
  föreslagna order visas och bekräftas en och en eller alla på en gång. Det manuella läget har filtret *Upcoming
  predicted order date* (RN 25.11, 25.17). Med pallbaserad beställning påslagen kan man ange *Maximum Number of
  Pallets* (RN 26.12).
- **Lagda order:** fliken Open PO i Order lines visar hur många dagar en order är försenad och om den ger överlager
  eller risk för brist. Det hjälper beslutet att tidigarelägga eller skjuta upp ordern. Home har rutan *Delayed
  orders* (RN 25.13, 25.15, 26.4).
- **Stock prediction** simulerar lagret ett år framåt, vecka för vecka. Simuleringen bygger på orderdatum, öppna
  inköpsorder, påfyllnadsparametrar och prognos. Grafen visar beräknade framtida order (*Predicted*), var ledtiden
  slutar, order level och en dynamisk buffer stock. Gränsen för överlager räknas där som OL + COOQ i simuleringen.
  *Long-term stock prediction* visar det summerade lagervärdet framåt för artiklarna i Items. Den är påslagen för
  alla sedan 25.11.
  Artiklar vars unit cost är lika med lagrets standardvärde räknas inte med (RN 25.11, 26.4, 26.10).
- **AI explanations** förklarar ett orderförslag i klartext. Funktionen är experimentell, så kontrollera alltid
  förklaringen mot parametrarna (RN 25.12, 25.13).

## Felsök ett konstigt orderförslag

Gå igenom kedjan i den här ordningen och stanna vid första avvikelsen:

1. **Indata:** saldo, reserverat, restorder, öppna inköpsorder, ledtid, MOQ och multipel. Jämför med affärssystemet.
   Fel här kommer oftast från exporten (se eazystock-integration).
2. **Prognos:** efterfrågetyp, outliers, säsong, trend och forecast adjustments (se eazystock-prognos).
3. **Klass och policy:** VAU- och plockklass, och vilken servicegrad och NOOPY det ger.
4. **Överstyrningar:** item overrides och vilken parameteruppsättning artikeln faktiskt använder.
5. **Buffer stock och order level.**
6. **Inköpsregler:** COOQ, bulk, pall och max stock.

Skriv i svaret vilka värden du har läst i ES och vilka du har räknat fram själv. Ska ett enskilt förslag förklaras
för en slutanvändare, med orderhistorik, prognos och diagram, använd eazystock-orderforslag. Gäller frågan för mycket
lager på många artiklar, och vilka parametrar som borde ändras, använd eazystock-parameteranalys.

## Mer information

- **ES användarguide:** `?`-ikonen i ES öppnar guiden för den vy du står i. Startsidan är `/docs/userguide/`. Den
  kräver inloggning och svarar annars med HTTP 500. Guiden beskriver Syncrons hela produkt, så vissa funktioner finns
  inte hos EazyStock-kunder. Hur man söker och läser i den med skript står i eazystock-webb.
- **Idéportal för önskemål till Syncron:** https://eazystock.featureos.app/ (FeatureOS, kräver inloggning, boardet
  *Evolution*). Nya inlägg modereras innan andra ser dem. Sök efter dubbletter innan du lägger ett nytt förslag.
  Polr har lagt förslaget *MCP server for AI assistants* (2026-12-08).

## Rapportera brister

Saknar skillen något, har den fel, eller beter sig ES inte som skillen beskriver, skapa en issue i `PolrSE/eazystock-skills` med
`gh api repos/PolrSE/eazystock-skills/issues` (REST). Leta dubbletter bland öppna och stängda issues först. Skriv på
svenska vad som hände, ES-version, webbläsare, vad som fungerade i stället och ett förslag. Inga kunddata. Går det
inte att skapa issuen, ge användaren texten. Detaljerna står i eazystock-webb, *Rapportera brister*.
