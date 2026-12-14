// las-justeringar.js: läser alla sidor i Forecast adjustments i Classic (/views/forecastadjustments/
// forecastadjustments.xhtml), summerar per artikel och flaggar artiklar där justeringarna driver prognosen.
// Skicka hela filen som `text` till javascript_tool när sökresultatet syns.
//
// Före körningen:
//   1. Töm *To date*. Fältet var förifyllt med dagens datum och dolde alla framtida justeringar.
//   2. Kontrollera att *Item* är tomt. Classic minns Item-filtret från andra vyer.
//   3. Klicka Search och stå på sida 1. Öppna inte listan *rows per page*. Renderaren frös när den öppnades.
//
// Skriptet läser bara. Det klickar bara på länken till nästa sida i tabellens pager och aldrig på Delete,
// Delete all, Export eller något annat. Bläddringen är provkörd i NES 26.20.0 med Claude in Chrome: 79 sidor på
// ungefär 4 minuter (cirka 3 s per sida), stopp "sista sidan", och antalet rader och artiklar stämde med en manuell
// genomgång. Effekten per artikel och flaggan `sankt` är nya och inte provkörda mot NES. Kontrollera antalet rader
// mot summeringen i vyn.
//
// Starta och läs av: skriptet startar bläddringen och returnerar direkt. Läs av i nya anrop med
//   JSON.stringify(window.__esJusteringar)
// tills `klar` är true. `status` visar vilken sida som läses. Resultatet står i `resultat`. Alla rader finns i
// window.__esJusteringarRader och summan per artikel i window.__esJusteringarArtiklar. Kör inte skriptet igen
// medan det bläddrar; sätt AVBRYT i window.__esJusteringar till true för att stoppa efter aktuell sida.
//
// Effekt per artikel (artikel + lager): effekt = summan av Eff. fcst. minus summan av Sys. fcst. Den gäller alla
// typer av justeringar. För Override är Value den nya prognosen, inte ett tillägg, och Res. addition var 0 i testet,
// så en överstyrning syns bara i effekten. Har en period flera rader (t.ex. Override och Addition) räknas Sys. fcst.
// och Eff. fcst. en gång per period, från periodens första rad. Antalet sådana perioder står i `delade`.
// `value` är summan av Value för Addition-raderna (inte procent, inte Override). Procentrader räknas i
// `procentrader` och Override-rader i `overriderader`.
//
// Flaggor per artikel:
//   storAndel     effekten är mer än FAKTOR × summan av Sys. fcst.
//   nollprognos   snittet av Sys. fcst. per period är under NOLL och effekten är minst STOR
//   sankt         effekten är under −STOR: justeringen (oftast Override) sänker prognosen mycket, ofta till 0
// Resultatet redovisar antal artiklar och summan av effekten per flagga under `perFlagga`.
// Tal läses i ES engelska format (1,234.56). Visar ES ett annat format, kontrollera summorna.
(() => {
  // Läget: Go (Evolution UI, /go/) eller Classic (/views/). Samma kontroll i alla skript, se eazystock-webb *Läget*.
  // Skriptet kör bara i lägena i KRAVER och säger annars vilket läge sidan är i och vad som ska göras.
  const LAGE = (() => {
    const p = location.pathname;
    if (/\/login/i.test(p) || /\bLogin$/.test(document.title)) return 'inloggning';
    if (p.startsWith('/go/non-compliant-account')) return 'go-sparrat';
    if (p === '/go' || p.startsWith('/go/')) return 'go';
    if (p.startsWith('/views/')) return 'classic';
    return 'okant';
  })();
  const LAGE_NAMN = { go: 'Go (Evolution UI)', classic: 'Classic', 'go-sparrat': 'Go, spärrat för kontot', inloggning: 'inloggningssidan', okant: 'okänd sida' };
  const KRAVER = ['classic'];
  if (!KRAVER.includes(LAGE)) {
    const gor = {
      inloggning: 'Be användaren logga in och kör igen.',
      'go-sparrat': 'Kontot saknar roller för Go (EazyStock Evolution), det ordnar EazyStock support.'
        + (KRAVER.includes('classic') ? ' Öppna Classic (/views/...) och kör igen.' : ' Använd Classic-varianten av skriptet.'),
    }[LAGE] || `Skriptet fungerar bara i ${KRAVER.map(l => LAGE_NAMN[l]).join(' och ')}. Öppna rätt vy och kör igen.`;
    return { lage: LAGE, fel: `Fel läge: sidan är ${LAGE_NAMN[LAGE]}. ${gor}` };
  }
  const UT = '__esJusteringar';
  const MAX_SIDOR = 300;
  const VANTA_MS = 20000;
  const FAKTOR = 10;
  const NOLL = 0.5;
  const STOR = 100;
  const TOPP = 25;

  const ren = s => (s || '').replace(/\p{Co}/gu, '').replace(/\s+/g, ' ').trim();
  const tal = s => {
    const t = ren(s).replace(/[^\d.,-]/g, '').replace(/,/g, '');
    return t === '' || t === '-' ? null : Number(t);
  };
  const vila = ms => new Promise(r => setTimeout(r, ms));

  if (!/\/views\/forecastadjustments\//.test(location.pathname)) {
    return 'Öppna Demand & forecast → Forecast adjustments i Classic, töm To date, klicka Search och kör igen.';
  }
  if (window[UT] && !window[UT].klar) return 'Skriptet bläddrar redan. Läs av med JSON.stringify(window.' + UT + ').';

  const tabellen = () => [...document.querySelectorAll('table.rf-dt')]
    .filter(t => t.id && t.getClientRects().length && !t.parentElement.closest('table.rf-dt'))[0];
  const raderI = t => [...t.querySelectorAll('tbody tr[id$=":row"]')];

  // Kolumnrubrik via id: cellen …:N:KOLUMN hör till rubriken …:KOLUMN, som i las-tabell.js.
  const rubrikFor = td => {
    const m = (td.id || '').match(/^(.*):\d+:([^:]+)$/);
    const th = m && document.getElementById(`${m[1]}:${m[2]}`);
    return th ? ren(th.textContent) : '';
  };
  // Reserv: rubrikraden i thead som innehåller "Adjustment type", i kolumnordning (som i las-overlager.js).
  const theadNamn = t => {
    const tr = [...t.querySelectorAll('thead tr')].find(r => /Adjustment type/.test(r.textContent));
    return tr ? [...tr.children].map(th => ren(th.textContent)) : [];
  };
  const lasSida = t => {
    const rader = raderI(t);
    let namn = rader[0] ? [...rader[0].cells].map((td, i) => rubrikFor(td) || `kolumn ${i + 1}`) : [];
    if (!namn.includes('Adjustment type')) {
      const reserv = theadNamn(t);
      if (reserv.includes('Adjustment type')) namn = namn.map((n, i) => reserv[i] || n);
    }
    // Kolumner utan rubrik (kryssruta och åtgärder) tas inte med.
    return rader.map(tr => Object.fromEntries([...tr.cells]
      .map((td, i) => [namn[i], ren(td.innerText)])
      .filter(([n]) => n && !/^kolumn \d+$/.test(n))));
  };

  // Länken till nästa sida. Bara inom tabellens pager, och aldrig något som heter Delete eller Export.
  const nastaLank = t => {
    const pager = (t.closest('.dt-container') || t.parentElement).querySelector('.dt-pager')
      || document.querySelector('.dt-pager');
    if (!pager) return null;
    const kandidater = [...pager.querySelectorAll('a, span, button')].filter(e => {
      const namn = [e.getAttribute('title'), e.getAttribute('aria-label'), e.textContent].map(ren).join(' ');
      return /next page/i.test(namn) || e.classList.contains('dt-page-next');
    });
    const lank = kandidater.find(e => e.getClientRects().length) || kandidater[0];
    if (!lank) return null;
    const namn = [lank.getAttribute('title'), lank.textContent].map(ren).join(' ');
    if (/delete|export/i.test(namn)) return null;
    const av = lank.classList.contains('disabled') || lank.getAttribute('aria-disabled') === 'true'
      || lank.closest('.disabled');
    return av ? null : lank;
  };

  // Varning om ett datumfält i filtret har dagens datum (To date förifyllt).
  const d = new Date();
  const p2 = n => String(n).padStart(2, '0');
  const idag = [`${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`, `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`];
  const datumfalt = [...document.querySelectorAll('input')].filter(i => i.getClientRects().length && idag.includes(ren(i.value)));
  const varningar = [];
  if (datumfalt.length) varningar.push('Ett datumfält i filtret har dagens datum. Är det To date, töm det och klicka Search igen, annars döljs framtida justeringar.');

  const tillstand = window[UT] = { klar: false, status: 'startat', startad: new Date().toISOString(), AVBRYT: false };
  const alla = [];

  const arbete = async () => {
    let t = tabellen();
    if (!t || !raderI(t).length) return 'Ingen tabell med rader. Klicka Search och vänta tills raderna syns.';
    let sidor = 0;
    let stopp = 'sista sidan';
    for (;;) {
      t = tabellen();
      const sida = lasSida(t);
      alla.push(...sida);
      sidor += 1;
      tillstand.status = `sida ${sidor}, ${alla.length} rader`;
      if (tillstand.AVBRYT) { stopp = 'avbrutet'; break; }
      if (sidor >= MAX_SIDOR) { stopp = `MAX_SIDOR (${MAX_SIDOR})`; break; }
      const lank = nastaLank(t);
      if (!lank) break;
      const forsta = ren(raderI(t)[0]?.innerText);
      lank.click();
      const slut = Date.now() + VANTA_MS;
      let bytt = false;
      while (Date.now() < slut) {
        await vila(300);
        const ny = tabellen();
        const text = ny && ren(raderI(ny)[0]?.innerText);
        if (text && text !== forsta) { bytt = true; break; }
      }
      if (!bytt) { stopp = `sidan bytte inte inom ${VANTA_MS / 1000} s`; break; }
    }

    // Summera per artikel och lager.
    const per = {};
    const kallor = {};
    const typer = {};
    alla.forEach(r => {
      const nyckel = `${r.Item}|${r.Warehouse}`;
      const typ = r['Adjustment type'] || '';
      const kalla = r.Source || '';
      kallor[kalla] = (kallor[kalla] || 0) + 1;
      typer[typ] = (typer[typ] || 0) + 1;
      const a = per[nyckel] = per[nyckel] || {
        artikel: r.Item, lager: r.Warehouse, beskrivning: r.Description, leverantor: r.Supplier, lagerford: r.Stocked,
        rader: 0, procentrader: 0, overriderader: 0, value: 0, sysFcst: 0, effFcst: 0, perioder: {}, delade: 0,
        kallor: [], typer: [], forstaPeriod: r.Period, sistaPeriod: r.Period,
      };
      a.rader += 1;
      if (/percent/i.test(typ)) a.procentrader += 1;
      else if (/override/i.test(typ)) a.overriderader += 1;
      else a.value += tal(r.Value) || 0;
      // Sys. fcst. och Eff. fcst. gäller perioden, inte raden. Räkna dem en gång per period.
      const period = r.Period || `rad ${a.rader}`;
      if (period in a.perioder) {
        if (a.perioder[period] === 1) a.delade += 1;
        a.perioder[period] += 1;
      } else {
        a.perioder[period] = 1;
        a.sysFcst += tal(r['Sys. fcst.']) || 0;
        a.effFcst += tal(r['Eff. fcst.']) || 0;
      }
      if (kalla && !a.kallor.includes(kalla)) a.kallor.push(kalla);
      if (typ && !a.typer.includes(typ)) a.typer.push(typ);
      if (r.Period && r.Period < a.forstaPeriod) a.forstaPeriod = r.Period;
      if (r.Period && r.Period > a.sistaPeriod) a.sistaPeriod = r.Period;
    });
    const r2 = v => Math.round(v * 100) / 100;
    const artiklar = Object.values(per).map(a => {
      a.antalPerioder = Object.keys(a.perioder).length;
      delete a.perioder;
      a.value = r2(a.value);
      a.effekt = r2(a.effFcst - a.sysFcst);
      a.sysSnitt = a.antalPerioder ? r2(a.sysFcst / a.antalPerioder) : 0;
      a.sysFcst = r2(a.sysFcst);
      a.effFcst = r2(a.effFcst);
      a.kvot = a.sysFcst > 0 ? Math.round((a.effekt / a.sysFcst) * 10) / 10 : null;
      a.storAndel = a.sysFcst > 0 && a.effekt > FAKTOR * a.sysFcst;
      a.nollprognos = Math.abs(a.sysSnitt) < NOLL && a.effekt >= STOR;
      a.sankt = a.effekt <= -STOR;
      return a;
    });
    window.__esJusteringarRader = alla;
    window.__esJusteringarArtiklar = artiklar;
    const FLAGGOR = ['storAndel', 'nollprognos', 'sankt'];
    const flaggade = artiklar.filter(a => FLAGGOR.some(f => a[f])).sort((x, y) => Math.abs(y.effekt) - Math.abs(x.effekt));
    const perFlagga = Object.fromEntries(FLAGGOR.map(f => {
      const lista = artiklar.filter(a => a[f]);
      return [f, { artiklar: lista.length, summaEffekt: r2(lista.reduce((s, a) => s + a.effekt, 0)) }];
    }));
    const saknas = ['Item', 'Value', 'Sys. fcst.', 'Eff. fcst.', 'Adjustment type', 'Source', 'Period'].filter(k => alla[0] && !(k in alla[0]));
    if (saknas.length) varningar.push(`Kolumnerna ${saknas.join(', ')} hittades inte. Summorna stämmer inte. Se kolumner.`);
    return {
      sidor, rader: alla.length, stopp, artiklar: artiklar.length, flaggade: flaggade.length, perFlagga,
      perKalla: kallor, perTyp: typer, varningar: varningar.length ? varningar : undefined,
      kolumner: alla[0] ? Object.keys(alla[0]) : [],
      topp: flaggade.slice(0, TOPP).map(a => ({
        artikel: a.artikel, lager: a.lager, effekt: a.effekt, sysFcst: a.sysFcst, effFcst: a.effFcst, sysSnitt: a.sysSnitt,
        value: a.value, kvot: a.kvot, rader: a.rader, overriderader: a.overriderader, delade: a.delade || undefined, kallor: a.kallor.join(', '),
        typer: a.typer.join(', '), perioder: `${a.forstaPeriod} till ${a.sistaPeriod}`,
        flagga: FLAGGOR.filter(f => a[f]).join(', '),
      })),
    };
  };

  arbete().then(
    r => { tillstand.resultat = r; tillstand.status = 'klar'; },
    e => { tillstand.fel = String((e && e.message) || e); tillstand.status = 'fel'; },
  ).finally(() => { tillstand.klar = true; });
  return `startat i ${LAGE_NAMN[LAGE]}${varningar.length ? ' (' + varningar.join(' ') + ')' : ''}. Läs av med JSON.stringify(window.${UT}) tills klar är true.`;
})()
