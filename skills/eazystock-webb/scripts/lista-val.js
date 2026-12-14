// lista-val.js: listar valfälten (input-t-select) på den aktuella ES-sidan med valda värden och alternativ.
// Skicka hela filen som `text` till javascript_tool. Skriptet läser bara och ändrar ingenting.
// Verifierat mot NES 26.20.0. Använd det till exempel för att se vilka larmtyper som finns i Alert type.
// Resultat: [{ etikett, id, valda, alternativ, sokbar }]
// sokbar = true betyder att listan hämtar fler alternativ från servern när man skriver,
// så `alternativ` kan vara ofullständig.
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
  // Tecken i Unicodes privata område (\p{Co}) är ikoner från ES ikontypsnitt, inte text.
  const ren = s => (s || '').replace(/\p{Co}/gu, '').replace(/\s+/g, ' ').trim();
  const html2text = h => ren(new DOMParser().parseFromString(h || '', 'text/html').body.textContent);
  const json = (s, reserv) => { try { return JSON.parse(s); } catch (e) { return reserv; } };

  // Etiketten: samma .cell-content, eller i sökfiltret raden ovanför på samma kolumnposition.
  const etikettFor = komp => {
    const cell = komp.closest('.cell-content');
    if (cell) return ren((cell.querySelector(':scope > label.field-lbl') || {}).textContent);
    const plats = komp.closest('.field');
    const rad = plats && plats.parentElement;
    const ovan = rad && rad.previousElementSibling;
    const lbl = ovan && ovan.children[[...rad.children].indexOf(plats)];
    return lbl && lbl.matches('label') ? ren(lbl.textContent) : '';
  };

  return [...document.querySelectorAll('span.input.input-t-select')]
    .filter(k => !k.closest('.dt-pager'))
    .map(komp => {
      const dolt = komp.querySelector(':scope > input[type=hidden]');
      if (!dolt) return null;
      const tolkat = json(dolt.value, dolt.value);
      const ids = Array.isArray(tolkat) ? tolkat : (tolkat === '' || tolkat == null ? [] : [tolkat]);
      const alternativ = (json(dolt.dataset.preloaded, {}).nodes || []).map(n => ({ id: n.node.id, text: html2text(n.node.labelHtml) }));
      const namn = id => (alternativ.find(a => a.id === id) || { text: String(id) }).text;
      return {
        etikett: etikettFor(komp),
        id: dolt.id,
        valda: ids.map(namn),
        alternativ: alternativ.map(a => a.text),
        sokbar: dolt.hasAttribute('data-searchable') || dolt.hasAttribute('data-min-search-length'),
      };
    })
    .filter(Boolean);
})()
