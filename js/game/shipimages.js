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
  tonnerre: { metal: 0.25, neonL: 0.8, zones: [[30, 28, 'paint'], [268, 32, 'accent']], src: 'assets/ships/tonnerre.png', glow: 'assets/ships/tonnerre-glow.png', x: -32, y: -37, w: 64, h: 75.9, flame: '#ff9a2a',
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
//  PEINTURES — vraies FINITIONS appliquées sur l'éclairage du dessin (voir js/game/skins.js) :
//  • la carrosserie (couleur principale du dessin, et le métal gris selon « metal ») reçoit un DÉGRADÉ
//    ombre → couleur → reflet calé sur sa luminosité (niveaux auto : contraste plein, jamais délavé) ;
//  • la finition ajoute sa matière : bandes, caméléon, nébuleuse étoilée, or/chrome brossé, veines de lave,
//    facettes de cristal, fibre de carbone, chevrons de sucre d'orge ;
//  • néons et lumières → couleur d'accent ; cockpit et détails d'autres couleurs → inchangés.
//  Résultat mis en cache (10 peintures au plus en mémoire) avec ses effets animés : alt (caméléon),
//  emi (lave qui bat), pts (points d'éclat / étoiles).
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
const hdiff = (a, b) => ((a - b) % 360 + 540) % 360 - 180;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// bruit de valeur (motifs : nébuleuse, lave, brossé)
function hash2(x, y) { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) { let s = 0, a = 0.5; for (let o = 0; o < 4; o++) { s += a * vnoise(x, y); x = x * 2.03 + 1.7; y = y * 2.03 - 0.9; a *= 0.5; } return s / 0.9375; }
// dégradé : liste de couleurs (#hex ou [r,g,b] 0..1) → tableau de [r,g,b] 0..1
const rampOf = (st) => st.map((c) => (typeof c === 'string' ? hex3(c).map((v) => v / 255) : c));
function rampAt(R, t, o) {
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const f = t * (R.length - 1), i = Math.min(R.length - 2, f | 0), k = f - i, a = R[i], b = R[i + 1];
  o[0] = a[0] + (b[0] - a[0]) * k; o[1] = a[1] + (b[1] - a[1]) * k; o[2] = a[2] + (b[2] - a[2]) * k;
  return o;
}
// ancienne peinture d'une seule couleur (teinte du Souverain…) → dégradé ombre → couleur → reflet
function rampFromPaint(hx) {
  const [r, g, b] = hex3(hx).map((v) => v / 255), [h, s, l] = rgb2hsl(r, g, b);
  return [[0.05, 1], [0.2, 1], [Math.max(0.32, Math.min(0.6, l)), 1], [0.74, 0.9], [0.94, 0.45]].map(([L, k]) => hsl2rgb(h, s * k, L));
}
const colHSL = (hx) => { const [r, g, b] = hex3(hx).map((x) => x / 255), [h, , l] = rgb2hsl(r, g, b); return { h, c: Math.max(r, g, b) - Math.min(r, g, b), l }; };
const sOf = (c, l) => Math.min(1, c / Math.max(0.04, 1 - Math.abs(2 * l - 1)));
function zoneOf(zones, h) {
  let zone = null, w = 0;
  for (const z of zones) { const d = Math.abs(hdiff(h, z[0])); if (d <= z[1]) { const k = d < z[1] * 0.7 ? 1 : 1 - (d - z[1] * 0.7) / (z[1] * 0.3); if (k > w) { w = k; zone = z; } } }
  return zone ? [zone, w] : null;
}
// néon repeint dans la couleur d'accent (garde sa luminosité : il reste éclatant)
function accentPx(A, l, chroma, o) {
  const nl = Math.min(0.96, Math.max(l, 0.42 + A.l * 0.4)), c = hsl2rgb(A.h, sOf(A.c * (0.8 + 0.3 * Math.min(1, chroma / 0.6)), nl), nl);
  o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; return o;
}
const pct = (hist, q) => { let tot = 0; for (let k = 0; k < 256; k++) tot += hist[k]; const lim = tot * q; let acc = 0; for (let k = 0; k < 256; k++) { acc += hist[k]; if (acc >= lim) return k / 255; } return 1; };

function paintFinish(im, D, sk, A) {
  const W = im.naturalWidth, H = im.naturalHeight;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0);
  let d;
  try { d = g.getImageData(0, 0, W, H); } catch (e) { return { img: cv }; }
  const px = d.data, n = W * H, zones = D.zones || [[0, 180, 'paint']], metal = Math.max(D.metal || 0, sk.metal || 0); // or/chrome : toute la coque devient métal poli
  const neonL = D.neonL || 0.62; // au-dessus : néon (Tonnerre : sa coque dorée très vive n'en est pas un)
  const cls = new Uint8Array(n), wz = new Float32Array(n), lum = new Float32Array(n), hb = new Uint32Array(256), hm = new Uint32Array(256);
  // passe 1 : carrosserie (1), néon (2), métal (3) + histogrammes de luminosité (niveaux auto)
  for (let i = 0, j = 0; j < n; i += 4, j++) {
    if (px[i + 3] < 8) continue;
    const r = px[i] / 255, gg = px[i + 1] / 255, b = px[i + 2] / 255, v = Math.max(r, gg, b), mn = Math.min(r, gg, b), ch = v - mn;
    const L = (v + mn) * 0.25 + (0.299 * r + 0.587 * gg + 0.114 * b) * 0.5;
    lum[j] = L;
    if (ch > 0.12 && v > 0.12) {
      const z = zoneOf(zones, rgb2hsl(r, gg, b)[0]);
      if (z) { wz[j] = z[1]; if (z[0][2] === 'accent' || ((v + mn) / 2 > neonL && ch > 0.42)) cls[j] = 2; else { cls[j] = 1; hb[Math.min(255, L * 255 | 0)]++; } }
    } else if (v > 0.05) { cls[j] = 3; wz[j] = 1; hm[Math.min(255, L * 255 | 0)]++; }
  }
  const bLo = pct(hb, 0.03), bHi = Math.max(bLo + 0.15, pct(hb, 0.985)), mLo = pct(hm, 0.03), mHi = Math.max(mLo + 0.15, pct(hm, 0.985));
  const F = sk.finish || 'laque', R1 = rampOf(sk.ramp || rampFromPaint(sk.paint)), R2 = sk.ramp2 ? rampOf(sk.ramp2) : R1, RB = sk.bandes ? rampOf(sk.bandes) : null;
  const CL = sk.clouds ? rampOf(sk.clouds) : null, LAVA = sk.lava ? rampOf(sk.lava) : null, GREEN = rampOf(['#003a1a', '#14a04a', '#7dffb0']);
  const alt = F === 'cameleon' ? new Uint8ClampedArray(px) : null, emi = LAVA ? new ImageData(W, H) : null;
  const pts = [], K = F === 'galaxie' ? 30 : F === 'magma' ? 0 : 18; let seen = 0;
  const kx = D.w / W, ky = D.h / H, o = [0, 0, 0], o2 = [0, 0, 0], t3 = [0, 0, 0];
  for (let i = 0, j = 0; j < n; i += 4, j++) {
    const c = cls[j];
    if (!c) continue;
    const r = px[i] / 255, gg = px[i + 1] / 255, b = px[i + 2] / 255;
    if (c === 2) {
      const v = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      accentPx(A, (v + mn) / 2, v - mn, o);
      const w = wz[j];
      px[i] = (o[0] * w + r * (1 - w)) * 255; px[i + 1] = (o[1] * w + gg * (1 - w)) * 255; px[i + 2] = (o[2] * w + b * (1 - w)) * 255;
      if (alt) { alt[i] = px[i]; alt[i + 1] = px[i + 1]; alt[i + 2] = px[i + 2]; }
      continue;
    }
    const x = j % W, y = (j / W) | 0, gx = D.x + x * kx, gy = D.y + y * ky, ax = Math.abs(gx);
    let ln = c === 1 ? (lum[j] - bLo) / (bHi - bLo) : (lum[j] - mLo) / (mHi - mLo);
    ln = ln < 0 ? 0 : ln > 1 ? 1 : ln;
    ln = ln * 0.65 + ln * ln * (3 - 2 * ln) * 0.35;  // un peu plus de relief
    const mixK = c === 1 ? wz[j] : 0.08 + metal * 0.84;
    let altK = -1;
    if (F === 'cameleon') {
      rampAt(R1, ln, o); rampAt(R2, ln, o2);
      altK = smooth(0.12, 0.88, (gy - D.y) / D.h * 0.8 + ax / (D.w * 0.5) * 0.4);
      t3[0] = o[0] + (o2[0] - o[0]) * (1 - altK); t3[1] = o[1] + (o2[1] - o[1]) * (1 - altK); t3[2] = o[2] + (o2[2] - o[2]) * (1 - altK);
      o[0] += (o2[0] - o[0]) * altK; o[1] += (o2[1] - o[1]) * altK; o[2] += (o2[2] - o[2]) * altK;
    } else if (F === 'galaxie') {
      const neb = fbm(gx / 13 + 3.1, gy / 13 + 7.7), neb2 = fbm(gx / 6.5 - 2, gy / 6.5 + 5);
      rampAt(R1, ln * 0.62 + (neb - 0.5) * 0.5 + 0.12, o);
      // nuages de gaz colorés (deux couleurs) puis poussière d'étoiles
      const cl = smooth(0.4, 0.78, neb2) * (0.35 + 0.65 * ln);
      if (CL) { rampAt(CL, smooth(0.32, 0.68, neb), o2); o[0] += o2[0] * cl * 0.85; o[1] += o2[1] * cl * 0.85; o[2] += o2[2] * cl * 0.85; }
      const cx = Math.floor(gx / 1.3), cy = Math.floor(gy / 1.3), hs = hash2(cx + 91, cy + 37);
      if (hs > 0.78) {
        const sx = (cx + 0.2 + 0.6 * hash2(cx, cy + 5)) * 1.3, sy = (cy + 0.2 + 0.6 * hash2(cx + 9, cy)) * 1.3, rad = 0.16 + 0.34 * (hs - 0.78) / 0.22;
        const st = Math.max(0, 1 - Math.hypot(gx - sx, gy - sy) / rad);
        o[0] += st * st; o[1] += st * st; o[2] += st * st;
      }
    } else if (F === 'or' || F === 'chrome') {
      rampAt(R1, ln + (vnoise(gx * 0.22, gy * 4.5) - 0.5) * (F === 'or' ? 0.09 : 0.06), o);
    } else if (F === 'magma') {
      rampAt(R1, ln * 0.92, o);
      const ridge = 1 - Math.abs(2 * fbm(gx / 7 + 1.7, gy / 7 - 4.2) - 1);
      const vein = smooth(0.86, 0.965, ridge) * (0.35 + 0.65 * smooth(0.3, 0.7, fbm(gx / 15 + 4, gy / 15)));
      if (vein > 0.01) {
        rampAt(LAVA, vein, o2);
        o[0] += (o2[0] - o[0]) * vein; o[1] += (o2[1] - o[1]) * vein; o[2] += (o2[2] - o[2]) * vein;
        const e = emi.data, a = vein * mixK;
        e[i] = o2[0] * 255; e[i + 1] = o2[1] * 255; e[i + 2] = o2[2] * 255; e[i + 3] = a * 255;
      }
    } else if (F === 'glace') {
      const f = hash2(Math.floor(gx / 3.2 + gy / 5.1), Math.floor(gy / 3.2 - gx / 5.1));
      rampAt(R1, ln + (f - 0.5) * 0.22, o);
      // diamant : chaque facette disperse la lumière dans une couleur de l'arc-en-ciel
      if (sk.prism) { const pc = hsl2rgb(f * 720, 1, 0.6), k = 0.32 * (0.4 + 0.6 * ln); o[0] += (pc[0] - o[0]) * k; o[1] += (pc[1] - o[1]) * k; o[2] += (pc[2] - o[2]) * k; }
      const fs = hash2(Math.floor(gx / 0.8) + 17, Math.floor(gy / 0.8) - 3);
      if (fs > 0.965) { const k = 0.5 * ln + 0.3; o[0] += k; o[1] += k; o[2] += k; }
    } else if (F === 'carbone') {
      const s = 0.9, cx = Math.floor(gx / s), cy = Math.floor(gy / (s * 0.5)), tw = ((cx + cy) & 3) < 2;
      const fr = tw ? (gx / s - cx) : (gy / (s * 0.5) - cy);
      rampAt(R1, ln * 0.8 + (tw ? 0.1 : 0.02) + Math.sin(fr * Math.PI) * 0.06, o);
    } else if (F === 'sucre') {
      rampAt(R1, ln, o);
      const s = (ax * 0.62 + gy * 0.78) / 9, f = s - Math.floor(s);
      const red = smooth(0.02, 0.07, f) - smooth(0.42, 0.47, f), grn = smooth(0.64, 0.67, f) - smooth(0.75, 0.78, f);
      if (red > 0) { rampAt(R2, ln, o2); o[0] += (o2[0] - o[0]) * red; o[1] += (o2[1] - o[1]) * red; o[2] += (o2[2] - o[2]) * red; }
      if (grn > 0) { rampAt(GREEN, ln, o2); o[0] += (o2[0] - o[0]) * grn * 0.9; o[1] += (o2[1] - o[1]) * grn * 0.9; o[2] += (o2[2] - o[2]) * grn * 0.9; }
    } else {
      rampAt(R1, ln, o);   // laque
    }
    if (RB) {
      // bandes de course jumelles de chaque côté de l'axe
      const bw = smooth(1.05, 1.35, ax) * (1 - smooth(2.95, 3.25, ax));
      if (bw > 0) { rampAt(RB, ln, o2); o[0] += (o2[0] - o[0]) * bw; o[1] += (o2[1] - o[1]) * bw; o[2] += (o2[2] - o[2]) * bw; if (altK >= 0) { t3[0] += (o2[0] - t3[0]) * bw; t3[1] += (o2[1] - t3[1]) * bw; t3[2] += (o2[2] - t3[2]) * bw; } }
    }
    px[i] = (Math.min(1, o[0]) * mixK + r * (1 - mixK)) * 255; px[i + 1] = (Math.min(1, o[1]) * mixK + gg * (1 - mixK)) * 255; px[i + 2] = (Math.min(1, o[2]) * mixK + b * (1 - mixK)) * 255;
    if (alt) { alt[i] = (t3[0] * mixK + r * (1 - mixK)) * 255; alt[i + 1] = (t3[1] * mixK + gg * (1 - mixK)) * 255; alt[i + 2] = (t3[2] * mixK + b * (1 - mixK)) * 255; }
    // points d'éclat (reflets les plus vifs) ou étoiles (galaxie), tirés au hasard
    if (K && mixK > 0.5 && (F === 'galaxie' ? ln > 0.25 : ln > 0.86)) { seen++; if (pts.length < K) pts.push([gx, gy]); else { const q = Math.floor(Math.random() * seen); if (q < K) pts[q] = [gx, gy]; } }
  }
  g.putImageData(d, 0, 0);
  const out = { img: cv, pts };
  if (alt) { const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; c2.getContext('2d').putImageData(new ImageData(alt, W, H), 0, 0); out.alt = c2; }
  if (emi) { const c3 = document.createElement('canvas'); c3.width = W >> 1; c3.height = H >> 1; const t = document.createElement('canvas'); t.width = W; t.height = H; t.getContext('2d').putImageData(emi, 0, 0); c3.getContext('2d').drawImage(t, 0, 0, c3.width, c3.height); out.emi = c3; }
  return out;
}
// halo des néons repeint dans la couleur d'accent (demi-résolution : il est flou de toute façon)
function paintGlow(im, D, A) {
  const W = Math.max(1, im.naturalWidth >> 1), H = Math.max(1, im.naturalHeight >> 1), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0, W, H);
  try {
    const d = g.getImageData(0, 0, W, H), px = d.data, zones = D.zones || [[0, 180, 'paint']], o = [0, 0, 0];
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 8) continue;
      const r = px[i] / 255, gg = px[i + 1] / 255, b = px[i + 2] / 255, v = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      if (v - mn <= 0.12 || v <= 0.12) continue;
      const z = zoneOf(zones, rgb2hsl(r, gg, b)[0]);
      if (!z) continue;
      accentPx(A, (v + mn) / 2, v - mn, o);
      const w = z[1];
      px[i] = (o[0] * w + r * (1 - w)) * 255; px[i + 1] = (o[1] * w + gg * (1 - w)) * 255; px[i + 2] = (o[2] * w + b * (1 - w)) * 255;
    }
    g.putImageData(d, 0, 0);
  } catch (e) { /* image illisible : reste d'origine */ }
  return cv;
}
// cache commun : 10 peintures au plus (une peinture pèse plusieurs Mo de mémoire sur iPhone)
const LRU = [];
// sk : peinture (skins.js) → { img, glow, alt?, emi?, pts } repeints
export function repainted(c, sk) {
  if (!sk || !(sk.paint || sk.ramp)) return null;
  const key = sk.name + '|' + sk.paint + '|' + (sk.accent || '') + '|' + (sk.finish || '');
  let R = c.skins.get(key);
  if (R) return R;
  // accent : couleur d'accent, sinon traîne / néons ; un accent trop sombre laisse des lumières blanches
  let acc = sk.accent || sk.tail || sk.led;
  if (acc && colHSL(acc).l < 0.25) acc = sk.led || sk.tail || '#f4f6ff';
  const P = colHSL(sk.paint || '#888888');
  const A = acc ? colHSL(acc) : { h: P.h, c: Math.min(1, P.c + 0.15), l: Math.max(0.65, P.l) };
  R = paintFinish(c.img, c.D, sk, A);
  R.glow = c.glow.complete && c.glow.naturalWidth ? paintGlow(c.glow, c.D, A) : null;
  c.skins.set(key, R);
  LRU.push([c, key]);
  while (LRU.length > 10) { const [oc, ok] = LRU.shift(); oc.skins.delete(ok); }
  return R;
}
