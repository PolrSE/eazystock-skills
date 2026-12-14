// las-go-tabell.js: läser tabellen på en sida i ES nya gränssnitt Go (/go/...).
// Skicka hela filen som `text` till javascript_tool. Skriptet läser bara och ändrar ingenting.
// Verifierat mot Go i NES 26.20.0. Go är Angular Material med AG Grid, inte samma uppbyggnad som det klassiska
// gränssnittet (för det, använd las-tabell.js).
// Resultat: { kolumner: [{ id, rubrik }], rader: [{ <col-id>: värde }], flikar: [...], sida, poster }
// AG Grid ritar bara de rader och kolumner som syns. Med 25 rader per sida kommer alla rader med, men vid många
// kolumner kan de längst till höger saknas. Jämför `kolumner` med vad du väntar dig.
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
  const KRAVER = ['go'];
  if (!KRAVER.includes(LAGE)) {
    const gor = {
      inloggning: 'Be användaren logga in och kör igen.',
      'go-sparrat': 'Kontot saknar roller för Go (EazyStock Evolution), det ordnar EazyStock support.'
        + (KRAVER.includes('classic') ? ' Öppna Classic (/views/...) och kör igen.' : ' Använd Classic-varianten av skriptet.'),
    }[LAGE] || `Skriptet fungerar bara i ${KRAVER.map(l => LAGE_NAMN[l]).join(' och ')}. Öppna rätt vy och kör igen.`;
    return { lage: LAGE, fel: `Fel läge: sidan är ${LAGE_NAMN[LAGE]}. ${gor}` };
  }
  // Ikoner är Material-ligaturer (t.ex. "edit", "drag_indicator") och syns som text. Ta bort dem innan texten läses.
  const text = el => {
    if (!el) return '';
    const kopia = el.cloneNode(true);
    kopia.querySelectorAll('mat-icon, .material-icons, .material-symbols-outlined, .mat-icon').forEach(i => i.remove());
    return (kopia.textContent || '').replace(/\s+/g, ' ').trim();
  };

  const grid = document.querySelector('.ag-root-wrapper');
  if (!grid) return 'Ingen AG Grid-tabell på sidan. Vänta tills tabellen har laddat och kör igen.';

  const kolumner = [...grid.querySelectorAll('.ag-header-cell[col-id]')]
    .map(h => ({ id: h.getAttribute('col-id'), rubrik: text(h) }))
    .filter(k => k.rubrik || !/checkbox|actions/.test(k.id));

  // En rad är uppdelad på flera behållare (fäst vänster, mitten, fäst höger). Slå ihop dem på row-index.
  const rader = new Map();
  grid.querySelectorAll('.ag-row[row-index]').forEach(r => {
    const i = Number(r.getAttribute('row-index'));
    const rad = rader.get(i) || {};
    r.querySelectorAll('.ag-cell[col-id]').forEach(c => {
      const id = c.getAttribute('col-id');
      if (/checkbox|custom-actions/.test(id)) return;
      rad[id] = text(c);
      const lank = c.querySelector('a[href]');
      if (lank) rad[`${id}__lank`] = lank.getAttribute('href');
    });
    rader.set(i, rad);
  });

  // Statusflikar ovanför tabellen, t.ex. All / Pending / Confirmed på Order lines. De är mat-button-toggle med
  // etiketten i .tab-label och antalet bredvid. `vald` är fliken som tabellen visar.
  // Filterpanelens val (Any/Yes/No) är också mat-button-toggle men saknar .tab-label.
  const flikar = [...document.querySelectorAll('mat-button-toggle')].filter(t => t.querySelector('.tab-label')).map(t => {
    const namn = text(t.querySelector('.tab-label'));
    return { namn, antal: text(t).slice(namn.length).trim(), vald: t.classList.contains('mat-button-toggle-checked') };
  });

  // Sidinformation: "Page 1 of N" och "1 - 25 of N records".
  let pager = document.querySelector('[data-unique-id=paginator-navigation-first]');
  for (let i = 0; pager && i < 6 && !/records/i.test(pager.innerText || ''); i++) pager = pager.parentElement;
  // Läs det minsta element som bara innehåller texten. Hela sidfoten klistrar ihop "Records per page 25" och
  // "1 - 25" till "251 - 25".
  const del = monster => pager ? [...pager.querySelectorAll('*')].map(text).find(t => monster.test(t)) || '' : '';
  const sida = del(/^Page \d[\d,]* of \d[\d,]*$/);
  const poster = del(/^\d[\d,]* - \d[\d,]* of \d[\d,]* records?$/);

  return { lage: LAGE, kolumner, rader: [...rader.keys()].sort((a, b) => a - b).map(k => rader.get(k)), flikar, sida, poster };
})()
