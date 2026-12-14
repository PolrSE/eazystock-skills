# eazystock-skills

Claude-plugin med Polrs kunskap om **EazyStock** (ES), Syncrons SaaS för lageroptimering, prognos och påfyllnad.
Pluginet förklarar hur ES räknar, vad larmen betyder, hur filintegrationen fungerar och hur man läser i ES-webben med
webbläsaren. Det förklarar också enskilda orderförslag på ett sätt som slutanvändare förstår. Det fungerar oavsett ERP. För kunder med Jeeves
beskriver eazystock-integration också standardflödet och vanliga anpassningar.

## Skills

| Skill | Använd när |
| --- | --- |
| [`eazystock-grunder`](skills/eazystock-grunder/SKILL.md) | Du vill förstå hur ES räknar: lagerstruktur, klassning, lagerpolicy, servicegrad, buffer stock, order level, orderförslag, parameteruppsättningar |
| [`eazystock-prognos`](skills/eazystock-prognos/SKILL.md) | Frågor om prognos: efterfrågetyper, trend och trenddämpning, säsongsprofiler, outliers, forecast adjustments, parametrar med guidens rekommendationer, test av parameterändringar |
| [`eazystock-larm`](skills/eazystock-larm/SKILL.md) | Item alerts: alla 51 larmtyper, varför det blir för många larm, trösklar, räkna larm per typ |
| [`eazystock-integration`](skills/eazystock-integration/SKILL.md) | ES-filerna (Item, Transactional Demand, Purchase Order, Forecast Adjustment, Item Override, BOM, Replacement, exporter), Full/Partial, felsökning, "missing file detected" |
| [`eazystock-orderforslag`](skills/eazystock-orderforslag/SKILL.md) | Någon undrar varför ES vill köpa en artikel, eller inte: läser artikeln i Go och förklarar förslaget med orderhistorik, prognos, parametrar, policy och diagram. Skriven för både slutanvändare och konsulter |
| [`eazystock-webb`](skills/eazystock-webb/SKILL.md) | Läsa i ES-webben med Claude in Chrome eller den inbyggda webbläsaren, både Classic och nya Go/Evolution UI: menykartor, URL:er, lässkript för fält, tabeller och användarguiden, räkna rader, regeln att bara läsa |
| [`eazystock-utbildning`](skills/eazystock-utbildning/SKILL.md) | Lära upp en användare i ES: Claude ramar in knappar och fält i Classic och Go ("klicka här") medan användaren klickar själv, eller gör en steg-för-steg-guide med skärmbilder. Färdiga lektioner, t.ex. orderförslag, larmrutin och outliers |
| [`eazystock-parameteranalys`](skills/eazystock-parameteranalys/SKILL.md) | Utvärdera parametrarna utifrån utfallet, med överlager som huvudfall: läser rapporten Excess stock, delar in överlagret efter orsak och föreslår justeringar i lagerpolicy, påfyllnad och prognos med test och konsekvens för servicegraden |

Claude väljer skill själv utifrån frågan. Du kan också anropa en skill direkt, t.ex. `/eazystock-skills:eazystock-larm`.

## Installera i Claude Code

Lägg till marketplacen och installera pluginet i Claude Code:

```
/plugin marketplace add PolrSE/eazystock-skills
/plugin install eazystock-skills@eazystock-skills
```

Uppdatera med `/plugin marketplace update eazystock-skills`. Automatisk uppdatering är avstängd som standard. Slå på
den under `/plugin` → Marketplaces. Claude Code provar SSH först. Vill du gå direkt på HTTPS, sätt miljövariabeln
`CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1`.

## Installera i Claude-appen

Pluginet installeras från samma marketplace i Claude-appen (claude.ai och skrivbordsappen):

1. Gå till **Customize → Plugins**.
2. Välj **Add → Add marketplace** och ange `https://github.com/PolrSE/eazystock-skills` (eller `PolrSE/eazystock-skills`).
   Repot är publikt, så det behövs ingen GitHub-koppling.
3. Öppna marketplacen och installera **eazystock-skills**.
4. Slå på **Sync automatically** för marketplacen, så kommer nya versioner in av sig själva.

Knapparnas namn kan skilja lite mellan versioner av appen. På Team och Enterprise kan en administratör ha stängt av att
användare lägger till egna marketplaces. Webbskillen kräver att Claude in Chrome är påslaget i appen.

### Reserv: ladda upp skills som zip

Går det inte att lägga till marketplacen kan skillsen laddas upp en och en. Packa dem till en zip per skill:

```powershell
.\tools\Pack-Skills.ps1
```

Ladda sedan upp filerna i `dist/` under Skills i appens inställningar. Uppladdade skills uppdateras inte av sig själva.

## Regler för innehållet

- **Svenska** i löptexten. ES-termer som *Item alerts* och *Trend suppressors* skrivs på engelska, som i ES-gränssnittet.
- **Inga kunddata.** Exempel från kundärenden anonymiseras: inga kundnamn, ärendenummer, artikelnummer eller
  kundspecifika siffror.
- **Inga hemligheter**, inloggningar eller miljöuppgifter som kräver behörighet.
- **Inget partnermaterial från Syncron.** Repot är publikt. Syncrons filspecar och annan dokumentation som Polr fått
  som partner publiceras inte, varken ordagrant eller omskriven. Det får finnas i Polrs privata plugin
  `eazystock-polr` (PolrSE/polr-skills). Hit hör bara egen erfarenhet och det som står i ES publika användarguide och
  release notes. Beskrivningen av webbens interna API (eazystock-webb, `references/api.md`) bygger på vad som syns i
  webbläsaren och får ligga kvar (Kenny, 2026-12-09).
- **Skilj på verifierat och antaget.** Skriv var en uppgift kommer ifrån, t.ex. ES användarguide, ES release notes eller ett
  utrett fall, och markera det som inte är kontrollerat.
- **Bara läsa i kundens ES.** Webbskillen får aldrig uppmana till att spara, skapa, ta bort eller skicka utan
  användarens uttryckliga ok.
- **Rapportera brister som issues.** Skillsen ber Claude skapa en issue här (med `gh api`, REST) när en skill saknar
  något, har fel, ett skript inte fungerar eller ES beter sig annorlunda, efter en kontroll av dubbletter. Se
  *Rapportera brister* i eazystock-webb.

## Ändra eller lägga till

1. Skapa en branch och gör ändringen. Nya skills läggs i `skills/<namn>/SKILL.md`. Namnet får bara ha gemener, siffror
   och bindestreck, högst 64 tecken. Beskrivningen får vara högst 1 024 tecken. Använd bara frontmatter-fälten `name`
   och `description`, så att skillen också fungerar i Claude-appen.
2. Höj `version` i [`.claude-plugin/plugin.json`](.claude-plugin/plugin.json) (format `ÅÅÅÅ.MM.N`). Installerade
   plugin uppdateras bara när versionen ändras.
3. Validera:

   ```powershell
   claude plugin validate . --strict
   ```

4. Öppna en PR.

## Struktur

```
.claude-plugin/
  plugin.json          pluginmanifest (namn, version)
  marketplace.json     marketplace med pluginet i repots rot (source "./")
skills/
  eazystock-grunder/   SKILL.md + references/ (räknat exempel, ordlista)
  eazystock-prognos/   SKILL.md + references/ (parametrar och rekommendationer)
  eazystock-larm/      SKILL.md + references/ (alla larmtyper)
  eazystock-integration/  SKILL.md + references/ (ES filspecar)
  eazystock-webb/      SKILL.md + references/ (menykarta, go) + scripts/ (JS för att läsa ES-sidor i Classic och Go samt användarguiden)
  eazystock-utbildning/  SKILL.md + references/ (lektioner) + scripts/ (markera.js som ritar ramar i ES)
  eazystock-parameteranalys/  SKILL.md + references/ (överlager) + scripts/ (läser Excess stock och Forecast adjustments)
tools/
  Pack-Skills.ps1      packar skills till zip för Claude-appen
```

## Licens

MIT, se [LICENSE](LICENSE). EazyStock och Syncron är Syncrons varumärken. Pluginet är Polrs eget material och är inte framtaget eller godkänt av Syncron.
