// las-orderforslag.js: samlar allt som behövs för att förklara ett orderförslag för en artikel i ES.
// Skicka hela filen som `text` till javascript_tool.
//
// Två lägen:
//   Go-läge    på artikelns detaljvy i Go (/go/item-details?id=...). Läser rutorna på sidan och hämtar resten från
//              det interna API:t. Verifierat mot Go i NES 26.20.0.
//   API-läge   på vilken inloggad ES-sida som helst, t.ex. Classic när Go är spärrat (/go/non-compliant-account).
//              Sätt ID eller ARTIKEL (och LAGER) nedan. Allt hämtas från API:t, inget läses från sidan. `falt` får
//              samma nycklar som i Go-läget men med API:ts råa värden (tal och koder som FAST), och `forslag` saknas,
//              eftersom Recommended orders bara läses från Go-sidan. API-läget är provkört i NES 26.20.0 från en
//              Classic-flik med ett konto som Go skickar till /go/non-compliant-account: alla anrop gav svar och `fel`
//              var tomt. Några fält heter något annat i API:t än i Go och blir då null under Go-nyckeln, t.ex.
//              ledtid, MOQ, multipel, servicegradsmål och NOOPY. Se references/datakallor.md för API-nycklarna.
//
// Starta och läs av: Claude in Chrome returnerade {} för skript som returnerar ett promise. Skriptet startar därför
// arbetet, returnerar direkt och lägger resultatet i window.__esOrderforslag. Läs av i ett nytt anrop:
//   JSON.stringify(window.__esOrderforslag)
// tills `klar` är true. Resultatet står då i `resultat`, eller felet i `fel`. Med VANTA = true returnerar skriptet
// ett promise som förut (för verktyg som väntar in promise). Starta-och-läs-av-läget är provkört i NES 26.20.0
// med Claude in Chrome (API-läget).
//
// Skriptet läser bara. Det gör bara GET-anrop och klickar inte på något. API:t är inte dokumenterat och kan ändras
// mellan versioner. Svarar ett anrop inte som väntat står det under `fel`, och resten av resultatet går ändå att
// använda.
//
// Resultat:
//   lage          'go' eller 'api'
//   artikel       kod, beskrivning, lager, standardleverantör och ES interna id
//   falt          standardfälten med fältets id som nyckel, t.ex. "replenishment-order-level": "33"
//   egnaFalt      kundens egna fält (Go-läge: kundens etiketter som nyckel; API-läge: customFields)
//   forslag       raderna under Recommended orders: orderType, knownDemand, quantity, orderCost, expectedDeliveryDate
//                 (bara Go-läge)
//   oppnaIO       öppna inköpsorder: orderNumber, stockDue, expectedDeliveryDate, delayed
//   avvikelser    parametrar där gällande värde skiljer sig från systemets, t.ex. buffer stock som satts till 0
//   nyckeltal     uträknade av skriptet: f12, efterfragan12, efterfraganForeg12, forstaBrist, prognosJusterad,
//                 flaggadeManader
//   manader       efterfrågan, plock och prognos per månad, 24 månader bakåt och 18 framåt. Innevarande månad är
//                 inte färdig.
//   perAr         summerad efterfrågan per kalenderår, så långt bakåt som ES har
//   simulering    simulerat lager vecka för vecka i 6 månader, plus dagar då en leverans kommer in. `vantas` är
//                 väntade inleveranser och räknar in orderförslaget, så simuleringen visar läget om förslaget beställs.
//   framtida      order som ES räknar med att föreslå längre fram (Predicted future orders)
//   larm          artikelns larm (t.ex. Risk of run-out, Excess stock)
//   fel           anrop som misslyckades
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
  const KRAVER = ['go', 'classic'];
  if (!KRAVER.includes(LAGE)) {
    const gor = {
      inloggning: 'Be användaren logga in och kör igen.',
      'go-sparrat': 'Kontot saknar roller för Go (EazyStock Evolution), det ordnar EazyStock support.'
        + (KRAVER.includes('classic') ? ' Öppna Classic (/views/...) och kör igen.' : ' Använd Classic-varianten av skriptet.'),
    }[LAGE] || `Skriptet fungerar bara i ${KRAVER.map(l => LAGE_NAMN[l]).join(' och ')}. Öppna rätt vy och kör igen.`;
    return { lage: LAGE, fel: `Fel läge: sidan är ${LAGE_NAMN[LAGE]}. ${gor}` };
  }
  const ID = '';          // ES interna id. Tomt = ta id från adressen i Go, eller slå upp ARTIKEL.
  const ARTIKEL = '';     // artikelkod (itemCode) för API-läget, när ID inte är känt
  const LAGER = '';       // lagrets namn (warehouseName), om artikeln finns i flera lager
  const UT = '__esOrderforslag';
  const VANTA = false;

  const arbete = async status => {
    const fel = {};
    const hamta = async (namn, url) => {
      try {
        const svar = await fetch(url, { method: 'GET', credentials: 'same-origin', headers: { Accept: 'application/json' } });
        if (!svar.ok) { fel[namn] = `HTTP ${svar.status}`; return null; }
        return await svar.json();
      } catch (e) { fel[namn] = String(e); return null; }
    };
    const text = el => {
      if (!el) return '';
      const kopia = el.cloneNode(true);
      kopia.querySelectorAll('mat-icon, .material-icons, .material-symbols-outlined, .mat-icon').forEach(i => i.remove());
      return (kopia.textContent || '').replace(/\s+/g, ' ').trim();
    };

    const paGo = /\/go\/item-details/.test(location.pathname);
    let id = ID || (paGo ? new URLSearchParams(location.search).get('id') : '');
    if (!id && ARTIKEL) {
      status('slår upp artikeln');
      const fraga = LAGER ? { itemCode: ARTIKEL, warehouseName: [LAGER] } : { itemCode: ARTIKEL };
      const ids = await hamta('ids', '/api/es/items/entries/ids?query=' + encodeURIComponent(JSON.stringify(fraga)));
      if (!ids || !ids.length) return { fel: Object.keys(fel).length ? fel : undefined, meddelande: 'Ingen artikel hittades. Kontrollera ARTIKEL (exakt kod, stora och små bokstäver) och LAGER.' };
      if (ids.length > 1) {
        const lagren = [];
        for (const x of ids) { const e = await hamta('lager', `/api/es/items/entries/${x}`); lagren.push({ id: x, lager: e?.warehouseName }); }
        return { meddelande: 'Artikeln finns i flera lager. Sätt LAGER eller ID och kör igen.', lagren };
      }
      id = String(ids[0]);
    }
    if (!id) {
      return 'Öppna artikelns detaljvy i Go (/go/item-details?id=...), eller sätt ID eller ARTIKEL i skriptet och kör det på en inloggad ES-sida.';
    }
    const goLage = paGo && new URLSearchParams(location.search).get('id') === id;

    const falt = {};
    let egnaFalt = {};
    let artikel = { id };
    let forslag;
    let larm = [];
    let post = null;

    if (goLage) {
      status('väntar på rutorna i Go');
      // Rutorna laddar efter sidan. Vänta upp till 10 sekunder på att fälten har värden.
      for (let i = 0; i < 20 && !document.querySelector('[data-unique-id="item-details-field-replenishment-order-level"] .value'); i++) {
        await new Promise(r => setTimeout(r, 500));
      }
      const titel = document.querySelector('es-title-bar');
      const rader = titel ? titel.innerText.split('\n').map(s => s.trim()).filter(s => s && !/^[a-z_]+$/.test(s)) : [];
      artikel = { id, kod: rader[0], beskrivning: rader[1], lager: rader[2], leverantor: rader[4] };

      // Standardfälten har ett id. Kundens egna fält (custom-fields-*) får kundens etikett som nyckel i stället.
      document.querySelectorAll('es-labeled-value').forEach(f => {
        const fid = (f.dataset.uniqueId || '').replace(/^item-details-field-/, '');
        const etikett = text(f.querySelector('.label'));
        const varde = text(f.querySelector('.value'));
        if (fid.startsWith('custom-fields-')) egnaFalt[etikett || fid] = varde;
        else if (fid && !(fid in falt)) falt[fid] = varde;
      });
      // Policyns namn har inget id. Läs det på etiketten.
      document.querySelectorAll('[data-unique-id="tile-inventoryPolicy"] es-labeled-value').forEach(f => {
        if (text(f.querySelector('.label')) === 'Inventory policy') falt['inventory-policy'] = text(f.querySelector('.value'));
      });

      // Recommended orders är första tabellen i rutan Orders.
      const ordrar = document.querySelector('[data-unique-id="tile-orders"] .ag-root-wrapper');
      forslag = ordrar ? [...ordrar.querySelectorAll('.ag-center-cols-container .ag-row')].map(r => {
        const rad = {};
        r.querySelectorAll('.ag-cell[col-id]').forEach(c => {
          const kol = c.getAttribute('col-id');
          if (!/custom-actions|checkbox/.test(kol)) rad[kol] = text(c);
        });
        return rad;
      }) : [];
      larm = [...document.querySelectorAll('[data-unique-id^="item-summary-alert-button-"]')].map(b => text(b));
    } else {
      status('läser artikeln från API:t');
      post = await hamta('artikel', `/api/es/items/entries/${id}`);
      if (post) {
        artikel = { id, kod: post.itemCode, beskrivning: post.description, lager: post.warehouseName, leverantor: post.supplier?.name };
        // Fältens id i Go motsvarar sökvägarna i API:t: replenishment.orderLevel → replenishment-order-level.
        const kebab = s => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
        const platta = (o, vag) => Object.entries(o || {}).forEach(([k, v]) => {
          const nyckel = vag ? `${vag}-${kebab(k)}` : kebab(k);
          if (v && typeof v === 'object' && !Array.isArray(v)) platta(v, nyckel);
          else if (!Array.isArray(v)) falt[nyckel] = v;
        });
        ['details', 'forecast', 'policy', 'replenishment', 'seasonality', 'stock', 'supplier', 'riskOfRunOut']
          .forEach(k => platta(post[k], kebab(k)));
        if (post.policy?.name != null) falt['inventory-policy'] = post.policy.name;
        if (post.excessThreshold != null) falt['excess-threshold'] = post.excessThreshold;
        egnaFalt = post.customFields || {};
        larm = (post.alerts || []).map(a => a.type || a.name || a);
      }
    }

    status('hämtar historik, simulering och avvikelser');
    const [tidslinje, hist, sim, io, just] = await Promise.all([
      hamta('manader', `/api/es/items/entries/${id}/timeline?pastPeriods=24&futurePeriods=18`),
      hamta('perAr', `/api/es/demand-and-forecast/demand/history/${id}`),
      hamta('simulering', `/api/es/stock-prediction-and-future-orders?numberOfMonths=6&itemId=${id}`),
      hamta('oppnaIO', `/api/es/items/${id}/open-placed-orders`),
      hamta('avvikelser', `/api/es/items/entries/${id}/adjustments/replenishment`),
    ]);

    const avrunda = v => (typeof v === 'number' ? Math.round(v * 10) / 10 : v);
    const utanTomma = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== false));

    const nu = tidslinje?.currentPeriod;
    const perioder = (tidslinje?.timeline || []).map(p => ({
      period: p.period,
      efterfragan: p.demand?.value ?? null,
      flaggad: !!p.demand?.flag?.effective,
      plock: p.picks ?? null,
      prognos: avrunda(p.forecast?.effective),
      systemprognos: avrunda(p.forecast?.system),
      osakerhet: avrunda(p.forecastUncertainty),
    }));
    const manader = perioder.map(utanTomma);

    // Nyckeltal. F12 räknas från månaden efter innevarande. Efterfrågan räknas på hela månader före innevarande.
    const summa = (lista, f) => Math.round(lista.reduce((s, p) => s + (p[f] || 0), 0));
    const iNu = perioder.findIndex(p => p.period === nu);
    const fram = iNu >= 0 ? perioder.slice(iNu + 1, iNu + 13) : [];
    const bak = iNu >= 0 ? perioder.slice(Math.max(0, iNu - 12), iNu) : [];
    const bakForeg = iNu >= 0 ? perioder.slice(Math.max(0, iNu - 24), Math.max(0, iNu - 12)) : [];
    const dagar = sim?.stockPrediction?.timeline || [];
    const brist = dagar.find(d => d.stockBalance <= 0);
    const nyckeltal = {
      f12: fram.length === 12 ? summa(fram, 'prognos') : null,
      efterfragan12: bak.length === 12 ? summa(bak, 'efterfragan') : null,
      efterfraganForeg12: bakForeg.length === 12 ? summa(bakForeg, 'efterfragan') : null,
      forstaBrist: brist ? brist.date : null,
      prognosJusterad: perioder.some(p => p.prognos != null && p.systemprognos != null && p.prognos !== p.systemprognos),
      flaggadeManader: perioder.filter(p => p.flaggad).map(p => p.period),
    };

    // Gällande värde mot systemets. Svaret har formen { bufferStock: { system, effective, adjustment? }, ... }.
    const avvikelser = Object.entries(just || {})
      .filter(([, v]) => v && v.system !== v.effective)
      .map(([parameter, v]) => utanTomma({ parameter, system: avrunda(v.system), gallande: avrunda(v.effective),
        logik: v.adjustment?.logic, varde: v.adjustment?.value }));

    const perAr = hist?.demands
      ? Object.fromEntries(Object.entries(hist.demands).map(([ar, lista]) => [ar, lista.reduce((s, x) => s + (x.demand || 0), 0)]))
      : null;

    // Simuleringen kommer per dag. Behåll en punkt i veckan, plus dagar då en leverans kommer in.
    const simulering = dagar.filter((d, i) => i % 7 === 0 || (i > 0 && d.stockDue < dagar[i - 1].stockDue)).map(d => ({
      datum: d.date, saldo: d.stockBalance, orderLevel: d.orderLevel, bufferStock: avrunda(d.bufferStock),
      overlagergrans: d.excessThreshold, effektivt: d.effectiveStock, vantas: d.stockDue,
    }));

    return {
      lage: goLage ? 'go' : 'api', sida: LAGE_NAMN[LAGE], artikel, falt, egnaFalt, forslag, oppnaIO: io, avvikelser, nyckeltal,
      nuvarandePeriod: nu, manader, perAr, simulering, framtida: sim?.futureOrders || [], larm, fel,
      obs: goLage ? undefined : 'API-läge: Recommended orders läses inte. Läs förslaget i Recommended orders i Classic.',
    };
  };

  // Starta och läs av.
  const tillstand = window[UT] = { klar: false, status: 'startat', startad: new Date().toISOString() };
  const status = s => { tillstand.status = s; };
  const jobb = arbete(status).then(
    r => { tillstand.resultat = r; tillstand.status = 'klar'; },
    e => { tillstand.fel = String((e && e.message) || e); tillstand.status = 'fel'; },
  ).finally(() => { tillstand.klar = true; });
  if (VANTA) return jobb.then(() => tillstand.resultat ?? tillstand.fel);
  return `startat i ${LAGE_NAMN[LAGE]}. Läs av med JSON.stringify(window.${UT}) tills klar är true.`;
})()
