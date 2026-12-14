// lista-menylankar.js: listar länkarna i den toppmeny som är öppen i ES.
// Klicka först en toppmeny (Orders, Items, Demand & forecast …), skicka sedan hela filen som `text`
// till javascript_tool. Skriptet läser bara och ändrar ingenting. Verifierat mot NES 26.20.0.
// Undermenyer (Configuration, KPIs …) läses ur data-menu-content utan att de behöver öppnas.
// Resultat: [{ meny, text, url }]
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
  const ut = [];

  const las = (rot, vag) => {
    for (const a of rot.querySelectorAll(':scope > a')) {
      const text = ren(a.textContent);
      if (a.getAttribute('href')) {
        const url = new URL(a.getAttribute('href'), location.href);
        ut.push({ meny: vag, text, url: url.pathname + url.search });
      } else if (a.dataset.opensMenu) {
        const under = document.getElementById(a.dataset.opensMenu);
        const html = under && under.getAttribute('data-menu-content');
        if (html) las(new DOMParser().parseFromString(html, 'text/html').body, `${vag} › ${text}`);
        else ut.push({ meny: vag, text, url: '(undermenyn är inte laddad)' });
      }
    }
  };

  // Toppmenyns namn: första länkens id börjar med menyns nyckel, t.ex. "items__worksheet".
  const namn = {};
  document.querySelectorAll('[data-opens-menu^="header:menu-"]').forEach(a => {
    namn[a.dataset.opensMenu.replace('header:menu-', '')] = ren(a.textContent);
  });

  const oppna = [...document.querySelectorAll('.menu-body')].filter(b => b.getClientRects().length);
  oppna.forEach(b => {
    const forsta = b.querySelector('a[id]');
    const nyckel = forsta ? forsta.id.replace(/^menu-/, '').split('__')[0] : '';
    las(b, namn[nyckel] || nyckel || '(okänd meny)');
  });

  return ut.length ? ut : 'Ingen meny är öppen. Klicka en toppmeny och kör skriptet igen.';
})()
