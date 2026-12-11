# Rutiner per larmtyp

Den här filen beskriver vad varje larm betyder, hur man tolkar det och vad man gör. Betydelsen kommer från guidesidan
*Alerts* (`concepts/alerts`). Tolkningen och åtgärderna är våra egna råd, utom där guiden själv anger en åtgärd. Id och
grupp för varje larm står i [larmtyper.md](larmtyper.md).

Allt som ändrar något i ES, som att utesluta en period, lägga en forecast adjustment, räkna om en artikel eller ändra en
tröskel, kräver användarens ok.

## Rytm

Alla larm behöver inte läsas varje dag. Ett förslag:

| När | Larm |
| --- | --- |
| När orderförslagen gås igenom, dagligen eller veckovis | Demand to date exceeds the forecast, Orders for non-moving products, Dynamic lead time, Service level alert, Item is on last time buy and has no LTB orders, Planned event is close to preferred delivery |
| I början av månaden, efter den första beräkningen | Outlierlarmen, Latest demand period has a zero/negative value, Latest demand period has a flagged forecast adjustment, trendlarmen, Demand type change, New product initialization, Insufficient history to process, Future forecast adjustment, Stock for non-moving products |
| Efter ändringar i integrationen eller uppsättningen, och annars en gång i månaden | Cykler, ogiltiga överstyrningar och bulkkvantiteter, max stock, standardavvikelse, Applied individual seasonal profile not compliant, gruppen Configuration och gruppen Rotables |

Börja varje genomgång med de artiklar som betyder mest, t.ex. högt årsvärde eller klass A. Hur man filtrerar och
räknar larm står i [SKILL.md](../SKILL.md).

Några larm är bara information om något ES har gjort: *Demand outlier flagged* och *unflagged*, *New product
initialization*, *Latest demand period has a flagged forecast adjustment* och standardavvikelselarmen. De behöver en
kontroll men sällan en åtgärd.

## Forecast

### Demand to date exceeds the forecast

- **Betyder:** efterfrågan hittills i perioden ligger mer än tröskeln över prognosens andel hittills. Regeln och ett
  räkneexempel står i SKILL.md.
- **Tolka:** tidigt i månaden, och för artiklar med liten prognos och ojämn efterfrågan, räcker en enda order. Se efter
  om det är en stor order från en kund eller en bred ökning från många kunder.
- **Gör:**
  1. Kontrollera om artikeln riskerar att ta slut före nästa leverans, t.ex. i rapporten *Risk of run-out*. Behövs
     det, lägg en extra order.
  2. Är det en engångsorder behöver prognosen inte ändras. Uteslut den hellre när perioden stängs (månadsrutinen för
     outliers i eazystock-prognos), eller låt kunden markera den med *Use for forecasting* = `N`.
  3. Är det en bestående ökning, lägg en forecast adjustment eller låt ES fånga den när perioden stängs.
  4. Brusar larmet, höj tröskeln (se SKILL.md).

### Large positive trend och Large negative trend

- **Betyder:** trenden, i procent av prognosnivån, är större än gränsen *Large positive/negative trend alert limit
  factor*. Prognosnivån är kolumnen *Est. of dmd.* i Item alerts. Den finns inte i `/api/es/items/entries/`, och
  trend / (forecastForNextYear / 12) ger ett annat tal: med trenddämpning är F12/12 lägre än nivån vid negativ trend
  och högre vid positiv. Verifierat i NES 26.20.0: alla negativa trendlarm låg på trend / *Est. of dmd.* ≥ gränsen.
- **Tolka:** larmet är viktigast vid lång ledtid, där trenden hinner få stor effekt på orderförslaget. Se efter om
  trenden bärs av en enda topp eller dal, av säsong som inte fångats eller av en verklig förändring.
- **Gör:**
  - En enda topp eller dal: uteslut perioden (månadsrutinen för outliers).
  - Säsong: kontrollera säsongsprofilen (eazystock-prognos, *Säsong*).
  - Verklig förändring: låt trenden vara och kontrollera dämpningen (eazystock-prognos, *Trend*).
  - Många larm som inte går att agera på: höj gränsen. Guiden rekommenderar 30 %.

### Demand type change (fyra typer)

- **Betyder:** artikeln har bytt efterfrågetyp: från intermittent (Slow, Lumpy) till normal (Fast, Erratic), tillbaka,
  eller till eller från Obsolete och Non-moving. Larmen står inte i guiden.
- **Tolka:** bytet ändrar prognosmetoden och därmed orderförslaget. Byte till Obsolete eller Non-moving betyder att
  efterfrågan har upphört. Byte därifrån betyder att den har kommit tillbaka.
- **Gör:**
  - Titta på artiklar med högt värde och kontrollera att den nya prognosen är rimlig.
  - Till Obsolete eller Non-moving: kontrollera saldo och öppna order, och se *Stock for non-moving products* nedan.
  - Från Obsolete eller Non-moving: kontrollera att artikeln ska lagerföras igen.
  - Många byten varje dag tyder på att trösklarna för efterfrågetyp ligger nära kundens typiska efterfrågan (se
    SKILL.md).

### Outlierlarmen

Gäller *Latest demand period is an outlier*, *Demand outlier flagged*, *Demand outlier unflagged* och *Latest demand
period is manually flagged as an outlier*.

- **Betyder:** ES har klassat en period som avvikande och räknar inte med den (*flagged*), har ändrat sig
  (*unflagged*), eller så har en användare uteslutit den senaste perioden.
- **Gör:** följ månadsrutinen för outliers i eazystock-prognos. Kort sagt: en engångsorder som ES har flaggat behöver
  ingen åtgärd. En bestående förändring som ES har flaggat ska tas med igen eller mötas med en forecast adjustment.

### Latest demand period has a zero value

- **Betyder:** förra perioden var noll. Larmet gäller inte Slow, Lumpy, Obsolete och Non-moving.
- **Tolka:** det kan vara slumpen. Det kan också bero på att artikeln var slut i lager, att den har ersatts av en
  annan, eller att efterfrågan håller på att bli intermittent.
- **Gör:**
  - Kontrollera saldot under perioden. Bygger kundens efterfrågan på leveranser och inte på order, kan en nolla bero
    på brist. Uteslut då perioden, så att prognosen inte sjunker av fel skäl.
  - Kontrollera om artikeln har ersatts.
  - Flera nollor i följd: räkna med att artikeln blir Slow eller Lumpy.

### Latest demand period has a negative value

- **Betyder:** fler returer än försäljning i förra perioden.
- **Tolka:** ofta en stor retur eller en kreditering av en order från en tidigare period. Då blir båda perioderna fel.
- **Gör:** kontrollera transaktionerna i *Picks details* (Go). Uteslut perioden om den drar ner prognosen. Fundera med
  kunden på om returer alls ska påverka prognosen. Det styrs i integrationen.

### Latest demand period has a flagged forecast adjustment

- **Betyder:** förra perioden hade en forecast adjustment, så efterfrågan väntades vara ojämn.
- **Gör:** jämför utfallet med justeringen, t.ex. efter en kampanj. Var justeringen fel, rätta kommande justeringar av
  samma slag.

### Future forecast adjustment

- **Betyder:** det finns forecast adjustments för kommande perioder.
- **Gör:** kontrollera att de fortfarande gäller, t.ex. att kampanjen inte har ställts in eller flyttats. Ta bort
  eller ändra dem som inte gäller.

### Applied individual seasonal profile not compliant

- **Betyder:** artikeln använder en individuell säsongsprofil som inte klarar gränserna för automatisk tillämpning
  (autokorrelation, amplitud, brus eller fitness).
- **Tolka:** profilen har lagts på manuellt, eller så har efterfrågan ändrats sedan dess.
- **Gör:** kontrollera att säsongsmönstret fortfarande finns. Ta bort profilen eller använd en gruppprofil om det inte
  gör det (eazystock-prognos, *Säsong*).

### Insufficient history to process

- **Betyder:** ES försökte initiera prognosen, men artikeln har för få giltiga perioder. Den klassas som *Insufficient
  history*.
- **Gör:** kontrollera att artikeln har en rimlig manuell prognos eller annan styrning. Borde historiken finnas,
  kontrollera integrationen: saknas transaktioner, eller är aktiveringsdatumet fel?

### New product initialization och Uninitialized product initialization

- **Betyder:** en ny artikel har nu tillräckligt med historik, och ES har räknat den första statistiska prognosen.
  *Uninitialized product initialization* står inte i guiden. Troligen gäller den en artikel som inte var initierad men
  inte heller klassad som ny.
- **Gör:** jämför den nya prognosen med den manuella som gällde innan. Ett stort hopp ändrar orderförslaget direkt.

### Maximum constrained standard deviation och Minimum constrained standard deviation

- **Betyder:** den beräknade standardavvikelsen låg över taket eller under golvet och har begränsats. Max gäller
  alltid Erratic. Gränserna står i tabellen *Standard deviation limit factors*.
- **Gör:** oftast ingenting, för larmet är information. Ger det konstig buffer stock för många artiklar, pröva andra
  gränser i en testuppsättning (eazystock-prognos, *Testa en parameterändring*).

## Replenishment

### Service level alert

- **Betyder:** står inte i guiden. Äldre utbildningsmaterial beskriver ett larm för artiklar som mäter servicegrad
  med restorder: restorder under de senaste perioderna jämförs med efterfrågan, och larmet kommer när servicegraden
  passerar gränsen. Läs systemkommentaren på raden.
- **Gör:** kontrollera leveranserna från leverantören, prognosen och om orderförslagen har följts.

### Dynamic lead time

- **Betyder:** den uppmätta medelledtiden skiljer sig mycket från systemets ledtid. ES support slår på larmet, för vissa
  leverantörer eller för alla, och administratören sätter tröskeln.
- **Tolka:** leverantören levererar systematiskt senare eller tidigare än ledtiden i ES. Det kan också bero på fel
  leveransdatum i inköpsorderfilen.
- **Gör:** jämför den uppmätta ledtiden med systemets. Är skillnaden bestående, ändra ledtiden där den kommer ifrån,
  oftast i affärssystemet. Ta upp förseningar med leverantören.

### Invalid bulk order quantities

- **Betyder:** bulkkvantiteten krockar med andra regler. Är den mindre än multipeln blir varje order en bulkorder. Är
  den större än maxkvantiteten blir det aldrig någon bulkorder.
- **Gör:** rätta bulkkvantitet, multipel eller maxkvantitet där de kommer ifrån, i filen eller i överstyrningen.

### Maximum stock constraint (två varianter)

- **Betyder:** max stock är så snävt att artikeln beställs oftare och servicegraden blir lägre än policyn säger. I den
  allvarligare varianten kan buffer stock bli negativ.
- **Gör:** kontrollera om max stock är avsiktligt, t.ex. för att lagerplatsen är begränsad. Höj max stock eller acceptera
  den lägre servicegraden. Åtgärda varianten med negativ buffer stock först.

### Stock for non-moving products

- **Betyder:** en artikel som är Obsolete eller Non-moving har saldo.
- **Tolka:** saldot är en kandidat för inkurans.
- **Gör:** använd listan som underlag för utförsäljning, retur till leverantör, flytt till ett annat lager eller
  nedskrivning. Kontrollera först om artikeln har en ersättare som kan förbruka saldot.

### Orders for non-moving products

- **Betyder:** det finns en order på en artikel som är Obsolete eller Non-moving.
- **Gör:** ta reda på varför ordern finns, t.ex. en restorder från en kund. Behövs den inte, avbeställ den om det går.

### Override ignored because critical stock list is not overridable

- **Betyder:** en överstyrning av påfyllnadsparametrar på en artikel som står på en critical stock list. Överstyrningen
  har ingen effekt.
- **Gör:** bestäm vad som ska gälla. Ta bort överstyrningen, eller ta bort artikeln från listan.

### Item is on last time buy, and has no LTB orders

- **Betyder:** står inte i guiden. Enligt namnet är artikeln markerad för last time buy men saknar en sådan order.
- **Gör:** lägg last time buy-ordern, eller ta bort markeringen om den inte gäller längre.

### Item has no supplier data och Planned event is close to preferred delivery

- **Betyder:** står inte i guiden. Båda gäller planned events. Läs systemkommentaren.
- **Gör:** i det första fallet, komplettera leverantörsdata för artikeln. I det andra, kontrollera att leveransen hinner
  komma i tid.

### Supply chain has a cycle och BOM structure has a cycle

- **Betyder:** försörjningskedjan mellan lager, eller strukturen i Bill of materials, går i cirkel.
- **Gör:** rätta strukturen där den kommer ifrån. Guiden säger att den måste göras om så att cirkeln försvinner.

### There is no master supplier for the virtual main warehouse item

- **Betyder:** artikeln skulle bli huvudartikel i virtual planning, men dess leverantör saknar master supplier.
- **Gör:** lägg till master supplier för leverantören.

### Item has an invalid supplier override och Item has an invalid workshop override

- **Betyder:** en leverantör har överstyrts av en verkstad, eller tvärtom. En leverantör får bara ersättas av en annan
  leverantör, och en verkstad av en annan verkstad.
- **Gör:** rätta överstyrningen.

## Configuration

Larmen i den här gruppen pekar på fel i filerna eller i uppsättningen, inte på något planeraren kan åtgärda.

- *There is no master supplier for the warehouse:* ett lager som används för redistribution eller virtual planning
  saknar master supplier. Kontrollera filerna eller kontakta ES support.
- *Invalid replacements* och *Replacement chain has a cycle:* rätta ersättningsrelationerna där de kommer ifrån.
- *Target item is out of scope*, *Disallowed a used supplier order reason mapping* och *Extension prohibits creation of
  a required item supplier data:* kontakta ES support. Guiden säger att man ska kontakta Syncron.

## Rotables

Gäller reparerbara artiklar. Larmen pekar oftast på fel i filerna eller i uppsättningen. Kontrollera filerna eller
kontakta ES support.
