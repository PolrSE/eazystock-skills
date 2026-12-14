// las-falt.js: läser etikett och värde för alla fält på den aktuella ES-sidan.
// Skicka hela filen som `text` till javascript_tool. Skriptet läser bara och ändrar ingenting.
// Verifierat mot NES 26.20.0 (JSF/RichFaces med Syncrons egna komponenter, inte PrimeFaces).
// Resultat: { falt: [{ flik, sektion, etikett, varde, typ, hjalp, id }], ejLaddadeFlikar: [...] }
// Bara den aktiva flikens innehåll finns i sidan. ES hämtar det när fliken klickas och tar bort det när man byter
// flik. Klicka därför varje flik i `ejLaddadeFlikar` och kör skriptet efter varje klick.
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

  // Fliksökväg, t.ex. "Forecasting › Statistical forecast › Parameters and limits".
  const flikFor = el => {
    const delar = [];
    for (let c = el; c; c = c.parentElement) {
      const lista = c.parentElement;
      if (!c.id || !lista || !lista.classList.contains('tabs-content')) continue;
      const namn = c.id.split(':').pop();
      const rubrik = lista.parentElement.querySelector(`:scope > .tabs-hdr-list > .tab-item[data-content="${CSS.escape(namn)}"]`);
      if (rubrik) delar.unshift(ren(rubrik.textContent));
    }
    return delar.join(' › ');
  };

  // Närmaste sektionsrubrik (.section) ovanför fältet inom samma flik.
  const sektionFor = el => {
    for (let c = el.parentElement; c && !c.classList.contains('tabs-content'); c = c.parentElement) {
      const h = c.querySelector(':scope > .section');
      if (h) return ren(h.textContent);
    }
    return '';
  };

  // En komponent: span.input med klassen input-t-<typ> (select, text, date, lookup …).
  const lasKomponent = komp => {
    const typ = ([...komp.classList].find(k => k.startsWith('input-t-')) || 'input-t-okand').slice(8);
    const dolt = komp.querySelector(':scope > input[type=hidden]');
    if (typ === 'select' && dolt) {
      // Det dolda fältet bär valda id:n som JSON, data-preloaded bär id → etikett.
      const tolkat = json(dolt.value, dolt.value);
      const ids = Array.isArray(tolkat) ? tolkat : (tolkat === '' || tolkat == null ? [] : [tolkat]);
      const noder = (json(dolt.dataset.preloaded, {}).nodes || []).map(n => n.node);
      const namn = id => { const n = noder.find(x => x.id === id); return n ? html2text(n.labelHtml) : String(id); };
      const visat = komp.querySelector('.input-value');
      if (ids.length > 1) return { varde: ids.map(namn), typ: 'flerval', id: dolt.id };
      const text = visat && !visat.classList.contains('prompt') ? ren(visat.textContent) : '';
      return { varde: text || (ids.length ? namn(ids[0]) : ''), typ: 'lista', id: dolt.id };
    }
    const k = komp.querySelector('input:not([type=hidden]), textarea, select');
    if (k && k.type === 'checkbox') return { varde: k.checked, typ: 'kryssruta', id: k.id };
    if (k) return { varde: k.value, typ, id: k.id };
    return { varde: ren(komp.textContent), typ, id: komp.id };
  };

  const lasVarde = falt => {
    // Yttersta komponenterna i fältet. Ett datumintervall (From–To) är två komponenter.
    const komps = [...falt.querySelectorAll('span.input')].filter(k => !k.parentElement.closest('span.input'));
    if (komps.length === 1) return lasKomponent(komps[0]);
    if (komps.length > 1) {
      const delar = komps.map(lasKomponent);
      return { varde: delar.map(d => d.varde), typ: `${delar[0].typ} (${delar.length} delar)`, id: delar[0].id };
    }
    const k = falt.querySelector('input:not([type=hidden]), select, textarea');
    if (k) return { varde: k.type === 'checkbox' ? k.checked : k.value, typ: k.type || k.tagName.toLowerCase(), id: k.id };
    const medId = falt.querySelector('[id]');
    return { varde: ren(falt.textContent), typ: 'skrivskyddad', id: medId ? medId.id : '' };
  };

  // Fältet som hör till en etikett. Två layouter förekommer:
  // 1. Formulär: etikett och fält i samma .cell-content.
  // 2. Sökfilter: etiketterna i en rad, fälten i nästa rad på samma kolumnposition.
  const faltFor = lbl => {
    const cell = lbl.closest('.cell-content');
    if (cell) return cell.querySelector(':scope > .field');
    const rad = lbl.parentElement;
    const nasta = rad && rad.nextElementSibling;
    if (!nasta) return null;
    const plats = nasta.children[[...rad.children].indexOf(lbl)];
    return plats && (plats.matches('.field') ? plats : plats.querySelector('.field'));
  };

  const falt = [];
  document.querySelectorAll('label.field-lbl').forEach(lbl => {
    const etikett = ren(lbl.textContent);
    const f = etikett && faltFor(lbl);
    if (!f) return;
    const tips = lbl.querySelector('[data-sync-tooltip]');
    falt.push({
      flik: flikFor(lbl),
      sektion: sektionFor(lbl),
      etikett,
      ...lasVarde(f),
      hjalp: tips ? (json(tips.getAttribute('data-sync-tooltip'), {}).text || []).join(' ') : '',
    });
  });

  // Flikar vars innehåll inte är laddat än.
  const ejLaddadeFlikar = [...document.querySelectorAll('.sy-tabs > .tabs-hdr-list > .tab-item')]
    .filter(t => {
      const innehall = t.closest('.sy-tabs').querySelector(`:scope > .tabs-content > [id$=":${CSS.escape(t.dataset.content)}"]`);
      return !innehall || !innehall.querySelector('label.field-lbl, table');
    })
    .map(t => flikFor(t) ? `${flikFor(t)} › ${ren(t.textContent)}` : ren(t.textContent));

  return { lage: LAGE, falt, ejLaddadeFlikar };
})()
