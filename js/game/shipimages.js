// Vaisseaux fournis en images (dessins) : ils remplacent le modèle sculpté du même vaisseau.
// Cadre commun des vaisseaux : x ∈ [-32, 32], y ∈ [-35, 37] (unités du jeu), nez vers le haut.
// engines : tuyères [x, y, rayon] (x > 0 = symétrique) pour les flammes animées dessinées par le jeu.
// flame : couleur des flammes (celle du dessin) quand le vaisseau garde sa peinture d'origine.
// evo : forme évoluée (autre image), affichée à partir de l'évolution ★4.
export const EVO_IMG_TIER = 2; // palier d'évolution (0 à 3) : 2 = ★4
const ETINCELLE_EVO = { metal: 0.35, zones: [[235, 48, 'paint']], src: 'assets/ships/etincelle-evo.png', glow: 'assets/ships/etincelle-evo-glow.png', x: -40, y: -30.3, w: 80, h: 62.7, flame: '#8f7bff',
  engines: [[29.6, 28.0, 1.81], [23.8, 25.8, 1.23], [18.8, 21.7, 1.15], [14.1, 20.2, 1.23], [4.9, 30.2, 2.55]] };
export const SHIP_IMG = {
  etincelle: { metal: 0.9, zones: [[210, 48, 'paint']], src: 'assets/ships/etincelle.png', glow: 'assets/ships/etincelle-glow.png', x: -32, y: -35, w: 64, h: 72.3,
    engines: [[5.8, 33.4, 3.1], [22.1, 26.4, 1.25], [16.6, 24.2, 1.2]], evo: ETINCELLE_EVO },
  souverain: { metal: 0.9, zones: [[210, 48, 'paint']], src: 'assets/ships/etincelle.png', glow: 'assets/ships/etincelle-glow.png', x: -32, y: -35, w: 64, h: 72.3, tint: '#ffbf3a',
    engines: [[5.8, 33.4, 3.1], [22.1, 26.4, 1.25], [16.6, 24.2, 1.2]], evo: { ...ETINCELLE_EVO, flame: '#ffc23d' } },
  paon: { zones: [[165, 42, 'paint']], src: 'assets/ships/paon.png', glow: 'assets/ships/paon-glow.png', x: -32, y: -31.1, w: 64, h: 64.3, flame: '#2ff0d0',
    engines: [[4.9, 28.8, 2.19]],
    evo: { zones: [[165, 45, 'paint']], src: 'assets/ships/paon-evo.png', glow: 'assets/ships/paon-evo-glow.png', x: -38, y: -30.3, w: 76, h: 62.5, flame: '#3fe8ff',
      engines: [[18.4, 24.5, 1.36], [9.4, 29.7, 0.96], [4.6, 28.6, 2.16]] } },
  tonnerre: { metal: 0.25, zones: [[30, 28, 'paint'], [268, 32, 'accent']], src: 'assets/ships/tonnerre.png', glow: 'assets/ships/tonnerre-glow.png', x: -32, y: -37, w: 64, h: 75.9, flame: '#ff9a2a',
    engines: [[5.9, 34.8, 2.48]] },
  diapason: { metal: 0.3, zones: [[255, 38, 'paint']], src: 'assets/ships/diapason.png', glow: 'assets/ships/diapason-glow.png', x: -32, y: -33.1, w: 64, h: 68.2, flame: '#b98cff',
    engines: [[6.1, 28.3, 1.42]] },
  singularite: { metal: 0.3, zones: [[265, 38, 'paint']], src: 'assets/ships/singularite.png', glow: 'assets/ships/singularite-glow.png', x: -32, y: -33.4, w: 64, h: 68.8, flame: '#b46bff',
    engines: [[0, 34.1, 1.6]] },
  faucheuse: { zones: [[5, 42, 'paint']], src: 'assets/ships/faucheuse.png', glow: 'assets/ships/faucheuse-glow.png', x: -34, y: -27.4, w: 68, h: 56.8, flame: '#ff5a2a',
    engines: [[4.9, 28.6, 2.14]] },
  kaleido: { metal: 0.4, zones: [[220, 180, 'paint']], src: 'assets/ships/kaleido.png', glow: 'assets/ships/kaleido-glow.png', x: -32, y: -31.2, w: 64, h: 64.3, flame: '#9ff6ff',
    engines: [[8.5, 25.6, 1.83]] },
  phenix: { metal: 0.25, zones: [[12, 38, 'paint']], src: 'assets/ships/phenix.png', glow: 'assets/ships/phenix-glow.png', x: -32, y: -32.6, w: 64, h: 67.1, flame: '#ff8a2a',
    engines: [[6.8, 20.3, 2.05]] },
  essaim: { metal: 0.2, zones: [[22, 32, 'paint']], src: 'assets/ships/essaim.png', glow: 'assets/ships/essaim-glow.png', x: -32, y: -35.4, w: 64, h: 72.8,
    engines: [[19.4, 29.6, 3.0], [7.4, 36.6, 3.0]] },
  lance: { metal: 0.3, zones: [[315, 36, 'paint']], src: 'assets/ships/lance.png', glow: 'assets/ships/lance-glow.png', x: -32, y: -33, w: 64, h: 64.4,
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
// =====================================================================
//  PEINTURES — repeintes PAR ZONES à partir du dessin (au lieu d'un voile de couleur sur tout le vaisseau) :
//  • carrosserie (la couleur principale du dessin) → teinte de la peinture, ombres et reflets conservés ;
//  • néons et lumières (pixels très lumineux et saturés) → couleur d'accent ;
//  • zone secondaire (ex. éclairs violets de Tonnerre) → accent ;
//  • métal gris, cockpit, détails d'autres couleurs → inchangés (à peine nuancés pour l'harmonie).
//  Le halo des néons (image « glow ») est repeint de la même façon. Résultat mis en cache par peinture.
// =====================================================================
const hex3 = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
function rgb2hsl(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [h, s, l];
}
function hue2(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
function hsl2rgb(h, s, l) {
  h = (((h % 360) + 360) % 360) / 360;
  if (s <= 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return [hue2(p, q, h + 1 / 3), hue2(p, q, h), hue2(p, q, h - 1 / 3)];
}
const hdiff = (a, b) => { const d = ((a - b) % 360 + 540) % 360 - 180; return d; };
// peint une image (ImageData) : zones de la carrosserie → paint, lumières → accent, métal en partie peint (metal = 0..1)
// P, A : { h, c (intensité de couleur 0..1), l (clarté) } ; la clarté suit une courbe « laque » (gamma) :
// une peinture sombre fonce les ombres et les tons moyens mais garde les reflets ; une claire éclaircit sans aplatir.
function paintPixels(data, zones, P, A, metal, glowPass) {
  const gam = Math.log(Math.min(0.92, Math.max(0.08, P.l))) / Math.log(0.5);
  const tone = (l, k) => l + (Math.pow(l, gam) - l) * k;
  const sOf = (c, l) => Math.min(1, c / Math.max(0.04, 1 - Math.abs(2 * l - 1)));
  const dark = Math.min(1, Math.max(0, (0.45 - P.l) / 0.3));         // peinture sombre : 0 (claire) → 1 (noire)
  const mscale = Math.min(1.1, Math.max(0.55, 0.4 + 0.6 * P.l / 0.55)); // coque métal clair (Étincelle) : suit la clarté de la peinture
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) continue;
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
    const [h, s, l] = rgb2hsl(r, g, b);
    const v = Math.max(r, g, b), chroma = v - Math.min(r, g, b);
    let out = null;
    if (chroma > 0.12 && v > 0.12) {
      let zone = null, w = 0;
      for (const z of zones) { const d = Math.abs(hdiff(h, z[0])); if (d <= z[1]) { const k = d < z[1] * 0.7 ? 1 : 1 - (d - z[1] * 0.7) / (z[1] * 0.3); if (k > w) { w = k; zone = z; } } }
      if (zone) {
        const light = glowPass || (l > 0.62 && chroma > 0.42); // néon : très lumineux ET très coloré (un pastel n'en est pas un)
        const dh = hdiff(h, zone[0]) * 0.3;              // garde un peu de variation de teinte (richesse)
        if (zone[2] === 'accent' || light) {
          // lumières et zone secondaire : couleur d'accent, elles restent éclatantes
          const nl = Math.min(0.96, Math.max(l, 0.42 + A.l * 0.4));
          out = hsl2rgb(A.h + dh * 0.5, sOf(A.c * (0.8 + 0.3 * Math.min(1, chroma / 0.6)), nl), nl);
        } else {
          // carrosserie : teinte et intensité de la peinture, courbe de clarté « laque »
          const nl = Math.min(0.97, Math.max(0.03, tone(l, 0.9) * (1 - 0.45 * dark)));
          out = hsl2rgb(P.h + dh, sOf(P.c * (0.35 + 0.5 * Math.min(1, chroma / 0.6)), nl), nl);
        }
        if (w < 1) out = [out[0] * w + r * (1 - w), out[1] * w + g * (1 - w), out[2] * w + b * (1 - w)];
      }
    } else if (!glowPass && v > 0.05) {
      // métal : nuancé vers la peinture (fortement sur les coques grises, comme Étincelle)
      const k = 0.1 + metal * 0.8;
      let nl = tone(l, 0.35 + 0.45 * metal) * (1 - 0.5 * dark * (0.4 + metal));
      if (metal >= 0.5) nl *= mscale;
      nl = Math.min(0.97, nl);
      const pr = hsl2rgb(P.h, sOf(P.c * 0.75, nl), nl);
      out = [r * (1 - k) + pr[0] * k, g * (1 - k) + pr[1] * k, b * (1 - k) + pr[2] * k];
    }
    if (out) { data[i] = out[0] * 255; data[i + 1] = out[1] * 255; data[i + 2] = out[2] * 255; }
  }
}
function repaintCanvas(im, zones, P, A, metal, glowPass) {
  const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0);
  try { const d = g.getImageData(0, 0, cv.width, cv.height); paintPixels(d.data, zones, P, A, metal, glowPass); g.putImageData(d, 0, 0); } catch (e) { /* image illisible : reste d'origine */ }
  return cv;
}
// sk : { paint, accent?, led?, tail? } → { img, glow, mask } repeints (mask : carrosserie, pour les finitions animées)
export function repainted(c, sk) {
  if (!sk || !sk.paint) return null;
  const key = sk.paint + '|' + (sk.accent || '') + '|' + (sk.led || '');
  let R = c.skins.get(key);
  if (R) return R;
  const zones = c.D.zones || [[0, 180, 'paint']], metal = c.D.metal || 0;
  const col = (hx) => { const [r, g, b] = hex3(hx).map((x) => x / 255), [h, , l] = rgb2hsl(r, g, b); return { h, c: Math.max(r, g, b) - Math.min(r, g, b), l }; };
  const P = col(sk.paint);
  // accent : couleur d'accent, sinon traîne / néons ; un accent noir (rayures) laisse des lumières blanches
  let acc = sk.accent || sk.tail || sk.led;
  if (acc && col(acc).l < 0.25) acc = sk.led || sk.tail || '#f4f6ff';
  const A = acc ? col(acc) : { h: P.h, c: Math.min(1, P.c + 0.15), l: Math.max(0.65, P.l) };
  const img = repaintCanvas(c.img, zones, P, A, metal, false);
  const glow = c.glow.complete && c.glow.naturalWidth ? repaintCanvas(c.glow, zones, P, A, 0, true) : null;
  R = { img, glow };
  c.skins.set(key, R);
  return R;
}
