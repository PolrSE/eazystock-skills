// classic.js: klickar och läser i ES Classic utan ett varv med find och skärmbild per klick.
// Skicka hela filen som `text` till javascript_tool. Skriptet lägger hjälpfunktionerna i `window.esk` och returnerar
// en kort hjälptext. Kör det igen efter varje navigering, eftersom `window` töms när sidan byts.
//
// Användning (två anrop, eftersom Claude in Chrome inte väntar in ett promise):
//   1. esk.start(async e => { await e.filter('Stocked', 'Yes'); await e.sok(); return e.tabell(); })
//   2. esk.status()   (upprepa tills klar är true)
//
// Funktioner i `e` (samma som `esk`):
//   filter(etikett, värde)        textfält, datum eller listfält. Listfält tar en text eller en lista med texter.
//                                 Tom sträng eller [] tömmer fältet.
//   datum(etikett, från, till)    datumintervall, YYYYMMDD
//   sok() / rensa()               klickar Search / Clear och väntar in svaret
//   summering()                   klickar "Click to show full summary" och returnerar texten
//   sortera(kolumn, riktning)     sorterar tabellen på en kolumnrubrik, 'desc' (standard) eller 'asc'. Sorteringen sker
//                                 på servern över alla rader och visar sida 1. Använd den för "största", "viktigaste",
//                                 "först" i stället för allaSidor: ett eller två klick i stället för ett per sida.
//   flik(namn)                    byter flik, även nästlad: 'Forecasting › Statistical forecast'. Heter två
//                                 flikar lika, ange nummer: 'Forecast#2'
//   flikar()                      flikarna på sidan och vilken som är aktiv
//   falt()                        etikett och värde för alla fält i det som visas
//   allaFlikar()                  går igenom alla flikar (även nästlade) och läser fälten i var och en
//   tabell()                      kolumner och rader på aktuell sida
//   allaSidor(maxRader)           bläddrar från första sidan och samlar alla rader (standard högst 2 000)
//   klicka(text eller id)         klickar en knapp på vitlistan och väntar in svaret
//
// Spärr: skriptet klickar bara knappar på vitlistan (sök, rensa, flikar, bläddring, summering, utökad sökning,
// stänga dialoger). Allt annat, t.ex. Save, Accept, Delete eller Export, vägras med ett fel. Ändra inte vitlistan
// för att komma runt spärren. Det skriptet ändrar är bara sökfiltren i sidan, och Classic minns dem för användaren.
// Verifierat mot NES 26.20.0.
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
  const TIMEOUT_MS = 60000;
  const TYST_MS = 300;
  const ren = s => (s || '').replace(/\p{Co}/gu, '').replace(/\s+/g, ' ').trim();
  const lika = (a, b) => ren(a).toLowerCase() === ren(b).toLowerCase();
  const json = (s, reserv) => { try { return JSON.parse(s); } catch (e) { return reserv; } };
  const html2text = h => ren(new DOMParser().parseFromString(h || '', 'text/html').body.textContent);
  const synlig = el => !!(el && el.getClientRects().length);
  const sov = ms => new Promise(r => setTimeout(r, ms));

  // AJAX-räknare. RichFaces.ajax går via jsf.ajax, så händelserna begin/success/error fångar alla anrop.
  if (!window.__eskAjax) {
    const s = window.__eskAjax = { pagaende: 0, startade: 0, klara: 0, senast: 0, fel: [] };
    jsf.ajax.addOnEvent(d => {
      if (d.status === 'begin') { s.pagaende++; s.startade++; s.senast = Date.now(); }
      if (d.status === 'success') { s.pagaende = Math.max(0, s.pagaende - 1); s.klara++; s.senast = Date.now(); }
    });
    jsf.ajax.addOnError(d => {
      s.pagaende = Math.max(0, s.pagaende - 1); s.senast = Date.now();
      s.fel.push(ren(d.errorName || d.status || 'okänt fel'));
    });
  }

  // Kör en åtgärd och vänta tills AJAX-anropen den startade är klara och det varit tyst en stund.
  const medVanta = async (atgard, startMs = 1500) => {
    const s = window.__eskAjax;
    const fore = s.startade;
    const t0 = Date.now();
    atgard();
    // Vänta på att något startar. Startar inget inom startMs var åtgärden ren klientsida.
    while (s.startade === fore && Date.now() - t0 < startMs) await sov(50);
    if (s.startade === fore) return;
    while (s.pagaende > 0 || Date.now() - s.senast < TYST_MS) {
      if (Date.now() - t0 > TIMEOUT_MS) throw new Error('ES svarade inte inom 60 s');
      await sov(50);
    }
    // ES visar toasten "Working…" (.toast-message) medan den arbetar. Den kan ligga kvar en stund efter AJAX-svaret
    // (sortering i Recommended orders: tabellen klar efter 0,9 s, toasten borta efter 2 s). Vänta tills den är borta.
    while ([...document.querySelectorAll('.toast-message')].some(e => synlig(e) && /working/i.test(e.textContent))) {
      if (Date.now() - t0 > TIMEOUT_MS) throw new Error('ES visade "Working…" i mer än 60 s');
      await sov(100);
    }
    if (document.querySelector('form[action*="login"], #loginForm')) throw new Error('Sessionen har gått ut. Be användaren logga in igen.');
  };

  // ---- Spärren ----
  const TILLATET = [
    /^search$/i, /^clear$/i, /^advanced search$/i, /click to show full summary/i,
    /^(first|previous|next|last) page$/i, /^\d+$/, /^close$/i, /^cancel$/i, /^×$/,
  ];
  const FORBJUDET = /save|accept|delete|remove|create|add|apply|start|send|export|approve|update|recalc|place|confirm|import|upload|submit|reject|release|^ok$|^yes$/i;
  const knappText = el => ren(el.innerText || el.textContent) || ren(el.getAttribute('title')) || ren(el.getAttribute('aria-label'));
  const arTillaten = el => {
    if (el.matches('.tab-item, .dt-page, .dt-page-first, .dt-page-prev, .dt-page-next, .dt-page-last, .dt-sort-action')) return true;
    if (el.id && /:actions:(search|clear)$|:expandTotals$|:advancedSearch$/.test(el.id)) return true;
    const t = knappText(el);
    return !!t && !FORBJUDET.test(t) && TILLATET.some(r => r.test(t));
  };

  const hittaKnapp = mal => {
    if (mal instanceof Element) return mal;
    const viaId = document.getElementById(mal);
    if (viaId) return viaId;
    const kand = [...document.querySelectorAll('.btn, button, a, .tab-item, span[onclick]')].filter(synlig);
    return kand.find(e => lika(knappText(e), mal)) || kand.find(e => ren(knappText(e)).toLowerCase().includes(String(mal).toLowerCase()));
  };

  const klicka = async mal => {
    const el = hittaKnapp(mal);
    if (!el) throw new Error(`Hittar ingen knapp: ${mal}`);
    if (!arTillaten(el)) throw new Error(`Spärrad: "${knappText(el) || el.id}" står inte på vitlistan. Klicka bara efter användarens uttryckliga ok, och då manuellt.`);
    if (el.classList.contains('disabled')) throw new Error(`Knappen är inaktiv: ${knappText(el)}`);
    await medVanta(() => el.click());
    return knappText(el) || el.id;
  };

  // ---- Fält (samma layoutregler som las-falt.js) ----
  const faltFor = lbl => {
    const cell = lbl.closest('.cell-content');
    if (cell) return cell.querySelector(':scope > .field');
    const rad = lbl.parentElement;
    const nasta = rad && rad.nextElementSibling;
    if (!nasta) return null;
    const plats = nasta.children[[...rad.children].indexOf(lbl)];
    return plats && (plats.matches('.field') ? plats : plats.querySelector('.field'));
  };
  const hittaFalt = etikett => {
    const lbl = [...document.querySelectorAll('label.field-lbl')].filter(synlig).find(l => lika(l.textContent, etikett));
    const f = lbl && faltFor(lbl);
    if (!f) throw new Error(`Hittar inget fält med etiketten: ${etikett}`);
    return f;
  };
  const lasKomponent = komp => {
    const typ = ([...komp.classList].find(k => k.startsWith('input-t-')) || 'input-t-okand').slice(8);
    const dolt = komp.querySelector(':scope > input[type=hidden]');
    if (typ === 'select' && dolt) {
      const tolkat = json(dolt.value, dolt.value);
      const ids = Array.isArray(tolkat) ? tolkat : (tolkat === '' || tolkat == null ? [] : [tolkat]);
      const noder = (json(dolt.dataset.preloaded, {}).nodes || []).map(n => n.node);
      const namn = id => { const n = noder.find(x => x.id === id); return n ? html2text(n.labelHtml) : String(id); };
      const visat = komp.querySelector('.input-value');
      if (ids.length > 1) return ids.map(namn);
      const text = visat && !visat.classList.contains('prompt') ? ren(visat.textContent) : '';
      return text || (ids.length ? namn(ids[0]) : '');
    }
    const k = komp.querySelector('input:not([type=hidden]), textarea, select');
    if (k && k.type === 'checkbox') return k.checked;
    if (k) return k.value;
    // innerText, inte textContent: skrivskyddade värden har dolda hjälptexter i samma element.
    return ren(komp.innerText);
  };
  const lasFaltVarde = f => {
    const komps = [...f.querySelectorAll('span.input')].filter(k => !k.parentElement.closest('span.input'));
    if (komps.length === 1) return lasKomponent(komps[0]);
    if (komps.length > 1) return komps.map(lasKomponent);
    const k = f.querySelector('input:not([type=hidden]), select, textarea');
    if (k) return k.type === 'checkbox' ? k.checked : k.value;
    return ren(f.innerText);
  };
  const falt = (rot = document) => [...rot.querySelectorAll('label.field-lbl')].filter(synlig).map(lbl => {
    const f = faltFor(lbl);
    return f ? { etikett: ren(lbl.textContent), varde: lasFaltVarde(f) } : null;
  }).filter(x => x && x.etikett);

  const sattText = (inp, v) => {
    inp.focus();
    inp.value = v == null ? '' : String(v);
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    inp.blur();
  };

  // Listfält: öppna listan, klicka alternativen, stäng. Sökbara listor (data-searchable) filtreras via sökrutan.
  const valjILista = async (komp, varden) => {
    const dolt = komp.querySelector(':scope > input[type=hidden]');
    const flera = dolt.hasAttribute('data-multiple');
    const lista = (Array.isArray(varden) ? varden : [varden]).map(ren).filter(Boolean);
    if (!flera && lista.length > 1) throw new Error('Fältet tar bara ett värde');
    const rensa = komp.querySelector('.sl-clear');
    // Att rensa en lista sker i webbläsaren utan AJAX, så vänta bara kort på att något startar. Att välja ett
    // alternativ i en sökbar lista startar däremot AJAX-anrop, så där gäller full väntan.
    if (json(dolt.value, []).length && rensa) await medVanta(() => rensa.click(), 300);
    const ddId = `${dolt.id}@dropdown`;
    const stang = () => {
      const dd = document.getElementById(ddId);
      if (synlig(dd)) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    };
    for (const v of lista) {
      let dd = document.getElementById(ddId);
      if (!synlig(dd)) {
        komp.querySelector('.sl-drop').click();
        for (let i = 0; i < 60 && !synlig(dd = document.getElementById(ddId)); i++) await sov(50);
      }
      if (!dd) throw new Error(`Listan öppnades inte för värdet: ${v}`);
      const hitta = () => {
        const opts = [...dd.querySelectorAll('.sl-opt')].filter(synlig);
        return opts.find(o => lika(o.textContent, v)) || opts.find(o => ren(o.textContent).toLowerCase().startsWith(v.toLowerCase()));
      };
      let opt = hitta();
      const sokruta = dd.querySelector('input[type=text], input:not([type])');
      if (!opt && sokruta) {
        await medVanta(() => sattText(sokruta, v));
        for (let i = 0; i < 40 && !(opt = hitta()); i++) await sov(50);
      }
      if (!opt) { stang(); throw new Error(`Hittar inte alternativet "${v}"`); }
      if (!opt.classList.contains('selected')) await medVanta(() => opt.click());
    }
    stang();
    return lasKomponent(komp);
  };

  const filter = async (etikett, varde) => {
    const f = hittaFalt(etikett);
    const komp = [...f.querySelectorAll('span.input')].find(k => !k.parentElement.closest('span.input'));
    if (komp && komp.classList.contains('input-t-select')) {
      if (varde === '' || (Array.isArray(varde) && !varde.length)) {
        const r = komp.querySelector('.sl-clear');
        if (r && synlig(r)) await medVanta(() => r.click(), 300);
        return { etikett, varde: lasKomponent(komp) };
      }
      return { etikett, varde: await valjILista(komp, varde) };
    }
    const inp = f.querySelector('input:not([type=hidden]), textarea');
    if (!inp) throw new Error(`Fältet "${etikett}" går inte att fylla i`);
    if (inp.type === 'checkbox') throw new Error('Kryssrutor sätts inte med skriptet');
    await medVanta(() => sattText(inp, varde), 300);
    return { etikett, varde: inp.value };
  };

  const datum = async (etikett, fran, till) => {
    const ins = [...hittaFalt(etikett).querySelectorAll('input[type=text]')];
    if (ins.length < 2) throw new Error(`"${etikett}" är inget intervall`);
    await medVanta(() => sattText(ins[0], fran), 300);
    await medVanta(() => sattText(ins[1], till), 300);
    return { etikett, fran: ins[0].value, till: ins[1].value };
  };

  // ---- Tabeller ----
  const huvudtabell = () => [...document.querySelectorAll('table.rf-dt')]
    .find(t => t.id && synlig(t) && !t.parentElement.closest('table.rf-dt'));
  const summeringText = t => { const s = t && document.getElementById(`${t.id}:totalsGrid`); return s ? ren(s.innerText) : ''; };
  const tabell = () => {
    const t = huvudtabell();
    if (!t) return { kolumner: [], rader: [], summering: '' };
    const rader = [...(t.tBodies[0] ? t.tBodies[0].rows : [])].filter(r => /:\d+:row$/.test(r.id));
    const rubrikFor = td => {
      const m = td.id.match(/^(.*):\d+:([^:]+)$/);
      const th = m && document.getElementById(`${m[1]}:${m[2]}`);
      return th ? ren(th.textContent) : '';
    };
    const namn = rader[0] ? [...rader[0].cells].map((td, i) => rubrikFor(td) || `kolumn ${i + 1}`) : [];
    const kolumner = namn.map((n, i) => (namn.indexOf(n) === i ? n : `${n} (${i + 1})`));
    const aktuell = document.querySelector('.dt-pager .dt-page.current');
    return {
      kolumner,
      sida: aktuell ? ren(aktuell.textContent) : '',
      summering: summeringText(t),
      rader: rader.map(r => {
        const rad = {};
        [...r.cells].forEach((td, i) => {
          const k = kolumner[i];
          // Inmatningsfält (t.ex. Order quantity i Recommended orders) har värdet i value, inte i texten.
          const inp = td.querySelector('input:not([type=hidden]):not([type=checkbox])');
          let v = inp ? inp.value : ren(td.innerText);
          // Avkortad text ("3925 - Al…") har hela texten i data-sync-tooltip {"text": [...]}.
          if (/…$/.test(v)) {
            const tt = json((td.querySelector('[data-sync-tooltip]') || { dataset: {} }).dataset.syncTooltip, {});
            if (Array.isArray(tt.text) && tt.text.length) v = ren(tt.text.join(' '));
          }
          // Dold tooltip med ett annat värde (t.ex. beloppet i leverantörens valuta bakom "3 342 688,62 …").
          const dold = td.querySelector('[id$="_tooltipValue"]');
          if (dold) { rad[`${k} (tooltip)`] = ren(dold.textContent); v = v.replace(/\s*…$/, ''); }
          rad[k] = v;
        });
        // Artikellänken ger ES interna id, samma id som las-orderforslag.js (ID) och Go använder.
        const a = r.querySelector('a[href*="itemId="]');
        if (a) rad.itemId = (a.getAttribute('href').match(/itemId=(\d+)/) || [])[1];
        return rad;
      }),
    };
  };
  const sok = async () => { await klicka('Search'); const t = tabell(); return { summering: t.summering, raderPaSidan: t.rader.length }; };
  const rensa = async () => { await klicka('Clear'); return 'rensat'; };
  const summering = async () => {
    const t = huvudtabell();
    const knapp = t && document.getElementById(`${t.id}:expandTotals`);
    if (knapp && synlig(knapp)) await klicka(knapp);
    // Hela summeringen räknas i bakgrunden efter AJAX-svaret och visar "Working…" under tiden.
    const t0 = Date.now();
    while (/working/i.test(summeringText(huvudtabell())) && Date.now() - t0 < TIMEOUT_MS) await sov(200);
    return summeringText(huvudtabell());
  };
  // Kolumnsortering: rubriken har en knapp span.dt-sort-action med klassen unsorted, asc eller desc. Ett klick ger asc,
  // nästa desc. Sorteringen görs på servern för hela urvalet och tabellen går till sida 1. Verifierat i NES 26.20.0
  // (Recommended orders, kolumnen Value).
  const sortera = async (kolumn, riktning = 'desc') => {
    if (!/^(asc|desc)$/.test(riktning)) throw new Error("riktning ska vara 'asc' eller 'desc'");
    const t = huvudtabell();
    if (!t) throw new Error('Ingen tabell. Klicka Search först.');
    const rubrikRad = t.tHead.rows[t.tHead.rows.length - 1];
    const ths = [...rubrikRad.cells].filter(th => th.querySelector('.dt-sort-action'));
    const th = ths.find(x => lika(x.textContent, kolumn)) || ths.find(x => ren(x.textContent).toLowerCase().startsWith(String(kolumn).toLowerCase()));
    if (!th) throw new Error(`Ingen sorterbar kolumn: ${kolumn}. Sorterbara: ${ths.map(x => ren(x.textContent)).filter(Boolean).join(', ')}`);
    const id = th.querySelector('.dt-sort-action').id;
    const lage = () => { const k = document.getElementById(id); return k ? (k.classList.contains('desc') ? 'desc' : k.classList.contains('asc') ? 'asc' : 'unsorted') : 'saknas'; };
    for (let i = 0; i < 3 && lage() !== riktning; i++) await klicka(document.getElementById(id));
    if (lage() !== riktning) throw new Error(`Kolumnen ${kolumn} blev ${lage()}, inte ${riktning}`);
    const tb = tabell();
    return { kolumn: ren(th.textContent), riktning, summering: tb.summering, raderPaSidan: tb.rader.length };
  };
  const allaSidor = async (maxRader = 2000) => {
    const forsta = document.querySelector('.dt-pager .dt-page-first');
    if (forsta && !forsta.classList.contains('disabled')) await klicka(forsta);
    const forst = tabell();
    const rader = [...forst.rader];
    let sidor = 1;
    for (;;) {
      const nasta = document.querySelector('.dt-pager .dt-page-next');
      if (!nasta || nasta.classList.contains('disabled') || rader.length >= maxRader) break;
      await klicka(nasta);
      sidor++;
      rader.push(...tabell().rader);
    }
    return { kolumner: forst.kolumner, sidor, antal: rader.length, avbrutetVidMax: rader.length >= maxRader, summering: summeringText(huvudtabell()), rader: rader.slice(0, maxRader) };
  };

  // ---- Flikar ----
  const flikNamn = t => ren(t.textContent);
  // Flikarna som hör direkt till `rot` (dokumentet eller en fliks innehåll), inte flikar nästlade längre ner.
  const agare = t => { const st = t.closest('.sy-tabs'); return (st.parentElement && st.parentElement.closest('.tabs-content > *')) || document; };
  const flikarI = rot => [...rot.querySelectorAll('.sy-tabs > .tabs-hdr-list > .tab-item')].filter(t => synlig(t) && agare(t) === rot);
  const flikar = () => flikarI(document).map(t => ({ namn: flikNamn(t), aktiv: t.classList.contains('active') || t.classList.contains('selected') }));
  // Flera flikar kan heta lika (Worksheet har "Forecast" i två flikgrupper). Ange då nummer: 'Forecast#2'.
  const valjFlik = (rot, del) => {
    const m = del.match(/^(.*?)#(\d+)$/);
    const [namn, nr] = m ? [m[1], +m[2]] : [del, 1];
    const t = flikarI(rot).filter(x => lika(flikNamn(x), namn))[nr - 1];
    if (!t) throw new Error(`Hittar ingen flik: ${del}`);
    return t;
  };
  const innehallFor = t => t.closest('.sy-tabs').querySelector(`:scope > .tabs-content > [id$=":${CSS.escape(t.dataset.content)}"]`);
  const flik = async sokvag => {
    let rot = document;
    for (const del of String(sokvag).split('›').map(ren).filter(Boolean)) {
      const t = valjFlik(rot, del);
      await klicka(t);
      rot = innehallFor(t) || t.closest('.sy-tabs');
    }
    return sokvag;
  };
  // Går igenom flikarna på djupet och läser fälten i varje flik. Nyckeln är fliksökvägen. Flikar med samma namn
  // på samma nivå får #2, #3 …, samma form som flik() tar emot.
  const allaFlikar = async (maxFlikar = 40) => {
    const ut = {};
    const besok = async (rot, prefix) => {
      const namn = flikarI(rot).map(flikNamn);
      const nycklar = namn.map((n, i) => { const nr = namn.slice(0, i + 1).filter(x => x === n).length; return nr > 1 ? `${n}#${nr}` : n; });
      for (const nyckel of nycklar) {
        if (Object.keys(ut).length >= maxFlikar) return;
        const t = valjFlik(rot, nyckel);
        await klicka(t);
        const innehall = innehallFor(t);
        const sokvag = prefix ? `${prefix} › ${nyckel}` : nyckel;
        if (!innehall) continue;
        if (flikarI(innehall).length) await besok(innehall, sokvag);
        else {
          // Flikar utan fält (t.ex. bara en tabell) får sin synliga text i stället.
          const f = falt(innehall);
          ut[sokvag] = f.length ? f : { text: ren(innehall.innerText).slice(0, 3000) };
        }
      }
    };
    await besok(document, '');
    return ut;
  };
  // ---- Start och avläsning ----
  const api = { filter, datum, sok, rensa, summering, sortera, flik, flikar, falt: () => falt(), allaFlikar, tabell, allaSidor, klicka };
  const start = fn => {
    const s = window.__esKlick = { klar: false, status: 'startat', resultat: null, fel: null };
    Promise.resolve().then(() => fn(api))
      .then(r => { s.resultat = r; s.status = 'klart'; }, e => { s.fel = String(e && e.message || e); s.status = 'fel'; })
      .finally(() => { s.klar = true; });
    return 'startat, läs av med esk.status()';
  };
  const status = () => JSON.stringify({ lage: LAGE, ...(window.__esKlick || { klar: false, status: 'inget jobb' }) });
  window.esk = { ...api, start, status };

  return `esk installerat i ${LAGE_NAMN[LAGE]}. Funktioner: ${Object.keys(api).join(', ')}. Kör esk.start(async e => { ... }) och läs av med esk.status().`;
})()
