// las-go-falt.js: läser artikelns detaljvy i ES nya gränssnitt Go (/go/item-details?id=...).
// Skicka hela filen som `text` till javascript_tool. Skriptet läser bara och ändrar ingenting.
// Verifierat mot Go i NES 26.20.0. Detaljvyn är Go:s motsvarighet till Worksheet i det klassiska gränssnittet.
// Resultat: { rubrik: [...], rutor: [{ id, rubrik, falt: [{ id, etikett, varde }] }], sammanfattning: [...] }
// Rutorna (tiles) har data-unique-id "tile-<namn>", t.ex. tile-generalInfo, tile-stockOverview. Fälten är
// es-labeled-value med data-unique-id "item-details-field-<grupp>-<fält>". Kundens egna fält heter
// custom-fields-group-one/-two och custom-fields-free-text-one ... -ten, med kundens etiketter.
// Diagram (Demand and forecast, Stock prediction) och tabellen i Orders läses inte här. Orders är AG Grid,
// använd las-go-tabell.js om du behöver raderna.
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
  // Ikoner är Material-ligaturer och syns som text ("edit", "help_outline"). Ta bort dem innan texten läses.
  const text = el => {
    if (!el) return '';
    const kopia = el.cloneNode(true);
    kopia.querySelectorAll('mat-icon, .material-icons, .material-symbols-outlined, .mat-icon').forEach(i => i.remove());
    return (kopia.textContent || '').replace(/\s+/g, ' ').trim();
  };

  const rutor = [...document.querySelectorAll('.grid-stack-item[data-unique-id^="tile-"]')].map(t => ({
    id: t.dataset.uniqueId.replace(/^tile-/, ''),
    rubrik: text(t.querySelector('.tile-header .title')),
    falt: [...t.querySelectorAll('es-labeled-value')].map(f => ({
      id: (f.dataset.uniqueId || '').replace(/^item-details-field-/, ''),
      etikett: text(f.querySelector('.label')),
      varde: text(f.querySelector('.value')),
    })),
  }));
  if (!rutor.length) return 'Inga rutor hittades. Är du på /go/item-details och har sidan laddat klart?';

  // Sidhuvudet (es-title-bar): artikelkod, beskrivning, lager och standardleverantör, en rad per del.
  const titel = document.querySelector('es-title-bar');
  const rubrik = titel ? titel.innerText.split('\n').map(s => s.trim()).filter(s => s && !/^[a-z_]+$/.test(s)) : [];

  // Sammanfattningen till höger: larm för artikeln och vilka justeringar som finns.
  const sammanfattning = [...document.querySelectorAll('[data-unique-id^="item-summary-alert-button-"], [data-unique-id^="summary-button-"]')]
    .map(b => ({ id: b.dataset.uniqueId, text: text(b), aktiv: !b.disabled }));

  return { lage: LAGE, rubrik, rutor, sammanfattning };
})()
