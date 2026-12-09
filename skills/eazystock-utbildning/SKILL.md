---
name: eazystock-utbildning
description: Utbilda och guida användare i EazyStock (ES, Syncron) direkt i gränssnittet. Claude ritar ramar, stegnummer och etiketter som "Klicka här" runt knappar, fält och flikar i Classic och Go med skriptet markera.js, förklarar varför och väntar medan användaren själv klickar. Röda ramar varnar för knappar som sparar eller skapar något. Kan också ta skärmbilder med ramarna och sätta ihop en steg-för-steg-guide. Har färdiga lektioner med provade selektorer, bland annat hitta runt, söka fram en artikel, läsa en artikel, gå igenom orderförslag, larmrutinen, månadsrutinen för outliers och risk för brist. Använd när någon vill lära sig ES eller lära upp en kollega, när en ny inköpare ska introduceras, när någon säger "visa mig hur", "var klickar jag", "guida mig" eller ber om en genomgång eller guidad tur i ES, och när utbildningsmaterial, en lathund eller instruktioner med skärmbilder ska tas fram för ES.
---

# EazyStock: utbilda användaren

Med den här skillen blir Claude lärare i ES. Claude visar och användaren gör: Claude ramar in nästa knapp eller fält,
förklarar varför steget behövs och väntar medan användaren klickar själv. Användaren lär sig mer när hen gör stegen
själv, och allt som sparar något i ES förblir hens eget beslut.

Skillen bygger på eazystock-webb, som beskriver hur ES är uppbyggt, vilka knappar som skriver och hur man läser sidor.
Domänkunskapen som lektionerna förklarar finns i eazystock-grunder, eazystock-prognos, eazystock-larm och
eazystock-orderforslag.

## Två sätt att utbilda

1. **Guidad genomgång i webbläsaren.** Användaren har ES öppet, och Claude ramar in ett steg i taget. Passar för
   introduktion av nya användare och för att visa en rutin första gången.
2. **Steg-för-steg-guide med skärmbilder.** Claude går igenom stegen, ramar in och tar en skärmbild per steg, och
   sätter ihop bilderna till en guide. Passar som lathund och för att dela med flera.

## Förberedelser

- **Webbläsare.** Använd helst Claude in Chrome, alltså användarens egen Chrome där hen är inloggad och klickar själv.
  Den inbyggda webbläsaren i Claude-appen fungerar också om användaren har den framme.
- **Inloggning.** Användaren loggar in själv. Claude skriver aldrig in lösenord (se eazystock-webb).
- **Fråga först**, om det inte redan framgår:
  - Vilket gränssnitt kunden använder, Classic eller Go, eller båda.
  - Vilken roll användaren har, t.ex. inköpare, planerare eller administratör, och vad hen redan kan.
  - Vad hen vill kunna efteråt. Välj lektion efter det.
  - Vilket lager och vilken artikel ni övar på. Välj en vanlig artikel som inte väcker frågor om något annat.
- **Läs lektionen** i [references/lektioner.md](references/lektioner.md) och kontrollera att målen finns på sidan
  innan du börjar. ES ändras mellan versionerna.

## Rita ramar med markera.js

[scripts/markera.js](scripts/markera.js) lägger ett genomskinligt lager överst på ES-sidan. Lagret ritar ramar,
stegnummer, etiketter och en instruktionspanel i nederkant. Ändra inställningarna högst upp i filen och skicka hela
filen som `text` till `javascript_tool`.

- **Ett mål** är en CSS-selektor, `text:<synlig text>` (exakt text) eller `text*:<text>` (texten finns i elementet).
  I Go har nästan allt ett stabilt `data-unique-id`, så använd det. I Classic fungerar ofta synlig text, eller id:t
  skrivet som `[id="coreForm:..."]`. Finns flera träffar, välj med `traff` (1 är första, -1 sista).
- **Färgen** visar vad steget är:
  - *klicka*, orange och pulserande: det användaren ska göra nu.
  - *titta*, blå: något att läsa eller lägga märke till.
  - *varning*, röd: en knapp som sparar, skapar eller skickar något. Etiketten ska säga vad som händer.
- **Kontrollera resultatet.** Skriptet returnerar `hittade` och `saknas`. Saknas ett mål, sök fram rätt element med
  `find` eller `read_page`, eller med lässkripten i eazystock-webb. Gissa inte.
- **Lagret ändrar ingenting i ES** och släpper igenom alla klick, så användaren klickar på den riktiga knappen under
  ramen. Lagret försvinner när sidan laddas om. Classic laddar om hela sidan vid de flesta byten av vy, så kör
  skriptet igen efter varje navigering. I Go följer ramarna med när sidan rullar eller ritas om.
- **Klick som användaren gör** på en inramad knapp sparas i `window.__esUtbKlick`. Läs den när användaren säger att
  hen är klar, så vet du att rätt knapp klickades.
- **Städa** med `RENSA = true` när lektionen är slut, så att sidan ser ut som vanligt.

## En guidad genomgång

1. **Berätta målet** i en mening och hur många steg det är, t.ex. "Nu går vi igenom dagens orderförslag i fem steg."
2. **Ett steg i taget.** Rama in en sak att klicka på, och högst ett par saker att titta på, så att det är tydligt vad
   användaren ska göra. Skriv steget i panelen ("Steg 2 av 5" och en kort instruktion). Förklara i chatten med en till
   tre meningar *varför* steget behövs, inte bara var man klickar. Använd `FOKUS = true` när sidan är full av saker.
3. **Vänta på användaren.** Be hen säga till när steget är gjort. Kontrollera sedan att hen är rätt: läs
   `window.__esUtbKlick`, adressen eller om rätt dialog är öppen. Fråga hellre än att vänta i en loop.
4. **Har hen hamnat fel**, gör inget väsen av det. Rama in vägen tillbaka från där hen är.
5. **Avsluta** med en sammanfattning i tre till fem punkter och en kontrollfråga, t.ex. "Var ser du artikelns order
   level?". Låt användaren visa det själv, utan ramar, och bekräfta.
6. **Städa** med `RENSA = true`.

Användaren kan när som helst fråga något som inte står i lektionen. Svara då med hjälp av de andra skillarna och visa
svaret med ramar på sidan när det går.

## Knappar som sparar något

Kundens ES är produktion. Allt som sparar, skapar, skickar eller räknar om, t.ex. Confirm, Update, Single item
processing och Add manual order line, påverkar det riktiga inköpet. Hela listan finns i eazystock-webb.

- Rama in sådana knappar i rött och skriv i etiketten vad som händer.
- I en övning visar du knappen utan att den används: "Här bekräftar du raden. Vi gör det inte nu."
- Gör användaren sitt riktiga arbete under genomgången, t.ex. bekräftar dagens order, är det hens beslut att klicka.
  Claude klickar aldrig själv på en sådan knapp.
- Claude får klicka på det som är fritt enligt eazystock-webb, t.ex. en flik eller Search, om användaren ber att få
  se. Låt hellre användaren klicka, eftersom hen lär sig mer då.

## En steg-för-steg-guide med skärmbilder

1. Gå till rätt läge för steget och rama in med markera.js. Utan panel blir bilden renare.
2. Ta en skärmbild. I Claude in Chrome sparar `computer` med `action: "screenshot"` och `save_to_disk: true` bilden
   och ger sökvägen.
3. Städa, gå vidare till nästa steg och upprepa.
4. Sätt ihop guiden: rubrik, vem den är till och vad man kan efteråt, sedan steg för steg med bild och en eller två
   meningar, och sist vanliga misstag. Gör den som dokument om det finns ett dokumentverktyg, annars som Markdown.

**Kunddata.** Skärmbilderna visar kundens artiklar, leverantörer, priser och volymer. En guide med sådana bilder
stannar hos den kunden. Ska guiden användas hos andra, ta bilderna i en demomiljö eller dölj uppgifterna, och
publicera den inte.

## Lektionerna

[references/lektioner.md](references/lektioner.md) har färdiga lektioner med mål, steg och selektorer:

| Lektion | Gränssnitt | Passar för |
| --- | --- | --- |
| Hitta runt | Go och Classic | Alla nya användare |
| Söka fram en artikel | Go och Classic | Alla |
| Läsa en artikel | Go, Classic i korthet | Inköpare och planerare |
| Gå igenom orderförslagen | Go | Inköpare |
| Larmrutinen | Go Home och Classic Item alerts | Planerare |
| Månadsrutin: outliers | Go och Classic | Planerare |
| Risk för brist | Classic och Go | Inköpare |

Saknas en lektion som behövs, bygg den på samma sätt: bestäm vad användaren ska kunna efteråt, dela upp det i steg,
hitta målen på sidan och provkör dem med markera.js innan användaren är med. Lägg sedan till lektionen i filen.

## Fallgropar

- **Classic laddar om sidan** vid de flesta byten av vy, och då försvinner ramarna. Kör markera.js igen.
- **Samma text på flera ställen.** I Classic finns både *Search* och *Advanced search*, och i Go både flikar och
  knappar med samma namn. Använd `traff`, `text:` i stället för `text*:`, eller en selektor.
- **Dialoger och menyer** finns inte på sidan förrän de har öppnats. Rama in innehållet först när användaren har
  öppnat dem.
- **Go kommer ihåg** sökning och filter i Items. Kontrollera att sökfältet är tomt innan en lektion om sökning (se
  eazystock-webb).
- **Smal webbläsare.** Go byter layout när fönstret är smalt, och då kan etiketterna täcka annat. Rama in färre saker
  per steg.
- **Ta inte bort lagret med omladdning** mitt i ett steg där användaren har fyllt i något. Använd `RENSA = true`.

## Rapportera brister

Saknar skillen något, har den fel, eller fungerar ett skript inte, skapa en issue i `PolrSE/eazystock-skills` med
`gh api repos/PolrSE/eazystock-skills/issues` (REST). Leta dubbletter bland öppna och stängda issues först. Skriv på
svenska vad som hände, ES-version, webbläsare, vad som fungerade i stället och ett förslag. Inga kunddata. Går det
inte att skapa issuen, ge användaren texten. Detaljerna står i eazystock-webb, *Rapportera brister*.
