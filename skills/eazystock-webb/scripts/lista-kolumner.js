// lista-kolumner.js: listar alla kolumner i dialogen Column configuration (Items i Classic och andra listor med
// kugghjul). Öppna dialogen med kugghjulet ovanför tabellen först och skicka sedan hela filen som `text` till
// javascript_tool. Läser bara. Stäng dialogen med krysset efteråt (Save sparar användarens kolumnval).
// Verifierat mot NES 26.20.0.
//
// Resultat: { antal, synliga: [...], grupper: { <grupp>: [kolumn, ...] } }. Kolumnerna heter "Grupp > Kolumn" i
// dialogen. `synliga` är de som står i listan Visible.
(() => {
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
  return { antal: kolumner.length, synliga, grupper };
})()
