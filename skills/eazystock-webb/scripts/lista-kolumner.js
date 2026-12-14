// lista-kolumner.js: listar alla kolumner i dialogen Column configuration (Items i Classic och andra listor med
// kugghjul). Öppna dialogen med kugghjulet ovanför tabellen först och skicka sedan hela filen som `text` till
// javascript_tool. Läser bara. Stäng dialogen med krysset efteråt (Save sparar användarens kolumnval).
// Verifierat mot NES 26.20.0.
//
// Resultat: { antal, synliga: [...], grupper: { <grupp>: [kolumn, ...] } }. Kolumnerna heter "Grupp > Kolumn" i
// dialogen. `synliga` är de som står i listan Visible.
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
  const re = /^([A-Z][A-Za-z ]+?)\s*>\s*(.+)$/;
  const lov = [...document.querySelectorAll('li,option,div,span')]
    .filter(e => e.offsetParent && re.test(e.textContent.trim()) && ![...e.children].some(c => re.test(c.textContent.trim())));
  const kolumner = [...new Set(lov.map(e => e.textContent.trim()))];
  if (!kolumner.length) return 'Hittar ingen kolumnlista. Öppna Column configuration med kugghjulet först.';
  // Visible-listan är den som ligger närmast rubriken "Visible".
  const rubrik = [...document.querySelectorAll('*')].find(e => e.offsetParent && e.childElementCount === 0 && e.textContent.trim() === 'Visible');
  let synliga = [];
  if (rubrik) {
    let p = rubrik.parentElement;
    for (let i = 0; i < 4 && p; i++, p = p.parentElement) {
      const t = lov.filter(e => p.contains(e)).map(e => e.textContent.trim());
      if (t.length) { synliga = [...new Set(t)]; break; }
    }
  }
  const grupper = {};
  kolumner.forEach(k => { const [, g, n] = k.match(re); (grupper[g] = grupper[g] || []).push(n); });
  return { lage: LAGE, antal: kolumner.length, synliga, grupper };
})()
