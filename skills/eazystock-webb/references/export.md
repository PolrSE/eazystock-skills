# Exportera en lista i Classic

De flesta listor och rapporter i Classic har knappen **Export** ovanför tabellen, t.ex. Items, Item alerts, Excess
stock, Risk of run-out och Item refill history. Den gör en fil (XLSX, XLS eller CSV) av tabellen. Exporten ändrar
inget i ES, men filen innehåller kunddata och hamnar på användarens dator.

Det här är något annat än **orderexporten**, alltså att bekräftade order skickas till kundens affärssystem. Den styrs
av Confirm i Recommended orders och av *Export (N)* i Go:s Order lines (se [go.md](go.md)), och den skapar
inköpsorder.

Dialogen nedan är verifierad i Excess stock i NES 26.20.0. Användarguiden beskriver den på sidan `dialogs/export`
(läs den med `las-guide.js`).

## Vad som kräver ok

- **Fritt:** att klicka *Search*, att öppna dialogen med *Export* och att läsa valen. Stäng dialogen med krysset.
- **Kräver ok:** *Start*, som gör filen, och länken *Download file*, som laddar ner den. Tala om vilken vy, vilka
  filter, rader och kolumner exporten gäller innan du frågar.

## Så går det till

1. Sök fram listan med de filter som behövs och klicka *Search*. Exporten tar raderna från sökningen.
2. Välj kolumner i tabellen om det går (kugghjulet ovanför tabellen), eller välj dem i dialogen.
3. Klicka **Export** ovanför tabellen. Dialogen *Export* öppnas.
4. Ställ in:

   | Fält | Val | Standard | Kommentar |
   | --- | --- | --- | --- |
   | File type | XLSX, XLS, CSV | XLSX | Välj XLSX om filen ska öppnas i Excel. CSV ger tre fält till (nedan) |
   | Export column headers | No, Yes (with column group headers), Yes (without column group headers) | Yes (without column group headers) | I dialogen står kolumnerna med sin grupp, t.ex. *Excess > Days* |
   | Rows | All filtered, Current page, Currently selected | All filtered | *Currently selected* finns bara i tabeller med kryssrutor. *Current page* ger bara sidan som visas |
   | Columns | Kryssrutor per kolumn och knapparna All, Visible, None | Alla kolumner ikryssade, även dolda | *Visible* tar bara kolumnerna som syns i tabellen |

   Med CSV tillkommer *Data presentation locale* (datum- och tidsformat), *Character encoding* och *Delimiter*. Kontrollera
   datumformat, teckenkodning och avgränsare mot systemet som ska läsa filen. Ska filen bara öppnas i Excel, välj
   XLSX i stället.
5. Klicka **Start**. Fältet *Export progress* visar hur många rader som är klara. **Stop** avbryter, och det som
   hunnit exporteras försvinner.
6. Klicka länken **Download file** för att ladda ner filen.

## Bra att veta

- **Detaljrader följer inte med.** Fält som bara syns när en rad fälls ut (pilen längst till höger, t.ex. buffer
  stock och ledtid i Item refill history) exporteras inte. Lägg till dem som kolumner om tabellen har dem.
- **Tre varianter av dialogen.** Vissa vyer har två flikar: *Displayed data*, som är dialogen ovan, och *Importable
  data*. Den senare ger en fil i ett format som kan läsas in i ES igen, men utan val av kolumner och rubriker. En
  tredje, nyare variant skiljer sig bara i detaljer.
- **Rapporter med radtak.** Vissa rapporter, t.ex. Excess stock, hämtar bara ett begränsat antal rader som standard.
  Jämför antalet rader i filen med summeringen i vyn innan du drar slutsatser om hela lagret.
- **Kunddata.** Filen stannar hos användaren. Lägg den aldrig i ett repo och publicera den inte.
