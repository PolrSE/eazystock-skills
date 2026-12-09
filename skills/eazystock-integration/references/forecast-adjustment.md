# Prognosjusteringar som fil (Forecast Adjustment)

Prognosjusteringar kan läggas för hand i ES eller skickas som fil från affärssystemet. Filen skickas när det finns
något att justera för, inte dagligen, t.ex. kända projekt eller en kampanj som ES inte kan förutse. Hur justeringarna
syns och används i ES står i eazystock-prognos. Fältlistan finns i ES filspec, som man begär av ES support.

## Typerna

- **Override** ersätter systemprognosen för perioden. Det finns en per artikel och period.
- **Addition** läggs ovanpå systemprognosen och kan vara negativ. Den kan anges i antal eller i procent av
  systemprognosen. Flera additions summeras.
- **Reservation** är en golvnivå. Är systemprognosen lägre än summan av reservationerna gäller summan, annars gäller
  systemprognosen.

## Det som brukar ställa till det

- **Additions och reservations läggs alltid in som nya rader.** Skickas samma rad två gånger blir justeringen dubbel.
  Ska justeringarna ersättas måste exporten först ta bort de gamla med en raderingsrad för artikel, period och typ.
  En sådan rad tar bort alla justeringar av den typen för perioden. Lägg raderingarna i en egen fil som laddas före
  de nya raderna, eller fråga ES support om ordningen inom en fil.
- **Full i filnamnet gör ingenting** för den här filen. Justeringar som saknas i filen ligger kvar i ES.
- Justeringar kan bara läggas på aktuell period och framåt.

## Kontrollera vid orimliga justeringar

Justeringar från filen syns i *Demand & forecast → Forecast adjustments* med *Source* = *File interface*. I ett utrett
fall låg justeringar på hundratals eller miljontals enheter per månad på artiklar med en systemprognos nära 0. De drev
upp order level och gav överlager (eazystock-parameteranalys, receptet *Prognosjusteringar som driver prognosen*).
Kontrollera då:

- **Enheten.** Värdet ska vara i samma enhet som ES planerar i. Räknar affärssystemet om enheter till ES (t.ex. meter
  mot styck), måste samma faktor gälla i den här filen. Storleksordningar som inte stämmer, och en efterfrågan som är
  mycket lägre än antalet plock, tydde på ett enhetsfel i det utredda fallet. Se [jeeves.md](jeeves.md),
  *Enhetsomräkning*.
- **Dubbla rader.** Se ovan.
- **Källan.** Rätta i affärssystemet eller i exporten. En justering som tas bort i ES kommer tillbaka med nästa fil
  om källan inte ändras.

Källa: Polrs erfarenhet från kundfall och ES användarguide.
