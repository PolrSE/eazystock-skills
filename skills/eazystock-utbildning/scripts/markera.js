// markera.js: ritar ramar, stegnummer och etiketter ovanpå ES-sidan, så att användaren ser var hen ska klicka eller
// titta. Fungerar i Classic (/views/) och Go (/go/). Ändra inställningarna nedan och skicka hela filen som `text` till
// javascript_tool. Verifierat mot NES 26.20.0.
//
// Skriptet ändrar ingenting i ES. Det lägger ett genomskinligt lager överst på sidan. Lagret släpper igenom alla klick
// (pointer-events: none), så användaren klickar på den riktiga knappen under ramen. Lagret försvinner när sidan laddas
// om, när ES byter sida i Classic, eller när skriptet körs med RENSA = true.
//
// MARKERINGAR är en lista med en post per ram:
//   mal:   vad som ska ramas in. Antingen en CSS-selektor, t.ex. '[data-unique-id="item-recalculation-button"]' eller
//          '[id="coreForm:filter:ITEM_CODE_FILTER"]', eller 'text:<synlig text>' för en knapp, länk, flik eller rubrik
//          med just den texten, t.ex. 'text:Search'. 'text*:<text>' räcker att texten finns i elementet, t.ex.
//          'text*:Pending' för en statusflik som också visar ett antal. Versaler och gemener spelar ingen roll.
//   traff: vilken träff som gäller om flera element passar: 1 = första (standard), -1 = sista.
//   text:  etiketten bredvid ramen, t.ex. 'Klicka här för att söka'. Kan utelämnas.
//   nr:    stegnummer i en cirkel på ramen. Kan utelämnas.
//   typ:   'klicka' (orange och pulserar), 'titta' (blå) eller 'varning' (röd, för en knapp som sparar eller skapar
//          något och som användaren bara ska klicka på efter ett eget beslut). Standard är 'klicka'.
// PANEL visar en ruta i nederkant med rubrik och instruktion, t.ex. { rubrik: 'Steg 2 av 5', text: 'Sök fram artikeln' }.
//   Sätt null för ingen panel.
// FOKUS = true tonar ner resten av sidan runt den första markeringen, så att användaren ser var hen ska börja.
// RENSA = true tar bort alla markeringar och avslutar.
//
// Varje klick som användaren gör på ett inramat element sparas i window.__esUtbKlick som { nr, mal, tid }, så att du
// kan se att steget är gjort när användaren säger till. Lagret och klicklistan nollställs när skriptet körs igen.
//
// Resultat: { hittade: [{ nr, mal, element }], saknas: [mal], panel } eller 'Rensat'.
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
  const MARKERINGAR = [
    { mal: 'text:Search', traff: -1, text: 'Klicka här för att söka', nr: 1, typ: 'klicka' },
  ];
  const PANEL = { rubrik: 'Steg 1', text: 'Skriv artikelnumret i fältet och klicka Search.' };
  const FOKUS = false;
  const RENSA = false;

  const ID = 'es-utbildning-lager';
  const forra = window.__esUtb;
  if (forra) { clearInterval(forra.timer); document.removeEventListener('click', forra.lyssnare, true); }
  document.getElementById(ID)?.remove();
  document.getElementById(`${ID}-stil`)?.remove();
  window.__esUtb = null;
  if (RENSA) return 'Rensat';

  const FARG = { klicka: '#f06c00', titta: '#1a73e8', varning: '#d93025' };

  // Tecken i Unicodes privata område är ikoner från ES ikontypsnitt, och Go:s Material-ikoner syns som ord
  // ("sync", "edit"). Ingen av dem ska räknas som knapptext.
  const synligText = el => {
    const kopia = el.cloneNode(true);
    kopia.querySelectorAll('mat-icon, .material-icons, .material-symbols-outlined, .mat-icon').forEach(i => i.remove());
    return (kopia.textContent || '').replace(/\p{Co}/gu, '').replace(/\s+/g, ' ').trim().toLowerCase();
  };
  const syns = el => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  };
  const klickbara = 'button, a, span.btn, [role="tab"], [role="menuitem"], span.tab-item, label, th, h1, h2, h3, h4,'
    + ' .mat-mdc-tab, .mdc-tab, [data-unique-id], td, span';

  const hitta = (mal, traff = 1) => {
    let kandidater;
    const textmal = mal.match(/^text(\*?):([\s\S]*)$/);
    if (textmal) {
      const sokt = textmal[2].trim().toLowerCase();
      const passar = t => (textmal[1] ? t.includes(sokt) : t === sokt);
      kandidater = [...document.querySelectorAll(klickbara)].filter(e => syns(e) && passar(synligText(e)));
      // Behåll det innersta elementet när både en behållare och dess barn har samma text, men lyft till närmaste
      // knapp eller länk så att ramen hamnar runt hela knappen.
      kandidater = kandidater.filter(e => !kandidater.some(a => a !== e && e.contains(a)));
      kandidater = [...new Set(kandidater.map(e => e.closest('button, a, span.btn, [role="tab"], span.tab-item') || e))];
    } else {
      try { kandidater = [...document.querySelectorAll(mal)].filter(syns); } catch (e) { return null; }
    }
    if (!kandidater.length) return null;
    return traff < 0 ? kandidater[kandidater.length + traff] : kandidater[traff - 1];
  };

  const stil = document.createElement('style');
  stil.id = `${ID}-stil`;
  stil.textContent = `
    #${ID} { position: fixed; inset: 0; pointer-events: none; z-index: 2147483000; font: 14px/1.4 system-ui, sans-serif; }
    #${ID} .ram { position: fixed; border: 3px solid var(--f); border-radius: 6px; box-sizing: border-box;
      box-shadow: 0 0 0 4px color-mix(in srgb, var(--f) 30%, transparent); transition: all .15s; }
    #${ID} .hal { position: fixed; border-radius: 6px; box-shadow: 0 0 0 9999px rgba(0,0,0,.35); }
    #${ID} .ram.klicka { animation: esutb-puls 1.4s ease-in-out infinite; }
    @keyframes esutb-puls { 50% { box-shadow: 0 0 0 10px color-mix(in srgb, var(--f) 15%, transparent); } }
    #${ID} .nr { position: fixed; width: 24px; height: 24px; border-radius: 50%; background: var(--f); color: #fff;
      font-weight: 700; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 3px rgba(0,0,0,.3); }
    #${ID} .etikett { position: fixed; max-width: 280px; padding: 6px 10px; border-radius: 6px; background: var(--f);
      color: #fff; box-shadow: 0 2px 6px rgba(0,0,0,.3); }
    #${ID} .panel { position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%); max-width: 560px;
      padding: 10px 16px; border-radius: 8px; background: #202124; color: #fff; box-shadow: 0 4px 12px rgba(0,0,0,.4); }
    #${ID} .panel b { display: block; margin-bottom: 2px; color: #fbbc04; }`;
  document.head.appendChild(stil);

  const lager = document.createElement('div');
  lager.id = ID;
  document.body.appendChild(lager);
  // Nedtoningen är ett eget element med ett hål runt första markeringen. Det ligger under ramarna, så att flera
  // ramar inte tonar ner varandra och pulsen inte får nedtoningen att blinka.
  const hal = FOKUS ? lager.appendChild(Object.assign(document.createElement('div'), { className: 'hal' })) : null;

  const hittade = [];
  const saknas = [];
  const delar = [];
  MARKERINGAR.forEach((m, i) => {
    const el = hitta(m.mal, m.traff);
    if (!el) { saknas.push(m.mal); return; }
    const typ = FARG[m.typ] ? m.typ : 'klicka';
    const skapa = klass => {
      const d = document.createElement('div');
      d.className = klass;
      d.style.setProperty('--f', FARG[typ]);
      lager.appendChild(d);
      return d;
    };
    const del = { m, el, nr: m.nr ?? i + 1, ram: skapa(`ram ${typ}`) };
    if (m.nr != null) { del.cirkel = skapa('nr'); del.cirkel.textContent = m.nr; }
    if (m.text) { del.etikett = skapa('etikett'); del.etikett.textContent = m.text; }
    delar.push(del);
    hittade.push({ nr: del.nr, mal: m.mal, element: `${el.tagName.toLowerCase()} "${synligText(el).slice(0, 40)}"` });
  });
  if (delar[0]) delar[0].el.scrollIntoView({ block: 'center', inline: 'nearest' });
  else if (hal) hal.remove();

  if (PANEL) {
    const p = document.createElement('div');
    p.className = 'panel';
    const b = document.createElement('b');
    b.textContent = PANEL.rubrik || '';
    p.append(b, document.createTextNode(PANEL.text || ''));
    lager.appendChild(p);
  }

  // Ramarna följer elementen när sidan rullar eller ändrar storlek. Byter Go ut elementet söks det fram igen.
  const placera = () => delar.forEach((d, i) => {
    if (!d.el.isConnected) d.el = hitta(d.m.mal, d.m.traff) || d.el;
    const r = d.el.getBoundingClientRect();
    const dold = !d.el.isConnected || r.width === 0;
    [d.ram, d.cirkel, d.etikett, i === 0 ? hal : null].forEach(x => x && (x.style.display = dold ? 'none' : ''));
    if (dold) return;
    const ruta = { left: `${r.left - 5}px`, top: `${r.top - 5}px`, width: `${r.width + 10}px`, height: `${r.height + 10}px` };
    Object.assign(d.ram.style, ruta);
    if (hal && i === 0) Object.assign(hal.style, ruta);
    if (d.cirkel) Object.assign(d.cirkel.style, { left: `${r.left - 17}px`, top: `${r.top - 17}px` });
    if (d.etikett) {
      const h = d.etikett.offsetHeight;
      const under = r.bottom + 12 + h < innerHeight;
      const vanster = Math.min(Math.max(8, r.left - 5), innerWidth - d.etikett.offsetWidth - 8);
      Object.assign(d.etikett.style, { left: `${vanster}px`, top: `${under ? r.bottom + 12 : r.top - 12 - h}px` });
    }
  });
  placera();
  const timer = setInterval(() => (document.getElementById(ID) ? placera() : clearInterval(timer)), 200);

  window.__esUtbKlick = [];
  const lyssnare = e => {
    const d = delar.find(x => x.el.contains(e.target));
    if (d) window.__esUtbKlick.push({ nr: d.nr, mal: d.m.mal, tid: new Date().toLocaleTimeString('sv-SE') });
  };
  document.addEventListener('click', lyssnare, true);
  window.__esUtb = { timer, lyssnare };

  return { lage: LAGE, hittade, saknas, panel: PANEL ? PANEL.rubrik : null };
})();
