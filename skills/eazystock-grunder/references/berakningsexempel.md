# Räknat exempel: från prognos till orderförslag

Exemplet är förenklat, utan trend och säsong. Det visar hur ES tar fram parametrarna för en artikel. Med andra
parameterval räknar ES delvis annorlunda. Exemplet följer best practice.

## Indata

| Parameter | Värde |
| --- | --- |
| F12, prognos kommande 12 månader | 2 400 st |
| Unit cost (styckkostnad) | 250 kr |
| Lead time (ledtid) | 15 dagar |
| MOQ (minsta orderkvantitet) | 240 |
| Multipel | 120 |
| Antal plock per år | 20 → plockklass P7 |
| Efterfrågetyp | Fast |

## Klass och policy

- **VAU** = F12 × unit cost = 2 400 × 250 = **600 000 kr**. Lagerpolicyns gränser ger VAU-klass **A2**.
- **NOOPY** för A2 enligt lagerpolicyn: **8 order per år**.
- **Target service level** för A2/P7 och efterfrågetypen Fast: **95 % IFR**.

## Orderkvantitet

- **OOQ** = F12 / NOOPY = 2 400 / 8 = **300**.
- **COOQ** = OOQ avrundat uppåt till multipel, minst MOQ: ⌈300 / 120⌉ × 120 = **360**.
- **Förväntat NOOPY** = F12 / COOQ = 2 400 / 360 ≈ **6,7** order per år. Inköpsreglerna gör alltså att artikeln
  beställs mer sällan än policyn vill.

## Beställningspunkt

- **Buffer stock** räknas av ES från efterfrågevariationen under ledtiden och servicegradsmålet: **30**.
- **Order level** = BS + F12 × LT / 365 = 30 + 2 400 × 15 / 365 ≈ 30 + 98 = **128**.

## Saldo och orderförslag

| Post | Värde |
| --- | --- |
| Current stock | 20 |
| − Reserved stock | 15 |
| = Stock balance | 5 |
| + Total stock due (öppna IO, in transit) | 120 |
| = Effective stock | 125 |

Effective stock (125) ≤ order level (128) ger ett orderförslag:

- **Orderförslag** = OOQ + (OL − effective stock) = 300 + (128 − 125) = 303, avrundat uppåt till multipel = **360**.

## Övrigt

- **Target stock** = BS + COOQ / 2 = 30 + 180 = **210**. Bara information.
- **Excess threshold** = OL + COOQ = 128 + 360 = **488**, om faktorerna i lagerpolicyn är 1 och 0 och ingen känd
  efterfrågan ligger före första leveransdag. Hela formeln står i SKILL.md.
- **Excess stock** = max(0, stock balance − excess threshold) = **0**.

## Varför NOOPY och inte EOQ

EOQ (Wilson), √(2 × D × S / H), minimerar order- och lagerhållningskostnad. Det kräver korrekta kostnadsdata och tar
ingen hänsyn till risk, t.ex. att en artikel slutar säljas. NOOPY är en policy per VAU-klass. Den är lätt att ändra
centralt och kan snabbt styra ner lagret på riskartiklar. Därför är NOOPY standard i ES. EOQ passar när efterfrågan är
stabil och risken låg.
