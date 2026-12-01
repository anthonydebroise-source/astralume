// Vaisseaux fournis en images (dessins) : ils remplacent le modèle sculpté du même vaisseau.
// Cadre commun des vaisseaux : x ∈ [-32, 32], y ∈ [-35, 37] (unités du jeu), nez vers le haut.
// engines : tuyères [x, y, rayon] (x > 0 = symétrique) pour les flammes animées dessinées par le jeu.
// flame : couleur des flammes (celle du dessin) quand le vaisseau garde sa peinture d'origine.
// evo : forme évoluée (autre image), affichée à partir de l'évolution ★4.
export const EVO_IMG_TIER = 2; // palier d'évolution (0 à 3) : 2 = ★4
const ETINCELLE_EVO = { src: 'assets/ships/etincelle-evo.png', glow: 'assets/ships/etincelle-evo-glow.png', x: -40, y: -30.3, w: 80, h: 62.7, flame: '#8f7bff',
  engines: [[29.6, 28.0, 1.81], [23.8, 25.8, 1.23], [18.8, 21.7, 1.15], [14.1, 20.2, 1.23], [4.9, 30.2, 2.55]] };
export const SHIP_IMG = {
  etincelle: { src: 'assets/ships/etincelle.png', glow: 'assets/ships/etincelle-glow.png', x: -32, y: -35, w: 64, h: 72.3,
    engines: [[5.8, 33.4, 3.1], [22.1, 26.4, 1.25], [16.6, 24.2, 1.2]], evo: ETINCELLE_EVO },
  souverain: { src: 'assets/ships/etincelle.png', glow: 'assets/ships/etincelle-glow.png', x: -32, y: -35, w: 64, h: 72.3, tint: '#ffbf3a',
    engines: [[5.8, 33.4, 3.1], [22.1, 26.4, 1.25], [16.6, 24.2, 1.2]], evo: { ...ETINCELLE_EVO, flame: '#ffc23d' } },
  paon: { src: 'assets/ships/paon.png', glow: 'assets/ships/paon-glow.png', x: -32, y: -31.1, w: 64, h: 64.3, flame: '#2ff0d0',
    engines: [[4.9, 28.8, 2.19]],
    evo: { src: 'assets/ships/paon-evo.png', glow: 'assets/ships/paon-evo-glow.png', x: -38, y: -30.3, w: 76, h: 62.5, flame: '#3fe8ff',
      engines: [[18.4, 24.5, 1.36], [9.4, 29.7, 0.96], [4.6, 28.6, 2.16]] } },
  tonnerre: { src: 'assets/ships/tonnerre.png', glow: 'assets/ships/tonnerre-glow.png', x: -32, y: -37, w: 64, h: 75.9, flame: '#ff9a2a',
    engines: [[5.9, 34.8, 2.48]] },
  diapason: { src: 'assets/ships/diapason.png', glow: 'assets/ships/diapason-glow.png', x: -32, y: -33.1, w: 64, h: 68.2, flame: '#b98cff',
    engines: [[6.1, 28.3, 1.42]] },
  singularite: { src: 'assets/ships/singularite.png', glow: 'assets/ships/singularite-glow.png', x: -32, y: -33.4, w: 64, h: 68.8, flame: '#b46bff',
    engines: [[0, 34.1, 1.6]] },
  faucheuse: { src: 'assets/ships/faucheuse.png', glow: 'assets/ships/faucheuse-glow.png', x: -34, y: -27.4, w: 68, h: 56.8, flame: '#ff5a2a',
    engines: [[4.9, 28.6, 2.14]] },
  kaleido: { src: 'assets/ships/kaleido.png', glow: 'assets/ships/kaleido-glow.png', x: -32, y: -31.2, w: 64, h: 64.3, flame: '#9ff6ff',
    engines: [[8.5, 25.6, 1.83]] },
  phenix: { src: 'assets/ships/phenix.png', glow: 'assets/ships/phenix-glow.png', x: -32, y: -32.6, w: 64, h: 67.1, flame: '#ff8a2a',
    engines: [[6.8, 20.3, 2.05]] },
  essaim: { src: 'assets/ships/essaim.png', glow: 'assets/ships/essaim-glow.png', x: -32, y: -35.4, w: 64, h: 72.8,
    engines: [[19.4, 29.6, 3.0], [7.4, 36.6, 3.0]] },
  lance: { src: 'assets/ships/lance.png', glow: 'assets/ships/lance-glow.png', x: -32, y: -33, w: 64, h: 64.4,
    engines: [[4.1, 27.2, 1.9], [11.2, 23.8, 1.1]] },
};
const cache = {};
export function preloadShipImages() { for (const id in SHIP_IMG) { shipImage(id); if (SHIP_IMG[id].evo) shipImage(id, true); } }
function load(key, D) {
  let c = cache[key];
  if (!c) { c = cache[key] = { D, img: new Image(), glow: new Image(), skins: new Map() }; c.img.src = D.src; if (D.glow) c.glow.src = D.glow; }
  return c.img.complete && c.img.naturalWidth ? c : null;
}
// evo = true : forme évoluée si elle existe (sinon, ou tant qu'elle charge, la forme de base)
export function shipImage(id, evo = false) {
  const B = SHIP_IMG[id];
  if (!B) return null;
  if (evo && B.evo) { const c = load(id + '@evo', { tint: B.tint, ...B.evo }); if (c) return c; }
  return load(id, B);
}
export const hasEvoImage = (id) => !!(SHIP_IMG[id] && SHIP_IMG[id].evo);
// masque réduit pour le reflet animé (moins de pixels à traiter à chaque image)
export function shipMask(c) {
  if (c.mask) return c.mask;
  const im = c.img, k = 256 / im.naturalWidth, cv = document.createElement('canvas');
  cv.width = 256; cv.height = Math.round(im.naturalHeight * k);
  cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
  return (c.mask = cv);
}
// peinture : la coque prend la teinte choisie (luminosité et détails conservés)
export function skinned(c, paint) {
  if (!paint) return c.img;
  let cv = c.skins.get(paint);
  if (cv) return cv;
  const im = c.img; cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  const g = cv.getContext('2d');
  g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'color'; g.globalAlpha = 0.62; g.fillStyle = paint; g.fillRect(0, 0, cv.width, cv.height);
  g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0);
  c.skins.set(paint, cv);
  return cv;
}
