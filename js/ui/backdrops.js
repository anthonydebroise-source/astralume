// Fonds peints des menus : une identité commune (l'anneau doré à cœur cyan d'Astralume).
// Chaque écran a son tableau ; le cœur lumineux pulse, des rayons tournent lentement, de la poussière dérive.
import { ctx, view } from '../engine/renderer.js';
import { glow } from '../engine/sprites.js';
import { TAU, rgba } from '../engine/math.js';
import { bg3dShow } from '../engine/bg3d.js';
import { FX } from '../engine/quality.js';

const B = {
  accueil: { src: 'assets/menus/accueil.jpg', core: [0.491, 0.503], col: '#5ff4ff', ring: '#ffc45a' },
  couronne: { src: 'assets/menus/couronne.jpg', core: [0.507, 0.501], col: '#7ff6ff', ring: '#ffc45a' },
  hangar: { src: 'assets/menus/hangar.jpg', core: [0.491, 0.501], col: '#5ff4ff', ring: '#ffb347' },
  modes: { src: 'assets/menus/modes.jpg', core: [0.495, 0.49], col: '#5ff4ff', ring: '#ffc45a' },
  tresors: { src: 'assets/menus/tresors.jpg', core: [0.493, 0.501], col: '#6ff0ff', ring: '#ffc45a' },
};
// écran -> tableau (les écrans absents gardent le décor du monde, ex. résultats, carte des mondes)
const SCREEN = {
  title: 'accueil', hub: 'accueil', settings: 'accueil', achievements: 'tresors',
  quest: 'couronne', hangar: 'hangar', shop: 'hangar',
  modes: 'modes', versus: 'modes', duelInvite: 'modes',
  chests: 'tresors', wheel: 'tresors', offers: 'tresors', missions: 'tresors', trophies: 'tresors',
};
const imgs = {};
function img(k) {
  let im = imgs[k];
  if (!im) { im = imgs[k] = new Image(); im.decoding = 'async'; im.src = B[k].src; }
  return im.complete && im.naturalWidth ? im : null;
}
export function preloadBackdrops() { for (const k in B) img(k); }
export const backdropFor = (screen) => SCREEN[screen] || null;
const DUST = Array.from({ length: 46 }, (_, i) => ({ x: ((i * 0.6180339) % 1), y: ((i * 0.3819660 + 0.13) % 1), v: 4 + (i % 7) * 1.6, s: 0.8 + (i % 4) * 0.45, p: i * 1.7 }));
let cur = null, prev = null, fade = 1, last = 0;
// dessine le fond de l'écran ; renvoie false si cet écran n'a pas de tableau (ou s'il n'est pas encore chargé)
export function drawBackdrop(screen, t) {
  const k = SCREEN[screen];
  if (!k || !img(k)) return false;
  if (k !== cur) { prev = cur; cur = k; fade = 0; }
  const now = performance.now(), dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
  fade = Math.min(1, fade + dt * 2.2);
  bg3dShow(false); // le décor 3D du monde est masqué sous le tableau
  ctx.setTransform(view.rs, 0, 0, view.rs, 0, 0);
  ctx.fillStyle = '#030208'; ctx.fillRect(0, 0, view.w, view.h);
  if (prev && fade < 1 && img(prev)) paint(prev, t, 1);
  paint(cur, t, prev ? fade : 1);
  // poussière d'étoiles qui dérive vers le haut
  ctx.globalCompositeOperation = 'lighter';
  for (const d of FX.menuFx ? DUST : []) {
    const y = ((d.y * view.h - t * d.v) % view.h + view.h) % view.h, a = 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.3 + d.p));
    ctx.globalAlpha = a; ctx.fillStyle = '#e8f6ff'; ctx.fillRect(d.x * view.w, y, d.s, d.s);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  // lisibilité de l'interface : bandeaux sombres en haut et en bas, vignette
  let g = ctx.createLinearGradient(0, 0, 0, view.h);
  g.addColorStop(0, 'rgba(2,2,8,0.55)'); g.addColorStop(0.16, 'rgba(2,2,8,0)'); g.addColorStop(0.78, 'rgba(2,2,8,0)'); g.addColorStop(1, 'rgba(2,2,8,0.6)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
  g = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.25, view.w / 2, view.h / 2, view.h * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,6,0.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
  return true;
}
function paint(k, t, alpha) {
  const D = B[k], im = img(k);
  if (!im) return;
  // cadrage « couvrir », léger zoom qui respire et lente dérive (le tableau vit)
  const z = 1.04 + 0.025 * Math.sin(t * 0.09), s = Math.max(view.w / im.naturalWidth, view.h / im.naturalHeight) * z;
  const w = im.naturalWidth * s, h = im.naturalHeight * s;
  const x = (view.w - w) / 2 + Math.sin(t * 0.05) * 5, y = (view.h - h) / 2 + Math.cos(t * 0.04) * 4;
  ctx.globalAlpha = alpha;
  ctx.drawImage(im, x, y, w, h);
  // cœur d'Astralume : pulsation, anneau doré, rayons qui tournent
  const cx = x + D.core[0] * w, cy = y + D.core[1] * h, p = 0.5 + 0.5 * Math.sin(t * 1.6);
  ctx.globalCompositeOperation = 'lighter';
  const gc = glow(D.col, 32), R = 26 + p * 10;
  ctx.globalAlpha = alpha * (0.35 + 0.35 * p); ctx.drawImage(gc.c, cx - R, cy - R, R * 2, R * 2);
  const gr = glow(D.ring, 32), R2 = 70 + p * 8;
  ctx.globalAlpha = alpha * (0.12 + 0.1 * p); ctx.drawImage(gr.c, cx - R2, cy - R2, R2 * 2, R2 * 2);
  ctx.globalAlpha = alpha * 0.06;
  ctx.fillStyle = D.ring;
  if (FX.menuFx) for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + t * 0.07; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, view.h * 0.75, a - 0.025, a + 0.025); ctx.closePath(); ctx.fill(); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  void rgba;
}
