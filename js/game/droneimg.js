// =====================================================================
//  DRONES PEINTS — les drones fournis en images remplacent le rendu sculpté
//  (en jeu, dans les menus et dans les capsules).
//  • w = largeur du dessin, en unités du jeu (cadre d'un drone : 46 unités) ;
//  • pièces mobiles découpées : tourelle qui vise (Sentinelle), bras qui attrapent (Glaneur) ;
//  • rotation lente, réacteurs, néons qui respirent. Les drones gardent leur couleur (pas de teinte).
//  Coordonnées : pixels du dessin d'origine (1024 × 1024).
// =====================================================================
import { TAU, rgba, lighten } from '../engine/math.js';

const M = (pts, cx) => pts.map(([x, y]) => [2 * cx - x, y]);
const ARM_LL = [[85, 645], [200, 645], [258, 606], [298, 578], [336, 582], [364, 618], [368, 668], [332, 694], [262, 712], [222, 742], [212, 805], [85, 805]];
export const DRONE_IMG = {
  // Sentinelle : chasseur cyan, la tourelle à double canon pivote vers sa cible
  sentinelle: {
    src: 'assets/drones/sentinelle.png', glow: 'assets/drones/sentinelle-glow.png', c: [512, 480], span: [69, 954], w: 34,
    turret: { poly: [[456, 64], [568, 64], [568, 262], [594, 262], [594, 452], [430, 452], [420, 262], [456, 262]], pivot: [512, 385], floor: [512, 385, 86] },
    flames: [[512, 824, 30], [302, 728, 20], [722, 728, 20]],
  },
  // Glaneur : disque doré qui tourne doucement, ses 3 bras à pinces attrapent à tour de rôle
  glaneur: {
    src: 'assets/drones/glaneur.png', glow: 'assets/drones/glaneur-glow.png', c: [512, 512], span: [91, 932], w: 37, spin: 0.7,
    arms: [
      { poly: [[425, 72], [600, 72], [600, 198], [560, 198], [560, 300], [550, 320], [474, 320], [464, 300], [464, 198], [425, 198]], pivot: [512, 312], ph: 0 },
      { poly: ARM_LL, pivot: [335, 640], ph: 2.1 },
      { poly: M(ARM_LL, 512), pivot: [689, 640], ph: 4.2 },
    ],
  },
  // Égide : moyeu d'acier qui tient 3 plaques de bouclier ; le tout tourne, les plaques pulsent
  egide: { src: 'assets/drones/egide.png', glow: 'assets/drones/egide-glow.png', c: [512, 540], span: [120, 903], w: 42, spin: 1.2, pulse: true },
};
export const hasDroneImage = (id) => !!DRONE_IMG[id];

// ---------- Chargement ----------
const imgs = {};
function load(src) {
  let im = imgs[src];
  if (!im) { im = imgs[src] = new Image(); im.decoding = 'async'; im.src = src; }
  return im.complete && im.naturalWidth ? im : null;
}
for (const D of Object.values(DRONE_IMG)) { load(D.src); load(D.glow); }

// ---------- Préparation (découpe des pièces + réduction à la taille d'affichage, en cache) ----------
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
function shrink(src, w, h) {
  let s = src;
  while (s.width / 2 > w * 1.1) { const c = cvs(s.width / 2, s.height / 2), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, c.width, c.height); s = c; }
  const c = cvs(w, h), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, c.width, c.height);
  return c;
}
const poly = (g, pts, k) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k))); g.closePath(); };
const clipOf = (im, pts, k) => { const c = cvs(im.naturalWidth, im.naturalHeight), g = c.getContext('2d'); poly(g, pts, k); g.clip(); g.drawImage(im, 0, 0); return c; };
const cache = new Map();
function art(id, pxW) {
  const key = id + '|' + pxW;
  let A = cache.get(key);
  if (A) return A;
  const D = DRONE_IMG[id], im = load(D.src), gl = load(D.glow);
  if (!im || !gl) return null;
  const k = im.naturalWidth / 1024, out = pxW / ((D.span[1] - D.span[0]) * k);
  const W = Math.round(im.naturalWidth * out), H = Math.round(im.naturalHeight * out);
  const cut = [...(D.turret ? [D.turret.poly] : []), ...(D.arms || []).map((a) => a.poly)];
  const body = cvs(im.naturalWidth, im.naturalHeight), bg = body.getContext('2d');
  bg.drawImage(im, 0, 0);
  if (cut.length) { bg.globalCompositeOperation = 'destination-out'; for (const p of cut) { poly(bg, p, k); bg.fill(); } }
  // fond du puits de la tourelle (visible quand elle pivote)
  if (D.turret) { const [fx, fy, fr] = D.turret.floor; bg.globalCompositeOperation = 'destination-over'; bg.fillStyle = '#1b1f2a'; bg.beginPath(); bg.arc(fx * k, fy * k, fr * k, 0, TAU); bg.fill(); }
  A = {
    k, out, body: shrink(body, W, H), glow: shrink(gl, W, H),
    turret: D.turret ? shrink(clipOf(im, D.turret.poly, k), W, H) : null,
    arms: (D.arms || []).map((a) => ({ a, c: shrink(clipOf(im, a.poly, k), W, H) })),
  };
  if (cache.size > 40) cache.clear();
  cache.set(key, A);
  return A;
}

// ---------- Dessin ----------
// Au point courant (repère en unités du jeu). Renvoie false si le drone n'a pas d'image (ou pas encore chargée).
export function drawDroneImage(c, id, t, sc = 1, aim = -Math.PI / 2, col = '#ffffff') {
  const D = DRONE_IMG[id];
  if (!D) return false;
  let px = 4;
  try { const m = c.getTransform(); px = Math.hypot(m.a, m.b) * sc; } catch (_) { /* */ }
  const pxW = Math.max(16, Math.min(1024, Math.ceil((D.w * px) / 8) * 8));
  const A = art(id, pxW);
  if (!A) return false;
  const sk = A.k * A.out, ox = D.c[0] * sk, oy = D.c[1] * sk, u = D.w / pxW, a0 = c.globalAlpha;
  c.save(); c.scale(sc * u, sc * u);                                   // repère : pixels de la toile réduite
  // réacteurs (derrière le drone)
  if (D.flames) {
    const fl = 0.8 + 0.2 * Math.sin(t * 43);
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, r] of D.flames) {
      const X = x * sk - ox, Y = y * sk - oy, R = r * sk, L = R * 5.5 * fl, gr = c.createLinearGradient(0, Y, 0, Y + L);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, lighten(col, 0.3)); gr.addColorStop(1, rgba(col, 0));
      c.fillStyle = gr; c.beginPath(); c.moveTo(X - R * 0.8, Y); c.quadraticCurveTo(X - R * 0.5, Y + L * 0.5, X, Y + L); c.quadraticCurveTo(X + R * 0.5, Y + L * 0.5, X + R * 0.8, Y); c.closePath(); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
  }
  if (D.spin) c.rotate(t * D.spin);
  // bras derrière le corps : ils se tendent à tour de rôle autour de leur attache
  for (const { a, c: im } of A.arms) {
    const px2 = a.pivot[0] * sk - ox, py2 = a.pivot[1] * sk - oy;
    c.save(); c.translate(px2, py2); c.rotate(0.14 * Math.sin(t * 4.5 + a.ph)); c.translate(-px2, -py2); c.drawImage(im, -ox, -oy); c.restore();
  }
  c.drawImage(A.body, -ox, -oy);
  // tourelle qui suit la visée (aim = -π/2 : canons vers le haut)
  if (A.turret) {
    const px2 = D.turret.pivot[0] * sk - ox, py2 = D.turret.pivot[1] * sk - oy;
    c.save(); c.translate(px2, py2); c.rotate(aim + Math.PI / 2); c.translate(-px2, -py2); c.drawImage(A.turret, -ox, -oy); c.restore();
  }
  // néons qui respirent
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = a0 * (D.pulse ? 0.5 + 0.35 * Math.sin(t * 3.4) : 0.45 + 0.25 * Math.sin(t * 4));
  c.drawImage(A.glow, -ox, -oy);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = a0;
  c.restore();
  return true;
}
