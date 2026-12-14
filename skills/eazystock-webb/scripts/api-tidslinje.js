// api-tidslinje.js: efterfrågan och prognos per månad för några artiklar via ES interna API. Körs med
// javascript_tool i en inloggad ES-flik. Läser bara, bara GET. Verifierat mot NES 26.20.0. Se references/api.md.
//
// Ändra konstanterna och skicka hela filen som `text`:
//   ARTIKLAR   artikelnummer (itemCode). Finns artikeln i flera lager kommer en rad per lager.
//   BAKAT      antal månader efterfrågan bakåt (högst 24 har testats)
//   SPARA_SOM  null, eller en nyckel ('fore', 'efter') för att spara resultatet i localStorage. Använd det före och
//              efter en omräkning (Single item processing), eftersom variabler i window försvinner vid navigering.
//   JAMFOR     null, eller en sparad nyckel att jämföra med. Ger prognos12Fore och andring per artikel.
//   RENSA      true tar bort alla sparade nycklar från skriptet efteråt.
//
// Resultat per artikel: { itemCode, warehouse, demandType, trend, trendPct, f12, efterfragan12, foreg12,
//   halvar2 (senaste 6 mån × 2), prognos12 (summa forecast.system 12 mån framåt), efterfragan: [...], prognos: [...] }.
//
// Starta och läs av: Claude in Chrome returnerade {} för skript som returnerar ett promise. Skriptet startar därför
// arbetet och returnerar direkt. Läs av i ett nytt anrop med JSON.stringify(window.__esTidslinje) tills `klar` är
// true. Resultatet står i `resultat`. VANTA = true ger det gamla beteendet (ett promise). SPARA_SOM och JAMFOR
// använder localStorage som förut. Starta-och-läs-av-läget i det här skriptet är inte provkört mot NES.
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
  const UT = '__esTidslinje';
  const VANTA = false;
  const ARTIKLAR = ['ARTIKEL1', 'ARTIKEL2'];
  const BAKAT = 24;
  const SPARA_SOM = null;
  const JAMFOR = null;
  const RENSA = false;
  const PREFIX = 'esTidslinje:';

  const arbete = async status => {
    const hamta = async u => {
      const r = await fetch(u, { headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    };
    const sum = a => a.reduce((x, y) => x + (y || 0), 0);

    const ids = await hamta('/api/es/items/entries/ids?query=' + encodeURIComponent(JSON.stringify({ itemCode: ARTIKLAR })));
    const ut = [];
    for (const id of ids) {
      status('läser ' + (ut.length + 1) + ' av ' + ids.length);
      const e = await hamta('/api/es/items/entries/' + id);
      const t = await hamta('/api/es/items/entries/' + id + '/timeline?pastPeriods=' + BAKAT + '&futurePeriods=13');
      const nu = t.currentPeriod || (t.timeline.find(p => p.forecast) || {}).period;
      const bak = t.timeline.filter(p => p.period < nu);
      const fram = t.timeline.filter(p => p.period >= nu).slice(0, 12);
      const d = bak.map(p => p.demand?.value || 0);
      const prog = fram.map(p => +(p.forecast?.system || 0).toFixed(1));
      const trend = e.details?.trend ?? null, f12 = e.forecastForNextYear;
      ut.push({
        itemCode: e.itemCode, warehouse: e.warehouseName, demandType: e.forecast?.demandType,
        trend, trendPct: trend != null && f12 > 0 ? +(trend / (f12 / 12) * 100).toFixed(2) : null,
        f12: Math.round(f12), efterfragan12: sum(d.slice(-12)), foreg12: d.length >= 24 ? sum(d.slice(-24, -12)) : null,
        halvar2: sum(d.slice(-6)) * 2, prognos12: Math.round(sum(prog)),
        forstaPeriod: bak[0]?.period, efterfragan: d, prognosFran: fram[0]?.period, prognos: prog,
      });
    }

    if (JAMFOR) {
      const fore = JSON.parse(localStorage.getItem(PREFIX + JAMFOR) || '[]');
      ut.forEach(r => {
        const f = fore.find(x => x.itemCode === r.itemCode && x.warehouse === r.warehouse);
        if (f) { r.prognos12Fore = f.prognos12; r.andring = r.prognos12 - f.prognos12; r.prognosFore = f.prognos; }
      });
    }
    if (SPARA_SOM) localStorage.setItem(PREFIX + SPARA_SOM, JSON.stringify(ut));
    if (RENSA) Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).forEach(k => localStorage.removeItem(k));
    const saknas = ARTIKLAR.filter(a => !ut.some(r => r.itemCode === a));
    return { artiklar: ut, saknas: saknas.length ? saknas : undefined };
  };

  // Starta och läs av.
  const tillstand = window[UT] = { klar: false, status: 'startat', startad: new Date().toISOString() };
  const jobb = arbete(s => { tillstand.status = s; }).then(
    r => { tillstand.resultat = r; tillstand.status = 'klar'; },
    e => { tillstand.fel = String((e && e.message) || e); tillstand.status = 'fel'; },
  ).finally(() => { tillstand.klar = true; });
  if (VANTA) return jobb.then(() => tillstand.resultat ?? tillstand.fel);
  return 'startat i ' + LAGE_NAMN[LAGE] + '. Läs av med JSON.stringify(window.' + UT + ') tills klar är true.';
})()
