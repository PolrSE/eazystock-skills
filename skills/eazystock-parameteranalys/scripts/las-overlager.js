// las-overlager.js: läser rapporten Excess stock i Classic (/views/excessstock/excessstock.xhtml) och delar in
// raderna efter trolig orsak. Klicka Search i rapporten först, och skicka sedan hela filen som `text` till
// javascript_tool. Skriptet läser bara och ändrar ingenting. Verifierat mot NES 26.20.0.
//
// Rapporten visar en sida i taget (standard 50 rader), sorterad på överlagervärde. Den är inte begränsad till 100
// rader: i NES 26.20.0 stod det "more than 100" före bläddring och "more than 150" efter att ha bläddrat till sida 2,
// och då dök nästa sida upp i pagern. Rapporten hämtar alltså fler rader medan man bläddrar. Hur många rader som
// finns totalt står i den fullständiga summeringen (Click to show full summary).
// Kör skriptet på varje sida: bläddra med pilarna under tabellen (fritt) och kör igen. Raderna samlas i
// window.__overlager, så resultatet gäller alla sidor du har läst. Sätt NOLLSTALL = true för att börja om, t.ex. efter
// nya filter.
//
// Indelningen är en första gissning utifrån rapportens kolumner. Den ersätter inte analysen av enskilda artiklar:
//   inkurans        Obsolete eller Non-moving, eller Days = 9 999 (ingen prognos att förbruka överlagret)
//   ejLagerford     Ord. lvl. under 0 och raden är inte inkurans: artikeln är inte lagerförd men har saldo
//   intermittent    Slow eller Lumpy med mer än 365 dagars överlager
//   lagerford       Allt annat. Orsaken behöver läsas per artikel: orderkvantitet, prognos, buffer stock eller
//                   manuella order
// Tal läses i ES engelska format (1,234.56). Visar ES ett annat format, kontrollera summorna mot rapporten.
//
// Värdena läses ur cellernas synliga text. Cellerna har också dolda tooltips. Från Ord. lvl. läses orsaken till
// order level (olOrsak) och order level om artikeln vore lagerförd (olOmLagerford). Från Item läses om artikeln ingår
// i en stycklista (stycklista).
//
// Flagga ejLagerford (oberoende av segmentet): Ord. lvl. under 0, även när raden hamnat i inkurans. Den underskattar
// ändå. I ett test i NES 26.20.0 var ungefär en tredjedel av de största raderna inte lagerförda enligt API:t
// (replenishment.stocked), men bara ett fåtal hade Ord. lvl. under 0. För rätt antal: kör rapporten med filtret
// Stocked = No, eller läs replenishment.stocked via API:t för de största raderna (api-artiklar.js i eazystock-webb).
//
// Signal olOverSaldo: raden är Obsolete eller Non-moving och Ord. lvl. är mer än OL_FAKTOR × saldot. Artikeln
// säljer knappt, men något håller order level uppe. Det tyder starkt på en forecast adjustment (ofta från
// filintegrationen) eller en överstyrning. Läs justeringarna med las-justeringar.js och överstyrningarna via
// adjustments/replenishment. Provkörd i NES 26.20.0: signalen flaggade just de artiklar den var tänkt för.
//
// Summeringen ovanför tabellen läses som par av etikett och värde. Efter "Click to show full summary" står
// etiketten och värdet på var sin rad, och då tas värdet från raden under etiketten.
//
// Resultat: { sidor, rader, vardeLasta, summering: { <etikett>: <värde> }, segment: { <segment>: { rader, varde,
//            andel } }, perEfterfragetyp, ejLagerford: { rader, varde }, olOverSaldo, topp }. Alla rader finns i
//            window.__overlager.rader. `sidor` visar '?' om sidnumret inte gick att läsa.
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
  const NOLLSTALL = false;
  const TOPP = 15;
  const OL_FAKTOR = 10;

  const ren = s => (s || '').replace(/\p{Co}/gu, '').replace(/\s+/g, ' ').trim();
  // Cellerna innehåller dolda tooltips med fler värden. Läs bara den synliga texten som värde.
  const synlig = el => {
    if (!el) return '';
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const ut = [];
    let n;
    while ((n = w.nextNode())) if (n.parentElement?.getClientRects().length && ren(n.textContent)) ut.push(ren(n.textContent));
    return ut.join(' ');
  };
  const tal = s => {
    const t = ren(s).replace(/[^\d.,-]/g, '').replace(/,/g, '');
    return t === '' || t === '-' ? null : Number(t);
  };

  if (!/\/views\/excessstock\//.test(location.pathname)) return 'Öppna Reports → Stock analysis → Excess stock i Classic först.';
  const tabell = [...document.querySelectorAll('table.rf-dt')]
    .filter(t => t.id && t.getClientRects().length && !t.parentElement.closest('table.rf-dt'))[0];
  if (!tabell) return 'Ingen tabell. Klicka Search och vänta tills raderna syns.';

  // Tabellen har två rubrikrader: grupper (Item, Excess, Inventory ...) och kolumner. Ta raden med kolumnerna.
  const rubrikrad = [...tabell.querySelectorAll('thead tr')].find(tr => /Excess value/.test(tr.textContent));
  const kolumner = [...rubrikrad.children].map(th => ren(th.textContent));
  const index = namn => kolumner.findIndex(k => k === namn);
  const K = {
    artikel: index('Item'), lager: index('Warehouse'), beskrivning: index('Description'), typ: index('Demand type'),
    overlager: index('Excess stk.'), varde: index('Excess value'), vardeErs: index('Excess value with repl.'),
    dagar: index('Days'), saldo: index('Stk. bal.'), omford: index('Max. redist. val.'), ol: index('Ord. lvl.'),
    vau: index('VAU class'), plock: index('Picks class'),
  };

  if (NOLLSTALL || !window.__overlager) window.__overlager = { rader: {}, sidor: [] };
  const lager = window.__overlager;

  const rader = [...tabell.querySelectorAll('tbody tr[id$=":row"]')];
  rader.forEach(tr => {
    const c = [...tr.children];
    const v = i => (i >= 0 && c[i] ? synlig(c[i]) : '');
    // Tooltipen på Ord. lvl. säger varför order level är som den är och vad den vore om artikeln var lagerförd.
    const olTips = K.ol >= 0 && c[K.ol] ? ren(c[K.ol].textContent) : '';
    // Artikellänken öppnar Worksheet med ES interna id, samma id som Go använder i /go/item-details?id=.
    const lank = c[K.artikel]?.querySelector('a[href*="itemId"], a[onclick*="itemId"]');
    const id = ((lank?.getAttribute('href') || '') + (lank?.getAttribute('onclick') || '')).match(/itemId\D{0,3}(\d{6,})/)?.[1] || null;
    const rad = {
      artikel: v(K.artikel), id, lager: v(K.lager), beskrivning: v(K.beskrivning), typ: v(K.typ),
      overlager: tal(v(K.overlager)), varde: tal(v(K.varde)), vardeMedErsatta: tal(v(K.vardeErs)),
      dagar: tal(v(K.dagar)), saldo: tal(v(K.saldo)), omfordelbart: tal(v(K.omford)), orderLevel: tal(v(K.ol)),
      vau: v(K.vau), plockklass: v(K.plock),
      olOrsak: olTips.match(/Order level reason:\s*(.+?)\s*Order level/)?.[1] || null,
      olOmLagerford: tal(olTips.match(/as if stocked:\s*(-?[\d,.]+)/)?.[1] || ''),
      stycklista: /bill of materials/.test(ren(c[K.artikel]?.textContent)),
    };
    const typ = rad.typ.toLowerCase();
    rad.segment = /obsolete|non-moving/.test(typ) || rad.dagar >= 9999 ? 'inkurans'
      : rad.orderLevel != null && rad.orderLevel < 0 ? 'ejLagerford'
        : /slow|lumpy/.test(typ) && rad.dagar > 365 ? 'intermittent'
          : 'lagerford';
    rad.ejLagerford = rad.orderLevel != null && rad.orderLevel < 0;
    rad.olOverSaldo = /obsolete|non-moving/.test(typ) && rad.orderLevel != null && rad.orderLevel > 0
      && rad.orderLevel > OL_FAKTOR * Math.max(rad.saldo || 0, 1);
    lager.rader[`${rad.artikel}|${rad.lager}`] = rad;
  });

  // Aktuell sida i pagern har klassen "dt-page current" i NES 26.20.0. De andra selektorerna är reserver.
  const sida = ren([...document.querySelectorAll('.dt-page.current, [id$=":scroll"] .rf-ds-act, [id$=":scroll"] .active, [id$=":scroll"] [class*="act"]')]
    .find(e => /^\d+$/.test(ren(e.textContent)))?.textContent) || '?';
  if (!lager.sidor.includes(sida)) lager.sidor.push(sida);

  const alla = Object.values(lager.rader);
  const totalt = alla.reduce((s, r) => s + (r.varde || 0), 0);
  const summera = nyckel => alla.reduce((acc, r) => {
    const k = r[nyckel] || '(tom)';
    acc[k] = acc[k] || { rader: 0, varde: 0 };
    acc[k].rader += 1;
    acc[k].varde += r.varde || 0;
    return acc;
  }, {});
  const medAndel = obj => Object.fromEntries(Object.entries(obj)
    .sort((a, b) => b[1].varde - a[1].varde)
    .map(([k, x]) => [k, { rader: x.rader, varde: Math.round(x.varde), andel: totalt ? `${Math.round((100 * x.varde) / totalt)} %` : '-' }]));

  // Summeringen ovanför tabellen (antal och värde för rörliga och icke rörliga artiklar). Den gäller de rader
  // rapporten har hämtat hittills. "Click to show full summary" räknar på alla. Etikett och värde kan stå på samma
  // rad eller på var sin rad. Står värdet inte på etikettens rad tas nästa rad, om den börjar med en siffra.
  const linjer = document.body.innerText.split('\n').map(ren).filter(Boolean);
  const summering = {};
  linjer.forEach((l, i) => {
    const m = l.match(/^((?:Num\. of|Value of|Total number of rows|Total value)[^:\d]*?)\s*:?\s*(-?\d.*)?$/);
    if (!m) return;
    const nasta = linjer[i + 1] || '';
    summering[m[1]] = m[2] || (/^-?\d/.test(nasta) ? nasta : null);
  });

  return {
    lage: LAGE,
    sidor: lager.sidor,
    rader: alla.length,
    vardeLasta: Math.round(totalt),
    summering,
    segment: medAndel(summera('segment')),
    perEfterfragetyp: medAndel(summera('typ')),
    ejLagerford: (lista => ({ rader: lista.length, varde: Math.round(lista.reduce((s, r) => s + (r.varde || 0), 0)) }))(
      alla.filter(r => r.ejLagerford)),
    olOverSaldo: alla.filter(r => r.olOverSaldo).sort((a, b) => (b.orderLevel || 0) - (a.orderLevel || 0)).slice(0, TOPP)
      .map(r => ({ artikel: r.artikel, id: r.id, typ: r.typ, saldo: r.saldo, ol: r.orderLevel, olOrsak: r.olOrsak, varde: r.varde })),
    topp: alla.sort((a, b) => (b.varde || 0) - (a.varde || 0)).slice(0, TOPP)
      .map(r => ({ artikel: r.artikel, id: r.id, typ: r.typ, varde: r.varde, dagar: r.dagar, ol: r.orderLevel, olOrsak: r.olOrsak, segment: r.segment, ejLagerford: r.ejLagerford || undefined, olOverSaldo: r.olOverSaldo || undefined })),
  };
})();
