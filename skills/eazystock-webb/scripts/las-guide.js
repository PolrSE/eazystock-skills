// las-guide.js: söker i och läser ES användarguide ("Syncron Parts Planning User Guide").
// Ändra SOK, SIDA och FILTER nedan och skicka hela filen som `text` till javascript_tool på en inloggad ES-sida.
// Skriptet läser bara. Guiden kräver inloggning och svarar annars med HTTP 500. Verifierat mot NES 26.20.0.
//   SOK:    del av en rubrik → träffar i innehållsförteckningen med sökväg, t.ex. 'alert'.
//   SIDA:   en sökväg (t.ex. 'screens/forecasting_configuration'), eller base64-delen sist i ?-länken → sidans text.
//   FILTER: om satt, bara rader som innehåller ordet, med en rad före och efter.
//
// Starta och läs av: Claude in Chrome returnerade {} för skript som returnerar ett promise. Skriptet startar därför
// arbetet och returnerar direkt. Läs av i ett nytt anrop med window.__esGuide.klar och sedan
// window.__esGuide.resultat (text) eller JSON.stringify(window.__esGuide). VANTA = true ger det gamla beteendet.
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
  const UT = '__esGuide';
  const VANTA = false;
  const SOK = '';
  const SIDA = 'screens/item_alerts';
  const FILTER = '';
  const MAX_TECKEN = 20000;

  // Tecken i Unicodes privata område (\p{Co}) är ikoner från ES ikontypsnitt, inte text.
  const ren = s => (s || '').replace(/\p{Co}/gu, '').replace(/[ \t]+/g, ' ').trim();
  const api = '/docs/userguide/api/';

  const arbete = async () => {

    if (SOK) {
      const toc = await fetch(`${api}toc.json`).then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))));
      const traffar = [];
      const gaIgenom = (noder, vag) => (noder || []).forEach(n => {
        const kodad = (n.path || '').split('/').pop();
        let sida = '';
        try { sida = atob(decodeURIComponent(kodad)); } catch (e) { /* rotnoder saknar sökväg */ }
        if ((n.title || '').toLowerCase().includes(SOK.toLowerCase())) traffar.push({ rubrik: n.title, meny: vag.join(' › '), sida });
        gaIgenom(n.children, [...vag, n.title]);
      });
      gaIgenom(toc.toc, []);
      return traffar;
    }

    // En sökväg kodas som base64. Är SIDA redan base64 (från ?-länken) används den som den är.
    const avkodad = (() => { try { return atob(decodeURIComponent(SIDA)); } catch (e) { return ''; } })();
    const arBase64 = !SIDA.includes('/') && /^[\w\-/.]+$/.test(avkodad);
    const kodad = arBase64 ? SIDA : encodeURIComponent(btoa(SIDA));
    const svar = await fetch(`${api}${kodad}/content.html?v=0`);
    if (!svar.ok) return `HTTP ${svar.status}. Är du inloggad, och finns sidan? Sök fram sökvägen med SOK.`;
    const dok = new DOMParser().parseFromString(await svar.text(), 'text/html');
    // Länkar till undersidor ligger i data-url, inte href. Många vyer har en kort huvudsida och en undersida per flik.
    const lankar = [...new Set([...dok.querySelectorAll('[data-url*="/pages/"]')].map(e => {
      let sida = '';
      try { sida = atob(decodeURIComponent(e.getAttribute('data-url').split('/').pop())); } catch (err) { return ''; }
      return `${ren(e.textContent)} = ${sida}`;
    }).filter(Boolean))];
    dok.querySelectorAll('h1, h2, h3, h4').forEach(h => { h.textContent = `\n## ${h.textContent}\n`; });
    dok.querySelectorAll('p, li, tr, div, dt, dd').forEach(e => e.append('\n'));
    let rader = dok.body.textContent.split('\n').map(ren).filter(Boolean);
    if (FILTER) {
      const f = FILTER.toLowerCase();
      const behall = new Set();
      rader.forEach((r, i) => { if (r.toLowerCase().includes(f)) [i - 1, i, i + 1].forEach(j => behall.add(j)); });
      rader = rader.filter((r, i) => behall.has(i) || r.startsWith('## '));
    }
    let text = rader.join('\n');
    if (text.length > MAX_TECKEN) text = `${text.slice(0, MAX_TECKEN)}\n… (avkortad, ${text.length} tecken totalt)`;
    return lankar.length ? `${text}\n\n## Länkar (sätt SIDA till sökvägen)\n${lankar.join('\n')}` : text;
  };

  // Starta och läs av.
  const tillstand = window[UT] = { klar: false, status: 'startat', startad: new Date().toISOString() };
  const jobb = arbete().then(
    r => { tillstand.resultat = r; tillstand.status = 'klar'; },
    e => { tillstand.fel = String((e && e.message) || e); tillstand.status = 'fel'; },
  ).finally(() => { tillstand.klar = true; });
  if (VANTA) return jobb.then(() => tillstand.resultat ?? tillstand.fel);
  return 'startat i ' + LAGE_NAMN[LAGE] + '. Läs av med window.' + UT + '.resultat när window.' + UT + '.klar är true.';
})()
