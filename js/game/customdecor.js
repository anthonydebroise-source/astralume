// Décors fournis (images) : si le dossier decors/ contient decors.json, les mondes listés utilisent
// ces images en couches qui défilent à des vitesses différentes (parallaxe) à la place du décor généré.
// Format de decors.json :
// { "mondes": { "1": { "couches": [ { "image": "monde-01-fond.jpg", "vitesse": 10 },
//                                    { "image": "monde-01-milieu.png", "vitesse": 35 },
//                                    { "image": "monde-01-avant.png", "vitesse": 90, "opacite": 0.9 } ] } } }
const DEC = new Map();
let loaded = false;
export function loadCustomDecor() {
  if (loaded) return; loaded = true;
  if (typeof fetch === 'undefined') return;
  fetch('decors/decors.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((J) => {
    if (!J || !J.mondes) return;
    for (const [w, d] of Object.entries(J.mondes)) {
      const layers = (d.couches || []).map((c) => { const img = new Image(); img.decoding = 'async'; img.src = 'decors/' + c.image; return { img, v: +c.vitesse || 20, a: c.opacite ?? 1, add: c.mode === 'lumiere' }; });
      if (layers.length) DEC.set(+w, { layers, tint: d.teinte ?? 0.15 });
    }
  }).catch(() => { /* pas de décors fournis */ });
}
// décor du monde n (1, 2, …) si toutes ses images sont prêtes
export function customDecor(n) {
  const d = DEC.get(n);
  if (!d || !d.layers.every((l) => l.img.complete && l.img.naturalWidth > 0)) return null;
  return d;
}
