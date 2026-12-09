# Risk of run-out

Rapporten visar artiklar som riskerar att ta slut innan nästa leverans hinner fram, och hur stor bristen blir. Den
passar för en daglig genomgång: vilka artiklar behöver en order nu, en större order eller en snabbare leverans.

Classic har filter för att avgränsa listan. Go har bara en enklare lista. Vill användaren filtrera på det som är på väg
in, på hur länge bristen varar eller på bristens värde, använd Classic.

## Var den finns

- **Classic:** *Reports → Stock analysis → Risk of run-out*, `/views/riskofrunout/riskofrunout.xhtml`. Guidesidorna är
  `screens/risk_of_run_out` och `concepts/risk_of_run_out_calculation` (läs dem med `las-guide.js`).
- **Go:** rutan *Risk of run-out* på Home visar antal artiklar och bristvärde. Knappen (`ror-tile-report-button`)
  öppnar Items med kolumnuppsättningen *Risk of run-out (built-in)* och filtret *Alerts = Risk of run-out*, sorterad på
  största brist.

## Så räknar ES

ES räknar risken vid varje beräkning. Räkningen börjar i dag med aktuellt lagersaldo och går fram över hela
ledtiden. Prognosen drar ned lagret och inkommande inköpsorder fyller på. Om lagret beräknas gå under en tröskel räknas
det som brist. Tröskeln är en andel av säkerhetslagret och sätts per lager med *Run-out level buffer stock factor* i
Warehouse configuration. Kolumnen *ROR threshold* visar den. Standard är 0, alltså att lagret tar slut helt.

| Kolumn | Betyder |
| --- | --- |
| Largest shortfall, Largest shortfall val. | Största bristen i antal och värde. Det är vad som behövs för att undvika den. |
| Tot. shortfall, Tot. shortfall val. | Alla brister under ledtiden tillsammans. Finns i kolumnvalet. |
| Max. RO time | Den längsta bristperioden, i dagar. |
| Tot. RO time | Alla bristperioder tillsammans, i dagar. |
| RO days until order arrival | Bristdagar innan nästa lagda order kommer. |
| Cover. | Dagar till första bristen. |
| Total until delivery | Känd efterfrågan (kundorder med framtida leveransdatum) fram till första möjliga leverans. |
| Until largest shortfall | Känd efterfrågan fram till största bristen. `-` betyder att känd efterfrågan är avstängd i replenishment-uppsättningen. |
| On order | Status för artikelns orderförslag: Pending, Confirmed, Exported eller No order. |
| Stk. due | Det som är på väg in: i transit, under inlagring och öppna inköpsorder. Hovra för fördelningen. |

Ovanför tabellen står *Total number of rows* och *Total shortage value*. Totalen gäller alla rader i sökresultatet,
inte bara dem som syns.

## Filtren i Classic

Utöver de vanliga filtren (Warehouse, Supplier class, Supplier, Item, Item group 1 och 2, Buyer code, Stocked och
Demand type) finns:

| Filter | Gör |
| --- | --- |
| Minimum total shortfall value | Bara artiklar där bristens värde är över beloppet, i profilens valuta. |
| Longest run-out time | Jämför längsta bristperioden med ett antal dagar. Operatorerna är ≥, ≤, \|≥\| och \|≤\|. Guiden förklarar inte de två sista. |
| Sales since | Bara artiklar med efterfrågan efter datumet. |

Under *Advanced search*:

| Filter | Gör |
| --- | --- |
| Item type | Normal, Hazardous eller Replaced. |
| Active critical stock list | Artiklar som ligger, eller inte ligger, i en aktiv critical stock list. |
| Stock due with replaced | Jämför det som är på väg in med största bristen: = 0, > 0, < largest shortfall eller ≥ largest shortfall. Väljer man flera visas artiklar som uppfyller något av dem. |

Vanliga frågor och vilka filter som svarar på dem. Tolkningarna är våra egna och står inte i guiden:

| Fråga | Filter |
| --- | --- |
| Vad tar slut utan att något är beställt? | Stock due with replaced = 0 |
| Var räcker det beställda inte? | Stock due with replaced < largest shortfall. Ordern behöver bli större. |
| Var räcker det beställda men kommer för sent? | Stock due with replaced ≥ largest shortfall. Se *RO days until order arrival*. Ordern behöver komma tidigare. |
| Vilka brister är långa? | Longest run-out time ≥ antal dagar. Det tar bort korta glapp. |
| Vilka brister kostar mest? | Minimum total shortfall value, eller sortera på *Largest shortfall val.* |

## Knappar som skriver

- **Add manual orders** skapar manuella orderförslag (status Draft) för de markerade raderna, med antalet i *Man. OQ*.
  Kräver ok.
- Klick på statusen i *On order* öppnar *Order details*, där ordern kan ändras. Läs bara.
- **Export** laddar ner en fil. Kräver ok.

## Go jämfört med Classic

Go:s lista har kolumnerna Item code, Alerts, Warehouse, Unit cost, Supplier, Lead time, Order status, Stock balance,
Total stock due, största brist i antal och värde och längsta bristtid (`riskOfRunOut.maxQuantity`,
`riskOfRunOut.maxQuantityValueCalc`, `riskOfRunOut.maxRunOutDays`).

Filterpanelen har Warehouse, Default supplier name, Item code, Description, Buyer code, Stocked, Alerts, Bill of
materials, Excess stock value, Picks class, Replaced items, Refill orders on hold och kundens fritextfält. **Det finns
inga filter på det som är på väg in, på bristtid eller på bristvärde** (NES 26.20). Listan går att sortera, och förvalet
sorterar på största brist. Sortering på bristtid är inte testad.

Go kommer ihåg den senaste sökningen i Items under webbläsarfliken. Rutan på Home kan därför öppna listan med en gammal
sökfras. Om antalet rader inte stämmer med rutan, töm sökfältet.
