# Ordlista: ES-termer

ES-gränssnittet är på engelska. Använd de engelska termerna när du hänvisar till en vy eller ett fält, så att
användaren hittar dem i ES.

| ES-term | Svenska | Kommentar |
| --- | --- | --- |
| Activation date | Aktiveringsdatum | Bara efterfrågan från och med detta datum används i prognosen |
| Alert / Item alerts | Larm | Vyn *Items → Item alerts*, se eazystock-larm |
| Back orders | Restorder | Dras från saldot i stock balance |
| Binning stock | Saldo på plockplats | Visas i Go (RN 26.7) |
| Buffer stock (BS) | Buffertlager, säkerhetslager | Skydd mot variation under ledtiden |
| Business type | Verksamhetstyp | Fast, Medium eller Slow moving, monthly eller weekly. Ger en ny kunds första parameteruppsättningar |
| Calculation date | Beräkningsdatum | Datum för den nattliga beräkning som larm och värden kommer från |
| COOQ (Constrained OOQ) | Orderkvantitet efter inköpsregler | MOQ, multipel, max, bulk, pall |
| CSL (Cycle Service Level) | Cykelservicegrad | Sannolikhet att inte få brist under en cykel. Alternativ för intermittenta artiklar |
| Delay | Försening | Dagar som en lagd order är sen, fliken Open PO i Go |
| Demand to date | Efterfrågan hittills i perioden | Grund för larmet *Demand to date exceeds the forecast* |
| Demand type | Efterfrågetyp | Fast, Erratic, Slow, Lumpy, New, Step change, Non-moving, Obsolete, Zero demand |
| Effective forecast | Effektiv prognos | Prognosen som används i påfyllnaden, efter justeringar |
| Effective stock | Effektivt lager | Stock balance + total stock due |
| EOQ | Ekonomisk orderkvantitet (Wilson) | Alternativ till NOOPY |
| Erratic | Ryckig efterfrågan | Säljs ofta men i mycket varierande mängder. Räknas som normal |
| Excess stock / threshold | Överlager / överlagergräns | Threshold ≈ OL + OOQ eller COOQ med standardfaktorer |
| F12 | Prognos 12 månader | |
| Fast | Jämn efterfrågan | Säljs ofta i jämna mängder. Räknas som normal |
| Final forecast | Slutlig prognos | Viktad mix av statistisk, kausal och aggregerad prognos |
| Forecast adjustment | Prognosjustering | T.ex. kampanj, kan komma som fil från ERP |
| IFR (Item Fill Rate) | Kvantitetsservicegrad | Andel kvantitet levererad direkt. Guidens rekommendation för alla artiklar |
| In transit stock | Lager under transport | Räknas in i stock due |
| Item override | Överstyrning per artikel | Ersätter, lägger till eller begränsar ett värde. Gäller efter nästa beräkning |
| Lead time (LT) | Ledtid | Kalenderdagar |
| Lumpy | Klumpig efterfrågan | Intermittent. Glidande medelvärde eller Boylan-Syntetos, ingen trend |
| MOQ / Multiple / Max OQ | Min-, multipel-, maxkvantitet | R-grupp i Item-filen: skickas ett av fälten måste alla skickas |
| Non-moving / Obsolete | Stillastående / inkurant | Försäljningen har upphört, respektive ingen försäljning på länge |
| NOOPY | Antal order per år | Policy per VAU-klass |
| OOQ | Optimal orderkvantitet | F12 / NOOPY |
| Open known demand | Öppen känd efterfrågan | Känd efterfrågan som ännu inte levererats |
| Order level (OL) | Beställningspunkt | BS + prognos under ledtiden |
| Order reason | Orderorsak | Refill, Manual, Rush, Redistribution m.fl. |
| Outlier | Avvikande efterfrågan | |
| Pallets / Quantity per pallet | Pallar / antal per pall | Pallbaserad Order fill-up i Go, påslagen per miljö |
| Parameter set selection rules | Regler för parameteruppsättning | Ger vissa artiklar en annan uppsättning än lagrets standard |
| PFR (Pick Fill Rate) | Radservicegrad | Andel orderrader levererade fullt |
| Picks class | Plockklass | P0–P8, efter antal orderrader per år |
| Predicted order | Beräknad framtida order | Order som stock prediction räknar med framåt |
| Refill orders on hold | Påfyllnad pausad | Inga nya påfyllnadsorder för artikeln, se eazystock-grunder |
| Reserved stock | Reserverat saldo | Dras från stock balance |
| Risk of run-out | Risk för brist | Från stock prediction, visas i Items och på Home i Go |
| Season profile | Säsongsprofil | Individuell, grupp eller manuell |
| Slow | Långsam efterfrågan | Intermittent. Säljs sällan och i små mängder |
| Statistical forecast | Statistisk prognos | Modellens prognos före justeringar |
| Step change | Nivåskifte | Bestående förändring av efterfrågans nivå |
| Stock balance | Tillgängligt saldo | Current − reserved − back orders |
| Stock coverage | Lagertäckning | Hur länge lagret räcker |
| Stock holding class | Lagerklass | Kombination av plock-, VAU-, frekvens- och volymklass |
| Stocked | Lagerförd | Y/N, kan överstyras |
| Target average stock | Förväntat medellager | I Go. Troligen samma som Target stock i Classic (BS + COOQ / 2) |
| Target service level (TSL) | Servicegradsmål | Per klasskombination i lagerpolicyn, kan överstyras centralt och lokalt |
| Trend smoothing factor | Trendens utjämningsfaktor | Låg = trög trend |
| Trend suppressor | Trenddämpning | Manuell per period eller automatisk faktor |
| VAU / VAU class | Årsförbrukningsvärde / ABC-klass | F12 × unit cost |
| Warehouse / warehouse group | Lager / lagergrupp | Del av nyckeln i alla filer |
| … with replaced | … inklusive ersatta artiklar | T.ex. Stock balance with replaced |
