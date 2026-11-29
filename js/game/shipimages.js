// Vaisseaux fournis en images (dessins) : ils remplacent le modèle sculpté du même vaisseau.
// Cadre commun des vaisseaux : x ∈ [-32, 32], y ∈ [-35, 37] (unités du jeu), nez vers le haut.
// engines : tuyères [x, y, rayon] (x > 0 = symétrique) pour les flammes animées dessinées par le jeu.
export const SHIP_IMG = {
  etincelle: { src: 'assets/ships/etincelle.png', glow: 'assets/ships/etincelle-glow.png', x: -32, y: -35, w: 64, h: 72.3,
    engines: [[5.8, 33.4, 3.1], [22.1, 26.4, 1.25], [16.6, 24.2, 1.2]] },
};
const cache = {};
export function preloadShipImages() { for (const id in SHIP_IMG) shipImage(id); }
export function shipImage(id) {
  const D = SHIP_IMG[id];
  if (!D) return null;
  let c = cache[id];
  if (!c) { c = cache[id] = { D, img: new Image(), glow: new Image(), skins: new Map() }; c.img.src = D.src; if (D.glow) c.glow.src = D.glow; }
  return c.img.complete && c.img.naturalWidth ? c : null;
}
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
