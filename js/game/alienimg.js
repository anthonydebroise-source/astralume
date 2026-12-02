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
  // Tourelle-bulbe : tourne pour viser le joueur (canon dessiné vers le bas), posée sur un socle
  tourelle: { src: 'assets/aliens/tourelle.png', glow: 'assets/aliens/tourelle-glow.png', c: [512, 470], span: [163, 861], w: 2.6, tint: true, aim: true, socket: true },
  // Globule : l'œil hérissé de pointes, l'alien de base
  globule: { src: 'assets/aliens/globule.png', glow: 'assets/aliens/globule-glow.png', c: [512, 482], span: [31, 993], w: 3.1, tint: true, pulse: true },
  // Scindeur : deux carapaces qui s'écartent et se referment (il se divise en mourant)
  scindeur: {
    src: 'assets/aliens/scindeur.png', glow: 'assets/aliens/scindeur-glow.png', c: [512, 512], span: [68, 955], w: 2.4, tint: true,
    wings: [
      { poly: [[80, 330], [150, 170], [260, 95], [402, 78], [398, 180], [330, 282], [290, 380], [276, 500], [290, 640], [330, 762], [402, 882], [384, 962], [250, 902], [130, 772], [75, 602], [66, 452]], slide: 9, side: -1, sp: 3 },
      { poly: M([[80, 330], [150, 170], [260, 95], [402, 78], [398, 180], [330, 282], [290, 380], [276, 500], [290, 640], [330, 762], [402, 882], [384, 962], [250, 902], [130, 772], [75, 602], [66, 452]], 512), slide: 9, side: 1, sp: 3 },
    ],
  },
  // Dardeur : flèche blindée qui s'oriente dans le sens de son piqué
  dardeur: { src: 'assets/aliens/dardeur.png', glow: 'assets/aliens/dardeur-glow.png', c: [512, 505], span: [113, 909], w: 3.3, tint: true },
  // Pollinisateur : abeille qui soigne, 4 ailes qui battent
  pollen: {
    src: 'assets/aliens/pollen.png', glow: 'assets/aliens/pollen-glow.png', c: [512, 500], span: [91, 938], w: 4.2, tint: true,
    wings: [
      { poly: [[92, 102], [180, 98], [300, 178], [398, 300], [428, 400], [424, 470], [392, 492], [300, 482], [200, 472], [138, 432], [150, 380], [228, 352]], pivot: [420, 445], side: -1 },
      { poly: M([[92, 102], [180, 98], [300, 178], [398, 300], [428, 400], [424, 470], [392, 492], [300, 482], [200, 472], [138, 432], [150, 380], [228, 352]], 512), pivot: [604, 445], side: 1 },
    ],
  },
  // Glouton : boule gloutonne dans son armure, gueule grande ouverte (il gobe tes pièces) ; mâchoire qui claque
  glouton: { src: 'assets/aliens/glouton.png', glow: 'assets/aliens/glouton-glow.png', c: [512, 512], span: [147, 876], w: 2.7, tint: true, chomp: true },
  // Tournoyeur : shuriken à 5 lames et œil central ; il tourne sur lui-même (rotation donnée par le jeu)
  tournoyeur: { src: 'assets/aliens/tournoyeur.png', glow: 'assets/aliens/tournoyeur-glow.png', c: [512, 512], span: [96, 960], w: 3.2, tint: true },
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
  let rot = (D.aim ? (e.data.aim ?? Math.PI / 2) - Math.PI / 2 : e.face || 0) + (D.spin ? t * D.spin : 0) + (D.wobble ? Math.sin(t * 2.3 + e.seed) * D.wobble : 0);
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
  if (D.socket) {
    setRTS(e.x, e.y, 0, e.scale, e.scale);
    c.globalAlpha = e.alpha; c.fillStyle = 'rgba(0,0,0,0.5)'; c.beginPath(); c.ellipse(0, 4, e.r * 1.3, e.r * 1.1, 0, 0, TAU); c.fill();
    c.strokeStyle = rgba(e.cg, 0.45); c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, 3, e.r * 1.22, e.r * 1.02, 0, 0, TAU); c.stroke();
  }
  const br = D.pulse ? 1 + 0.04 * Math.sin(t * 5 + e.seed) : 1;
  const ch = D.chomp ? Math.pow(Math.abs(Math.sin(t * 4 + e.seed)), 6) * 0.08 : 0; // « gloups »
  setRTS(e.x, e.y, rot, u * pop * br * (1 + ch), u * pop * br * (1 - ch));
  c.globalAlpha = e.alpha;
  // ailes derrière le corps, qui battent vite autour de leur attache
  for (const W of A.wings) {
    if (W.w.slide) { const dx = W.w.side * W.w.slide * sk * (0.5 + 0.5 * Math.sin(t * (W.w.sp || 3) + e.seed)); c.drawImage(W.c, -ox + dx, -oy); continue; }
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
