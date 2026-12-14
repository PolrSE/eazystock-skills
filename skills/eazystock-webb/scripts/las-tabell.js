// las-tabell.js: läser resultattabellerna på den aktuella ES-sidan.
// Skicka hela filen som `text` till javascript_tool. Skriptet läser bara och ändrar ingenting.
// Verifierat mot NES 26.20.0 (RichFaces-tabeller, table.rf-dt).
// Resultat per tabell: { id, kolumner, rader, antalRaderPaSidan, sida, summering }
// Tabellen visar en sida i taget (standard 50 rader). `sida` visar om det finns fler sidor.
// `summering` är texten ovanför tabellen. Klicka "Click to show full summary" för hela antalet.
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
  const MAX_RADER = 200;
  // Tecken i Unicodes privata område (\p{Co}) är ikoner från ES ikontypsnitt, inte text.
  const ren = s => (s || '').replace(/\p{Co}/gu, '').replace(/\s+/g, ' ').trim();

  return [...document.querySelectorAll('table.rf-dt')]
    .filter(t => t.id && t.getClientRects().length && !t.parentElement.closest('table.rf-dt'))
    .map(t => {
      // Varje artikel har en synlig rad (…:N:row) och en dold detaljrad. Ta bara de synliga.
      const rader = [...(t.tBodies[0] ? t.tBodies[0].rows : [])].filter(r => /:\d+:row$/.test(r.id));
      // Kolumnrubrik via id: cellen …:table1:0:KOLUMN hör till rubriken …:table1:KOLUMN.
      const rubrikFor = td => {
        const m = td.id.match(/^(.*):\d+:([^:]+)$/);
        const th = m && document.getElementById(`${m[1]}:${m[2]}`);
        return th ? ren(th.textContent) : '';
      };
      const forsta = rader[0];
      const namn = forsta
        ? [...forsta.cells].map((td, i) => rubrikFor(td) || `kolumn ${i + 1}`)
        : [...(t.tHead ? t.tHead.rows[t.tHead.rows.length - 1].cells : [])].map(th => ren(th.textContent));
      // Samma rubrik två gånger får ett löpnummer, så att inget värde skrivs över.
      const kolumner = namn.map((n, i) => (namn.indexOf(n) === i ? n : `${n} (${i + 1})`));
      const behallare = t.closest('.dt-container') || t.parentElement;
      const pager = behallare.querySelector('.dt-pager');
      const aktuell = pager && pager.querySelector('.dt-page.current');
      const sista = pager && pager.querySelector('.dt-page-last');
      const totals = document.getElementById(`${t.id}:totalsGrid`);
      return {
        id: t.id,
        kolumner,
        antalRaderPaSidan: rader.length,
        sida: pager ? {
          aktuell: aktuell ? ren(aktuell.textContent) : '',
          flerSidor: !!sista && !sista.classList.contains('disabled'),
        } : null,
        summering: totals ? ren(totals.innerText) : '',
        rader: rader.slice(0, MAX_RADER).map(r => Object.fromEntries([...r.cells].map((td, i) => [kolumner[i], ren(td.innerText)]))),
      };
    });
})()
