# Exportfiler från ES

Fyra filer kan gå från ES till affärssystemet. Parameterexporten och orderexporten ingår som standard och har en
filspec från ES. Prognosexporten och Order Schedule Export beställs genom ett ärende till ES support. Fältlistorna
begär man av ES support. Nedan står det vi har lärt oss i praktiken.

## Parameterexport

Innehåller de beräknade parametrarna per artikel och lager: VAU-klass, plockklass, orderkvantitet efter inköpsregler
(COOQ), buffer stock, order level och om artikeln är lagerförd. Den skickas per lagergrupp, normalt dagligen.
Affärssystemet läser in den som artikelparametrar. Bestäm med kunden vilka fält ES äger och vilka affärssystemet äger.

Specen anger samma filnamn som för orderexporten, vilket ser ut som ett fel i dokumentet. Kontrollera det faktiska
filnamnet i SFTP innan inläsningen byggs.

## Orderexport

Innehåller de order som planeraren har bekräftat i ES: artikel, lager, inköpare, leverantör, kvantitet, förfallodatum
och kommentar. Filnamnet är `Orders_<WHG>_<ts>.txt`, och filen hämtas från samma SFTP som indatafilerna lämnas på.
När någon bekräftar eller skickar order i ES får det verklig effekt i kundens inköp.

## Prognosexport

Prognosexporten ingår inte som standard. Kunden beställer den genom ett ärende till ES support, som sätter upp filen
och schemat, till exempel en gång i veckan eller samtidigt med de andra exporterna. Filen läggs i SFTP-mappen `/output`
och har `Forecast` i namnet.

Kolumnerna har varit `ITEM_CODE|WAREHOUSE_CODE|PERIOD|SYSTEM_FORECAST`, med rubrikrad, PERIOD som `YYYYMM` och
prognosen med fyra decimaler. Formatet ställs in per kund, och en kund fick filen tabbseparerad. Det finns ingen spec,
så kontrollera den faktiska filen innan integrationen byggs.

## Order Schedule Export

Order Schedule Export visar föreslagna inköp framåt i tiden, normalt 12 månader. Den kan användas för
inköpsplanering eller som prognos till leverantörer. Även den beställs genom ett ärende till ES support. Support bygger
den per kund, skickar ett utkast för godkännande och schemalägger den sedan. Den kommer i en av två former:

- **Excel med e-post**, månadsvis (till exempel den 1:a på morgonen) eller veckovis (måndag morgon). Filen har en rad
  per artikel, lager, leverantör och månad med summerad föreslagen kvantitet. Typiska kolumner är Item code, Item name,
  Supplier code, Warehouse code, några fritextfält, Item group 1 och 2, Buyer code, Period (`YYYY-MM`) och föreslagen
  kvantitet. Kolumnerna väljs per kund. Excel kan inte läggas på SFTP.
- **Textfil i SFTP-mappen**, pipe-separerad, med en rad per föreslagen order (alltså inte summerad):
  `WAREHOUSE_GROUP_CODE|WAREHOUSE_CODE|SUPPLIER_CODE|BUYER_CODE|ITEM_CODE|ORDER_QUANTITY|ORDER_DATE|PERIOD`. ORDER_DATE
  har formatet `YYYY-MM-DD`, och PERIOD är orderdatumets månad. BUYER_CODE kan vara `N/A`. Filnamnet är
  `Order_Schedule_<WHG>_<yyyymmddThhmmss>.txt`.

Ändringar av mottagare, kolumner, intervall och format beställs också via support. Kontrollera första körningen. Det
har hänt att en ny rapport skickades varje dag i stället för varje månad, och att nya kolumner först var tomma.

Vyn *Orders → Order schedule* i Classic visar framtida förslag per orderdatum för artiklar med orderkalender. Exporten
ställs in separat av support.
