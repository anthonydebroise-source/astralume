// =====================================================================
//  ALIENS PEINTS — les aliens fournis en images remplacent le rendu sculpté.
//  • taille calée sur le cercle de tir de l'alien (w = largeur du dessin, en rayons) ;
//  • teinte du monde : les néons prennent la couleur du monde (mode « teinte » : le métal gris reste gris) ;
//  • ailes découpées qui battent, rotation lente, apparition hors du trou (Fouisseur) ;
//  • flash blanc à l'impact, lueur qui respire, élites en doré.
//  Coordonnées : pixels du dessin d'origine (1024 × 1024).
// =====================================================================
import { ctx, view, setRTS } from '../engine/renderer.js';
import { TAU, rgba } from '../engine/math.js';

const M = (pts, cx) => pts.map(([x, y]) => [2 * cx - x, y]);
export const ALIEN_IMG = {
  // Bulle à pièces : boule dorée bourrée de pièces (pas de teinte : l'or reste or)
  bulle: { src: 'assets/aliens/bulle.png', glow: 'assets/aliens/bulle-glow.png', c: [512, 509], span: [44, 980], w: 2.4, tint: false, spin: 0.5, pulse: true },
  // Mante : insecte de face, 4 ailes qui battent
  mante: {
    src: 'assets/aliens/mante.png', glow: 'assets/aliens/mante-glow.png', c: [470, 520], span: [146, 908], w: 3.2, tint: true,
    wings: [
      { poly: [[140, 70], [215, 85], [300, 160], [380, 260], [428, 345], [405, 398], [372, 430], [300, 425], [200, 378], [150, 332], [150, 300], [172, 290], [160, 200]], pivot: [415, 380], side: -1 },
      { poly: [[906, 92], [880, 150], [800, 250], [890, 338], [896, 356], [860, 382], [760, 420], [622, 446], [598, 420], [578, 398], [592, 360], [650, 290], [760, 190], [852, 118]], pivot: [592, 398], side: 1 },
    ],
  },
  // Fouisseur : boule blindée à griffes qui sort de son trou (au sol)
  fouisseur: { src: 'assets/aliens/fouisseur.png', glow: 'assets/aliens/fouisseur-glow.png', c: [512, 512], span: [78, 944], w: 2.6, tint: true, burrow: true, wobble: 0.08 },
};
export const hasAlienImage = (type) => !!ALIEN_IMG[type];

// ---------- Chargement ----------
const imgs = {};
function load(src) {
  let im = imgs[src];
  if (!im) { im = imgs[src] = new Image(); im.decoding = 'async'; im.src = src; }
  return im.complete && im.naturalWidth ? im : null;
}
export function preloadAlienImages(types) { for (const t of types || Object.keys(ALIEN_IMG)) { const D = ALIEN_IMG[t]; if (D) { load(D.src); load(D.glow); } } }

// ---------- Préparation (teinte + réduction à la taille d'affichage, en cache) ----------
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
// réduit une toile par étapes de moitié (réduction propre, sans scintillement)
function shrink(src, w, h) {
  let s = src;
  while (s.width / 2 > w * 1.1) { const c = cvs(s.width / 2, s.height / 2), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, c.width, c.height); s = c; }
  const c = cvs(w, h), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, c.width, c.height);
  return c;
}
function tinted(im, col) {
  const c = cvs(im.naturalWidth || im.width, im.naturalHeight || im.height), g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  if (col) { g.globalCompositeOperation = 'hue'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); }
  return c;
}
function polyPath(g, pts, k) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k))); g.closePath(); }
const cache = new Map();
function art(type, col, pxW) {
  const D = ALIEN_IMG[type], key = type + '|' + (col || '') + '|' + pxW;
  let A = cache.get(key);
  if (A) return A;
  const im = load(D.src), gl = load(D.glow);
  if (!im || !gl) return null;
  const k = im.naturalWidth / 1024;                         // le dessin peut être fourni réduit
  const full = tinted(im, D.tint ? col : null), glowT = tinted(gl, D.tint ? col : null);
  const out = pxW / ((D.span[1] - D.span[0]) * k);          // pixels affichés par pixel source
  const W = Math.round(full.width * out), H = Math.round(full.height * out);
  // ailes : découpées et retirées du corps
  const wings = (D.wings || []).map((w) => {
    const c = cvs(full.width, full.height), g = c.getContext('2d');
    polyPath(g, w.poly, k); g.clip(); g.drawImage(full, 0, 0);
    return { c: shrink(c, W, H), w };
  });
  let body = full;
  if (D.wings) { body = cvs(full.width, full.height); const g = body.getContext('2d'); g.drawImage(full, 0, 0); g.globalCompositeOperation = 'destination-out'; for (const w of D.wings) { polyPath(g, w.poly, k); g.fill(); } }
  const flash = cvs(full.width, full.height), fg = flash.getContext('2d');
  fg.drawImage(im, 0, 0); fg.globalCompositeOperation = 'source-in'; fg.fillStyle = '#ffffff'; fg.fillRect(0, 0, flash.width, flash.height);
  A = { D, k, out, body: shrink(body, W, H), glow: shrink(glowT, W, H), flash: shrink(flash, W, H), wings, W, H };
  if (cache.size > 120) cache.clear();
  cache.set(key, A);
  return A;
}

// ---------- Dessin en jeu ----------
// renvoie false si l'alien n'a pas de dessin (ou s'il n'est pas encore chargé) : le jeu garde alors l'ancien rendu
export function drawAlienImage(e, g) {
  const D = ALIEN_IMG[e.type];
  if (!D) return false;
  const k = (e.r / e.T.r) * e.scale, Wu = D.w * e.T.r * k;            // largeur du dessin, en unités du jeu
  const pxW = Math.max(16, Math.ceil((Wu * view.rs) / 8) * 8);         // taille affichée réelle (arrondie : cache)
  const col = e.elite ? '#ffd23f' : e.cg;
  const A = art(e.type, col, pxW);
  if (!A) { load(D.src); return false; }
  const t = e.t, u = Wu / pxW;                                        // unités par pixel de la toile réduite
  const sk = A.k * A.out;                                             // pixels réduits par pixel du dessin (1024)
  const ox = D.c[0] * sk, oy = D.c[1] * sk;                           // centre de l'alien dans la toile réduite
  let rot = (e.face || 0) + (D.spin ? t * D.spin : 0) + (D.wobble ? Math.sin(t * 2.3 + e.seed) * D.wobble : 0);
  const c = ctx;
  // Fouisseur : le trou, puis l'alien qui en sort
  let pop = 1;
  if (D.burrow) {
    pop = e.data.pop || 0;
    setRTS(e.x, e.y, 0, e.scale, e.scale);
    const r = e.r;
    c.globalAlpha = 1;
    c.fillStyle = '#05020c'; c.beginPath(); c.ellipse(0, 2, r * 1.1, r * 0.75, 0, 0, TAU); c.fill();
    c.strokeStyle = rgba(e.cg, 0.6); c.lineWidth = 2; c.stroke();
    if (pop <= 0.02) return true;
  }
  const br = D.pulse ? 1 + 0.04 * Math.sin(t * 5 + e.seed) : 1;
  setRTS(e.x, e.y, rot, u * pop * br, u * pop * br);
  c.globalAlpha = e.alpha;
  // ailes derrière le corps, qui battent vite autour de leur attache
  for (const W of A.wings) {
    const px = W.w.pivot[0] * sk - ox, py = W.w.pivot[1] * sk - oy;
    const a = W.w.side * (0.1 + 0.13 * Math.sin(t * 38 + e.seed * 3));
    c.save(); c.translate(px, py); c.rotate(a); c.translate(-px, -py); c.drawImage(W.c, -ox, -oy); c.restore();
  }
  c.drawImage(A.body, -ox, -oy);
  // néons qui respirent
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = e.alpha * (0.45 + 0.3 * Math.sin(t * 4 + e.seed) + (e.elite ? 0.25 : 0));
  c.drawImage(A.glow, -ox, -oy);
  if (e.flash > 0) { c.globalAlpha = Math.min(0.8, e.flash * 8) * e.alpha; c.drawImage(A.flash, -ox, -oy); }
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  return true;
}
