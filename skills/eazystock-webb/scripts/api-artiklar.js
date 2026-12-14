// api-artiklar.js: hämtar artiklar via ES interna API (/api/es/items/entries) och plockar ut valda fält. Körs med
// javascript_tool i en flik där användaren är inloggad i ES (Classic eller Go). Läser bara, bara GET.
// Verifierat mot NES 26.20.0. API:t är odokumenterat, se references/api.md.
//
// Ändra konstanterna nedan och skicka hela filen som `text`:
//   FRAGA   urvalet, nycklar = fältsökvägar, t.ex. { 'forecast.demandType': ['FAST','ERRATIC'], 'replenishment.stocked': true }
//           eller { itemCode: ['A1','B2'] } eller { itemCode: 'ABC*' }. {} = alla artiklar.
//   FALT    fält att ta med per artikel (punktsökväg). trendPct räknas fram: trend / (forecastForNextYear / 12) * 100.
//   FILTER  valfri funktion på den färdiga raden, t.ex. r => r.forecastForNextYear > 0
//   MAX     högsta antal artiklar att läsa (skydd mot att läsa hela lagret av misstag)
//   POOL    antal parallella anrop
//
// Resultat: { traffar, lasta, fel, efterFilter, perEfterfragetyp, trendPct: { median, p90, p99, max }, topp }.
// Alla rader sparas i window.__esArtiklarRader. Returnerar inga URL:er.
//
// Starta och läs av: Claude in Chrome returnerade {} för skript som returnerar ett promise. Skriptet startar därför
// arbetet och returnerar direkt. Läs av i ett nytt anrop med JSON.stringify(window.__esArtiklar) tills `klar` är
// true. Resultatet står i `resultat`, förloppet i `status`. VANTA = true ger det gamla beteendet (ett promise).
// Starta-och-läs-av-läget i det här skriptet är inte provkört mot NES.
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
  const UT = '__esArtiklar';
  const VANTA = false;
  const FRAGA = { 'forecast.demandType': ['FAST', 'ERRATIC'] };
  const FALT = ['itemCode', 'description', 'forecast.demandType', 'details.trend', 'forecastForNextYear',
    'policy.name', 'replenishment.stocked', 'stock.balance', 'alerts'];
  const FILTER = r => r.forecastForNextYear > 0;
  const MAX = 5000;
  const POOL = 6;
  const TOPP = 15;

  const arbete = async status => {
    const hamta = async u => {
      const r = await fetch(u, { headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    };
    const dig = (o, p) => p.split('.').reduce((x, k) => (x == null ? x : x[k]), o);

    let ids;
    try { ids = await hamta('/api/es/items/entries/ids?query=' + encodeURIComponent(JSON.stringify(FRAGA))); }
    catch (e) { return 'Frågan misslyckades (' + e.message + '). Kontrollera nycklarna i FRAGA och att du är inloggad.'; }
    const urval = ids.slice(0, MAX);
    status('läser 0 av ' + urval.length);

    const rader = []; let fel = 0, i = 0;
    await Promise.all(Array.from({ length: POOL }, async () => {
      while (i < urval.length) {
        const id = urval[i++];
        try {
          const e = await hamta('/api/es/items/entries/' + id);
          const r = { id };
          FALT.forEach(f => { let v = dig(e, f); if (f === 'alerts' && Array.isArray(v)) v = v.map(a => a.type || a.name || a).join(','); r[f.split('.').pop()] = v; });
          const t = dig(e, 'details.trend'), f12 = e.forecastForNextYear;
          r.trendPct = t != null && f12 > 0 ? +(t / (f12 / 12) * 100).toFixed(2) : null;
          rader.push(r);
        } catch (err) { fel++; }
        status('läser ' + (rader.length + fel) + ' av ' + urval.length);
      }
    }));

    const kvar = FILTER ? rader.filter(FILTER) : rader;
    window.__esArtiklarRader = kvar;
    const per = {}; kvar.forEach(r => { const k = r.demandType || '?'; per[k] = (per[k] || 0) + 1; });
    const tp = kvar.map(r => r.trendPct).filter(v => v != null).map(Math.abs).sort((a, b) => a - b);
    const q = p => tp.length ? tp[Math.min(tp.length - 1, Math.floor(p * tp.length))] : null;
    const topp = [...kvar].filter(r => r.trendPct != null).sort((a, b) => Math.abs(b.trendPct) - Math.abs(a.trendPct)).slice(0, TOPP)
      .map(r => ({ itemCode: r.itemCode, demandType: r.demandType, trend: r.trend, f12: Math.round(r.forecastForNextYear), trendPct: r.trendPct }));
    return {
      traffar: ids.length, lasta: rader.length, fel, efterFilter: kvar.length, perEfterfragetyp: per,
      trendPct: { median: q(0.5), p90: q(0.9), p99: q(0.99), max: tp[tp.length - 1] ?? null }, topp,
      obs: ids.length > MAX ? 'Bara de första ' + MAX + ' lästes. Höj MAX eller snäva in FRAGA.' : undefined,
    };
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
