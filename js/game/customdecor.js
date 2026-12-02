// Décors fournis (images peintes) : decors/decors.json associe une image à un thème de monde
// (« nebula », « reef »…) ou à un numéro de monde. L'image, raccordable verticalement, défile en boucle ;
// des couches supplémentaires (PNG transparents) peuvent s'ajouter pour la parallaxe.
// { "themes": { "nebula": { "image": "nebula.jpg", "teinte": 0.18 } },
//   "mondes": { "3": { "couches": [ { "image": "fond.jpg", "vitesse": 10 }, { "image": "avant.png", "vitesse": 80 } ] } } }
const DEC = new Map();
let loaded = false;
function entry(d) {
  const list = d.couches || (d.image ? [{ image: d.image, vitesse: d.vitesse, opacite: d.opacite }] : []);
  const layers = list.map((c) => { const img = new Image(); img.decoding = 'async'; img.src = 'decors/' + c.image; return { img, v: c.vitesse != null ? +c.vitesse : null, a: c.opacite ?? 1, add: c.mode === 'lumiere' }; });
  return layers.length ? { layers, tint: d.teinte ?? 0.16, zoom: d.zoom ?? null, vig: d.vignette ?? 0.55 } : null;
}
export function loadCustomDecor() {
  if (loaded) return; loaded = true;
  if (typeof fetch === 'undefined') return;
  fetch('decors/decors.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((J) => {
    if (!J) return;
    for (const [k, d] of Object.entries(J.themes || {})) { const e = entry(d); if (e) DEC.set('t:' + k, e); }
    for (const [k, d] of Object.entries(J.mondes || {})) { const e = entry(d); if (e) DEC.set('w:' + k, e); }
  }).catch(() => { /* pas de décors fournis */ });
}
// décor du monde n (1, 2, …) ou de son thème, si toutes ses images sont prêtes
export function customDecor(n, theme) {
  const d = DEC.get('w:' + n) || DEC.get('t:' + theme);
  if (!d || !d.layers.every((l) => l.img.complete && l.img.naturalWidth > 0)) return null;
  return d;
}
// image peinte d'un thème (pour les planètes de la carte), si elle est chargée
export function themeImage(theme) {
  const d = DEC.get('t:' + theme), im = d && d.layers[0] && d.layers[0].img;
  return im && im.complete && im.naturalWidth > 0 ? im : null;
}
export const themeHasImage = (theme) => DEC.has('t:' + theme);
export const decorsReady = () => loaded;
