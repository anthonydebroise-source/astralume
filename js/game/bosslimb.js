// =====================================================================
//  FRAPPES DE MEMBRES — les colosses se servent de leur corps.
//  Une pince, une tête, une faux, un tentacule, un dard… arme son coup (il tremble
//  et rougit, une ligne et une cible montrent où il va frapper), s'allonge d'un coup
//  vers le joueur, reste tendu un instant (il encaisse alors davantage), puis revient.
//  Le Grand Ver, lui, plonge tout entier sur le joueur.
//  Coordonnées : « locales » = repère du boss (multiplier par b.sc pour l'écran).
// =====================================================================
import { TAU, rand, clamp, angDiff, rgba, lighten, darken, dist2 } from '../engine/math.js';
import { view, ctx, baseT, addShake } from '../engine/renderer.js';
import { fx } from '../engine/particles.js';
import { glow } from '../engine/sprites.js';
import { haptic } from '../engine/haptics.js';
import { sfx } from '../audio/sfx.js';

// tube : forme du bras qui s'allonge ; snap : effet à l'impact ; maxRot : rotation maxi pour viser ;
// sweep : la pièce fauche (rotation pendant le coup) ; group : plusieurs membres frappent ensemble
const LIMB = {
  crab: { parts: ['arm'], tube: 'chitin', snap: 'claw', name: 'COUP DE PINCE !', maxRot: 1.1, every: [6.5, 9], group: { n: 2, chance: 0.35, name: 'TENAILLES !', spread: 0, delay: 0.1 } },
  eye: { parts: ['arm'], tube: 'chitin', snap: 'claw', name: 'GRIFFE !', maxRot: 1.4, every: [7, 10], group: { n: 2, chance: 0.3, name: 'DOUBLE GRIFFE !', spread: 70, delay: 0.16 } },
  heart: { parts: ['arm'], tube: 'chitin', snap: 'claw', name: 'ÉTREINTE !', maxRot: 1.3, every: [6.5, 9], group: { n: 2, chance: 0.4, name: 'ÉTREINTE MORTELLE !', spread: 64, delay: 0.14 } },
  hydra: { parts: ['arm'], tube: 'neck', snap: 'bite', name: 'MORSURE !', maxRot: 1.3, every: [6.5, 9], group: { n: 3, chance: 0.35, name: 'TRIPLE MORSURE !', spread: 62, delay: 0.14 } },
  jelly: { parts: ['arm'], tube: 'tentacle', snap: 'lash', name: 'COUP DE FOUET !', maxRot: 1.0, every: [7, 10], group: { n: 2, chance: 0.35, name: 'DOUBLE FOUET !', spread: 56, delay: 0.18 } },
  flower: { parts: ['arm'], tube: 'vine', snap: 'lash', name: 'LIANE-FOUET !', maxRot: 1.2, every: [7, 10], group: { n: 2, chance: 0.3, name: 'LIANES CROISÉES !', spread: 0, delay: 0.12 } },
  hive: { parts: ['cannon', 'arm'], tube: { cannon: 'tether', arm: 'chitin' }, snap: { cannon: 'stab', arm: 'claw' }, name: { cannon: 'COUP DE DARD !', arm: 'GRIFFES !' }, maxRot: 1.1, every: [7, 10], group: { n: 2, chance: 0.3, name: 'GRIFFES !', spread: 60, delay: 0.14, kind: 'arm' } },
  mantis: { parts: ['arm'], tube: 'chitin', snap: 'slash', name: 'COUP DE FAUX !', maxRot: 0.9, sweep: 0.95, every: [6.5, 9], group: { n: 2, chance: 0.35, name: 'CISEAUX !', spread: 0, delay: 0.2 } },
  worm: { dive: true, name: 'LE VER PLONGE !', every: [8, 11] },
};
export const hasLimbs = (b) => !!(LIMB[b.archId] && b.imgArt);
const pick = (v, kind) => (v && typeof v === 'object' ? v[kind] : v);
const smooth = (u) => u * u * (3 - 2 * u);
const outC = (u) => 1 - (1 - u) ** 3;
const REACH = () => view.h * 0.62; // portée maxi d'un membre (unités écran)

// ---------- Pose visée ----------
// rotation (autour de l'attache) + allongement (du bras) pour que le bout de la pièce atteigne (tx, ty)
function aimPose(b, p, tx, ty, maxRot) {
  const s = b.sc, lx = (tx - b.x) / s, ly = (ty - b.y) / s;
  const a0 = Math.atan2(p.by - p.py, p.bx - p.px), d0 = Math.hypot(p.bx - p.px, p.by - p.py);
  const rot = clamp(angDiff(a0, Math.atan2(ly - p.py, lx - p.px)), -maxRot, maxRot);
  let ex = lx - (p.px + Math.cos(a0 + rot) * d0), ey = ly - (p.py + Math.sin(a0 + rot) * d0);
  const L = Math.hypot(ex, ey), R = REACH() / s;
  if (L > R) { ex *= R / L; ey *= R / L; }
  return [rot, ex, ey];
}
const targetOf = (g, dx) => [clamp(g.player.x + dx, 16, view.w - 16), clamp(g.player.y, view.safeT + 120, view.h - 30)];

// ---------- Déclenchement ----------
function startStrike(b, p, cfg, dx, delay, kind) {
  const g = b.g, [tx, ty] = targetOf(g, dx);
  p.limb = { ph: 'wait', t: -delay, dx, tx, ty, rot: 0, sw: 1, ex: 0, ey: 0, tube: pick(cfg.tube, kind), snap: pick(cfg.snap, kind), maxRot: cfg.maxRot, sweep: cfg.sweep || 0, side: p.ox < 0 ? 1 : -1, prev: null };
}
function choose(b, cfg) {
  const g = b.g;
  const free = b.parts.filter((p) => p.alive && p.px !== undefined && cfg.parts.includes(p.kind) && !p.limb && (p.data.grow === undefined || p.data.grow >= 1));
  if (!free.length) return false;
  // le colosse frappe avec ce qu'il a de plus proche du joueur
  free.sort((a, c) => Math.abs(a.x - g.player.x) - Math.abs(c.x - g.player.x));
  const G = cfg.group;
  const pool = G && G.kind ? free.filter((p) => p.kind === G.kind) : free;
  if (G && pool.length >= 2 && Math.random() < G.chance + b.rage * 0.03) {
    const set = pool.slice(0, G.n).sort((a, c) => a.x - c.x), n = set.length;
    set.forEach((p, i) => startStrike(b, p, cfg, G.spread * (i - (n - 1) / 2), i * G.delay, p.kind));
    g.msg(G.name, b.col.cg, 18, 1.1);
  } else {
    const p = free[Math.random() < 0.7 ? 0 : Math.min(1, free.length - 1)];
    startStrike(b, p, cfg, 0, 0, p.kind);
    g.msg(pick(cfg.name, p.kind), b.col.cg, 16, 0.9);
  }
  sfx.laserCharge();
  return true;
}

// ---------- Mise à jour (appelée pendant le combat) ----------
export function limbTick(b, dt) {
  const cfg = LIMB[b.archId];
  if (!cfg || !b.imgArt) return;
  const g = b.g;
  if (cfg.dive) return diveSchedule(b, dt, cfg);
  let busy = false;
  for (const p of b.parts) if (p.limb) { busy = true; if (!p.alive) { p.limb = null; continue; } stepLimb(b, p, dt); }
  if (busy || b.state !== 'fight') return;
  if (b.rush || b.pounce || b.dashM || b.dash || b.charge) return; // il se déplace déjà
  b.limbCd = (b.limbCd ?? 4.5) - dt;
  if (b.limbCd <= 0 && g.player.alive && g.player.entering <= 0) {
    if (choose(b, cfg)) b.limbCd = rand(cfg.every[0], cfg.every[1]) * (1 - Math.min(0.35, b.rage * 0.045)) * (b.mini ? 1.25 : 1);
    else b.limbCd = 3;
  }
}
const DUR = { wind: 0.95, lock: 0.32, strike: 0.2, hold: 0.4, back: 0.55 };
function stepLimb(b, p, dt) {
  const g = b.g, L = p.limb;
  L.t += dt;
  if (L.ph === 'wait') { if (L.t >= 0) { L.ph = 'wind'; L.t = 0; } return; }
  const wind = Math.max(0.72, DUR.wind - b.rage * 0.03);
  if (L.ph === 'wind') {
    if (L.t < wind - DUR.lock) { const [tx, ty] = targetOf(g, L.dx); L.tx += (tx - L.tx) * Math.min(1, dt * 9); L.ty += (ty - L.ty) * Math.min(1, dt * 9); }
    else if (!L.locked) { L.locked = true; sfx.lock(); }
    const [rot, ex, ey] = aimPose(b, p, L.tx, L.ty, L.maxRot);
    const u = smooth(Math.min(1, L.t / (wind * 0.6))), l = Math.hypot(ex, ey) || 1, pull = 16 * u;
    L.aim = [rot, ex, ey];
    L.rot = (rot - L.sweep * L.side) * u; L.sw = 1 - u;
    L.ex = (-ex / l) * pull + rand(-1.5, 1.5) * u; L.ey = (-ey / l) * pull + rand(-1.5, 1.5) * u;
    if (L.t >= wind) { L.ph = 'strike'; L.t = 0; L.from = [L.rot, L.ex, L.ey]; sfx.whoosh(); }
  } else if (L.ph === 'strike') {
    const T = DUR.strike + (L.sweep ? 0.08 : 0), u = Math.min(1, L.t / T), k = outC(u), [rot, ex, ey] = L.aim;
    L.ex = L.from[1] + (ex - L.from[1]) * k; L.ey = L.from[2] + (ey - L.from[2]) * k;
    L.rot = L.sweep ? rot + L.sweep * L.side * (-1 + 1.8 * smooth(u)) : L.from[0] + (rot - L.from[0]) * k;
    // traînée de vitesse
    if (Math.random() < 0.8) fx.dot(p.x + rand(-6, 6), p.y + rand(-6, 6), 0, 0, 0.22, 7, b.col.cg, 0.9);
    hurtCheck(b, p, L);
    if (u >= 1) { L.ph = 'hold'; L.t = 0; impact(b, p, L); }
  } else if (L.ph === 'hold') {
    const [rot, ex, ey] = L.aim, w = Math.sin(L.t * 40) * 0.02 * (1 - L.t / DUR.hold);
    L.ex = ex * (1 + w); L.ey = ey * (1 + w);
    if (!L.sweep) L.rot = rot + w * 2;
    hurtCheck(b, p, L);
    if (L.t >= DUR.hold) { L.ph = 'back'; L.t = 0; L.from = [L.rot, L.ex, L.ey]; }
  } else if (L.ph === 'back') {
    const u = smooth(Math.min(1, L.t / DUR.back)), k = 1 - u;
    L.rot = L.from[0] * k; L.ex = L.from[1] * k; L.ey = L.from[2] * k; L.sw = u;
    if (u >= 1) p.limb = null;
  }
}
// le membre blesse au contact : son bout (pièce) et le bras tendu
function hurtCheck(b, p, L) {
  const g = b.g, pl = g.player;
  const tip = [p.x, p.y], prev = L.prev || tip; L.prev = tip;
  if (!pl.alive || pl.inv > 0 || g.state !== 'play') return;
  const r = p.r * b.sc * 0.78 + pl.r;
  if (segD2(pl.x, pl.y, prev[0], prev[1], tip[0], tip[1]) < r * r || armTouch(b, p, L, pl)) {
    pl.hurt();
    fx.ring(pl.x, pl.y, 8, 50, 0.3, b.col.cg, 3);
  }
}
// le bras lui-même blesse (tel qu'il est dessiné : coude, courbe en S…)
function armTouch(b, p, L, pl) {
  if (L.tube === 'none' || Math.hypot(L.ex, L.ey) < 20) return false;
  const pts = tubePts(p, L, b.t), R = (Math.max(9, p.r * 0.62) * 0.45 * b.sc + pl.r) ** 2;
  for (let i = 1; i < pts.length; i += 1) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    if (segD2(pl.x, pl.y, b.x + x0 * b.sc, b.y + y0 * b.sc, b.x + x1 * b.sc, b.y + y1 * b.sc) < R) return true;
  }
  return false;
}
function segD2(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
  const u = l2 ? clamp(((px - x0) * dx + (py - y0) * dy) / l2, 0, 1) : 0;
  return dist2(px, py, x0 + dx * u, y0 + dy * u);
}
// impact au bout du coup : claquement, morsure, fouet, coup de dard, entaille
const SNAP_TXT = { claw: 'CLAC !', bite: 'CRAC !', lash: 'CLAAC !', stab: 'TCHAK !', slash: 'SHHK !' };
function impact(b, p, L) {
  const g = b.g, x = p.x, y = p.y, col = b.col.cg;
  addShake(0.22); sfx.snap(L.snap === 'bite' || L.snap === 'claw');
  fx.ring(x, y, 6, 46, 0.28, '#ffffff', 3); fx.ring(x, y, 4, 30, 0.22, col, 2);
  for (let i = 0; i < 8; i++) { const a = rand(TAU); fx.spark(x, y, Math.cos(a) * 200, Math.sin(a) * 200, 0.3, 7, i % 2 ? '#ffffff' : col, 1.4); }
  fx.text(x, y - 26, SNAP_TXT[L.snap] || 'CLAC !', '#ffffff', 15, 0.6, -40);
  if (Math.hypot(g.player.x - x, g.player.y - y) < 90) haptic('tap');
  if (!b.limbHint) { b.limbHint = true; g.later(0.15, () => !b.dead && g.msg('Membre tendu : frappe-le, il encaisse plus !', '#ffffff', 13, 1.5)); }
}
// pendant qu'il est tendu (et qu'il revient), le membre encaisse davantage
export const limbExposed = (p) => !!(p.limb && (p.limb.ph === 'hold' || p.limb.ph === 'back'));

// ---------- Pose appliquée au dessin (appelée par la mise en page du boss dessiné) ----------
// renvoie [rotation à ajouter, facteur de balancement, décalage x, décalage y] ou null
export function limbPose(p) { const L = p.limb; return L && L.ph !== 'wait' ? L : null; }

// ---------- Forme du bras qui s'allonge (repère local) ----------
// chitine : bras articulé avec un coude ; cou : courbe en S ; tentacule / liane : ondule ; lien : droit
function tubePts(p, L, t) {
  const x0 = p.px, y0 = p.py, x1 = p.px + L.ex, y1 = p.py + L.ey, len = Math.hypot(L.ex, L.ey);
  const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a);
  const sg = nx * (p.px >= 0 ? 1 : -1) >= 0 ? 1 : -1; // le coude part vers l'extérieur du colosse
  const n = Math.max(6, Math.ceil(len / 10)), pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    let off = 0;
    if (L.tube === 'chitin') off = sg * Math.min(48, len * 0.14) * (u < 0.45 ? u / 0.45 : (1 - u) / 0.55);
    else if (L.tube === 'neck') off = sg * Math.min(30, len * 0.08) * Math.sin(u * TAU) + Math.sin(t * 6 + u * 7) * 2 * Math.sin(u * Math.PI);
    else if (L.tube === 'tentacle' || L.tube === 'vine') off = Math.sin(u * Math.PI) * Math.sin(t * 14 + u * 9) * Math.min(14, len * 0.08);
    pts.push([x0 + (x1 - x0) * u + nx * off, y0 + (y1 - y0) * u + ny * off]);
  }
  return pts;
}
// ruban d'épaisseur variable le long d'une courbe (décalé de « shift » × largeur)
function ribbon(c, pts, w0, w1, shift = 0) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], an = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const w = w0 + (w1 - w0) * (i / (n - 1)), nx = -Math.sin(an), ny = Math.cos(an), cx = pts[i][0] + nx * w * shift, cy = pts[i][1] + ny * w * shift;
    L.push([cx + nx * w / 2, cy + ny * w / 2]); R.push([cx - nx * w / 2, cy - ny * w / 2]);
  }
  c.beginPath(); L.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); for (let i = n - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]); c.closePath(); c.fill();
}
const tanAt = (pts, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
// ---------- Dessin du bras qui s'allonge (repère local, avant la pièce) ----------
export function drawLimbTube(c, b, p, t) {
  const L = p.limb;
  if (!L || L.tube === 'none' || Math.hypot(L.ex, L.ey) < 4) return;
  const C = b.col, pts = tubePts(p, L, t), w0 = Math.max(9, p.r * 0.62), n = pts.length;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (L.tube === 'tether') {
    c.strokeStyle = rgba(C.dk, 0.9); c.lineWidth = 5; line(c, ...pts[0], ...pts[n - 1]);
    c.strokeStyle = rgba(C.cg, 0.85); c.lineWidth = 1.6; line(c, ...pts[0], ...pts[n - 1]);
    c.restore(); return;
  }
  const soft = L.tube === 'tentacle' || L.tube === 'vine', neck = L.tube === 'neck';
  const wa = neck ? w0 * 1.45 : soft ? w0 * 1.2 : w0 * 1.05, wb = neck ? w0 * 0.95 : soft ? w0 * 0.6 : w0 * 0.8;
  // contour, corps, ombre, reflet : un tube en relief
  c.fillStyle = rgba(C.dk, 0.95); ribbon(c, pts, wa + 4, wb + 4);
  c.fillStyle = L.tube === 'vine' ? darken(C.c2, 0.05) : soft ? rgba(C.c1, 0.93) : C.c1; ribbon(c, pts, wa, wb);
  c.fillStyle = rgba(darken(C.c2, 0.45), 0.6); ribbon(c, pts, wa * 0.38, wb * 0.38, -0.3);
  c.fillStyle = rgba(lighten(C.c1, 0.45), 0.55); ribbon(c, pts, wa * 0.3, wb * 0.3, 0.24);
  if (neck) {
    // écailles qui se chevauchent + crête lumineuse
    for (let i = 1; i < n - 1; i++) {
      const [x, y] = pts[i], an = tanAt(pts, i), w = wa + (wb - wa) * (i / (n - 1));
      c.save(); c.translate(x, y); c.rotate(an);
      c.strokeStyle = rgba(C.dk, 0.75); c.lineWidth = 1.3;
      c.beginPath(); c.arc(-3, 0, w * 0.46, -1.1, 1.1); c.stroke();
      c.restore();
    }
    c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(C.cg, 0.6 + 0.3 * Math.sin(t * 9));
    for (let i = 2; i < n - 1; i += 2) { const [x, y] = pts[i], an = tanAt(pts, i), w = wa + (wb - wa) * (i / (n - 1)); c.beginPath(); c.arc(x - Math.sin(an) * w * 0.32, y + Math.cos(an) * w * 0.32, 1.6, 0, TAU); c.fill(); }
    c.globalCompositeOperation = 'source-over';
  } else if (soft) {
    if (L.tube === 'vine') { // épines
      c.fillStyle = lighten(C.c1, 0.3);
      for (let i = 1; i < n - 1; i++) { const [x, y] = pts[i], an = tanAt(pts, i), sd = i % 2 ? 1 : -1, w = (wa + (wb - wa) * (i / (n - 1))) * 0.5, nx = -Math.sin(an) * sd, ny = Math.cos(an) * sd; c.beginPath(); c.moveTo(x + nx * w - Math.cos(an) * 4, y + ny * w - Math.sin(an) * 4); c.lineTo(x + nx * (w + 8) + Math.cos(an) * 2, y + ny * (w + 8) + Math.sin(an) * 2); c.lineTo(x + nx * w + Math.cos(an) * 5, y + ny * w + Math.sin(an) * 5); c.fill(); }
    } else { // ventouses lumineuses
      c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(C.cg, 0.55 + 0.3 * Math.sin(t * 8));
      for (let i = 1; i < n - 1; i++) { const [x, y] = pts[i]; c.beginPath(); c.arc(x, y, 1.6 + (i % 2), 0, TAU); c.fill(); }
      c.globalCompositeOperation = 'source-over';
    }
  } else {
    // bras de chitine : plaques articulées, un coude, un poignet, un néon
    for (let i = 2; i < n - 1; i += 2) {
      const [x, y] = pts[i], an = tanAt(pts, i), w = wa + (wb - wa) * (i / (n - 1)), nx = -Math.sin(an), ny = Math.cos(an);
      c.strokeStyle = rgba(C.dk, 0.85); c.lineWidth = 2.4; line(c, x + nx * w * 0.5, y + ny * w * 0.5, x - nx * w * 0.5, y - ny * w * 0.5);
      c.strokeStyle = rgba(lighten(C.c1, 0.55), 0.45); c.lineWidth = 1; line(c, x + Math.cos(an) * 2.5 + nx * w * 0.42, y + Math.sin(an) * 2.5 + ny * w * 0.42, x + Math.cos(an) * 2.5 - nx * w * 0.42, y + Math.sin(an) * 2.5 - ny * w * 0.42);
    }
    const ie = Math.round((n - 1) * 0.45), [exx, eyy] = pts[ie];
    for (const [x, y, r] of [[exx, eyy, wa * 0.72], [pts[n - 1][0], pts[n - 1][1], wb * 0.62]]) {
      c.fillStyle = C.dk; c.beginPath(); c.arc(x, y, r + 2, 0, TAU); c.fill();
      c.fillStyle = darken(C.c1, 0.15); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      c.fillStyle = rgba(lighten(C.c1, 0.5), 0.6); c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, TAU); c.fill();
    }
    c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(C.cg, 0.45 + 0.3 * Math.sin(t * 10)); c.lineWidth = 1.4;
    c.beginPath(); pts.forEach(([x, y], i) => { const an = tanAt(pts, i), w = (wa + (wb - wa) * (i / (n - 1))) * 0.18; const X = x + Math.sin(an) * w, Y = y - Math.cos(an) * w; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke();
    for (const [x, y] of [[exx, eyy]]) { c.fillStyle = rgba(C.cg, 0.7 + 0.3 * Math.sin(t * 12)); c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); }
    c.globalCompositeOperation = 'source-over';
  }
  c.restore();
}
function line(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }

// ---------- Avertissements (repère écran, par-dessus le boss) ----------
export function drawLimbFx(b) {
  const t = b.t;
  baseT();
  for (const p of b.parts) {
    const L = p.limb;
    if (!L || !p.alive) continue;
    if (L.ph === 'wind') {
      const k = Math.min(1, L.t / 0.6), bl = 0.5 + 0.5 * Math.abs(Math.sin(t * (L.locked ? 30 : 14)));
      const col = '#ff3a5a', [ax, ay] = [p.x, p.y], R = p.r * b.sc * 0.9 + 6;
      ctx.globalCompositeOperation = 'lighter';
      // le membre rougit
      const gs = glow(col, 24), gr = R * 2.2; ctx.globalAlpha = 0.35 + 0.35 * bl * k; ctx.drawImage(gs.c, ax - gr, ay - gr, gr * 2, gr * 2);
      ctx.globalAlpha = 1;
      // trajectoire et cible
      ctx.strokeStyle = rgba(col, (L.locked ? 0.55 : 0.25) + 0.35 * bl * k); ctx.lineWidth = L.locked ? 2.5 : 1.5;
      ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 90;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(L.tx, L.ty); ctx.stroke(); ctx.setLineDash([]);
      const rr = R + 4 + (1 - k) * 24;
      ctx.fillStyle = rgba(col, 0.06 + (L.locked ? 0.2 : 0.08) * bl);
      ctx.beginPath(); ctx.arc(L.tx, L.ty, rr, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + t * (L.locked ? 0 : 2) + 0.785; ctx.moveTo(L.tx + Math.cos(a) * rr * 0.5, L.ty + Math.sin(a) * rr * 0.5); ctx.lineTo(L.tx + Math.cos(a) * rr * 1.25, L.ty + Math.sin(a) * rr * 1.25); } ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      if (L.locked) { ctx.fillStyle = rgba('#ffffff', 0.6 + 0.4 * bl); ctx.font = '900 18px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', L.tx, L.ty + 6); }
    } else if (L.ph === 'hold' || L.ph === 'back') {
      // membre exposé : cible jaune qui tourne
      const R = p.r * b.sc * 0.95 + 4, a0 = t * 4;
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rgba('#ffd23f', L.ph === 'hold' ? 0.85 : 0.45); ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(p.x, p.y, R, a0 + (i / 3) * TAU, a0 + (i / 3) * TAU + 1.3); ctx.stroke(); }
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  if (b.dive && b.dive.ph === 'wind') drawDiveWarn(b);
}

// ================= Grand Ver : il plonge sur le joueur =================
function diveSchedule(b, dt, cfg) {
  const g = b.g;
  if (b.dive) {
    const D = b.dive; D.t += dt;
    if (D.ph === 'wind') {
      if (D.t < 0.62) { D.tx += (clamp(g.player.x, 30, view.w - 30) - D.tx) * Math.min(1, dt * 8); D.ty += (clamp(g.player.y, view.safeT + 140, view.h - 50) - D.ty) * Math.min(1, dt * 8); }
      else if (!D.locked) { D.locked = true; sfx.lock(); }
      if (D.t >= 0.95) { D.ph = 'strike'; D.t = 0; D.fx = b.x; D.fy = b.y; sfx.whoosh(); sfx.roar(); }
    } else if (D.ph === 'strike') {
      const core = b.core;
      if (core && core.alive) {
        const pl = g.player, r = core.r * b.sc * 0.85 + pl.r;
        if (pl.alive && pl.inv <= 0 && g.state === 'play' && dist2(core.x, core.y, pl.x, pl.y) < r * r) { pl.hurt(); fx.ring(pl.x, pl.y, 8, 50, 0.3, b.col.cg, 3); }
      }
      if (D.t >= 0.42) { D.ph = 'hold'; D.t = 0; addShake(0.35); sfx.snap(true); fx.ring(b.x, b.y, 10, 70, 0.35, b.col.cg, 4); fx.text(b.x, b.y - 30, 'CRAC !', '#ffffff', 16, 0.6, -40); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.2; g.spawnEB(b.x, b.y, Math.cos(a) * 95, Math.sin(a) * 95, 'rock'); } }
    } else if (D.ph === 'hold') { if (D.t >= 0.35) { D.ph = 'back'; D.t = 0; D.fx = b.x; D.fy = b.y; } }
    else if (D.ph === 'back' && D.t >= 1.1) b.dive = null;
    return;
  }
  if (b.state !== 'fight' || !g.player.alive || g.player.entering > 0) return;
  b.limbCd = (b.limbCd ?? 5) - dt;
  if (b.limbCd <= 0) {
    b.limbCd = rand(cfg.every[0], cfg.every[1]) * (1 - Math.min(0.3, b.rage * 0.04));
    b.dive = { ph: 'wind', t: 0, tx: g.player.x, ty: g.player.y };
    g.msg(cfg.name, b.col.cg, 18, 1.1);
    sfx.laserCharge();
  }
}
// déplacement pendant le plongeon (remplace la boucle en huit) ; renvoie true s'il a pris la main
export function diveMove(b, dt, base) {
  const D = b.dive;
  if (!D) return false;
  if (D.ph === 'wind') { const u = smooth(Math.min(1, D.t / 0.6)); b.x = base[0] + Math.sin(b.t * 55) * 2 * u; b.y = base[1] - 34 * u; }
  else if (D.ph === 'strike') { const u = smooth(Math.min(1, D.t / 0.42)); b.x = D.fx + (D.tx - D.fx) * u; b.y = D.fy + (D.ty - D.fy) * u; if (Math.random() < 0.9) fx.dot(b.x + rand(-10, 10), b.y + rand(-10, 10), 0, 0, 0.3, 9, b.col.cg, 0.9); }
  else if (D.ph === 'hold') { b.x = D.tx + Math.sin(b.t * 40) * 1.5; b.y = D.ty; }
  else { const u = smooth(Math.min(1, D.t / 1.1)); b.x = D.fx + (base[0] - D.fx) * u; b.y = D.fy + (base[1] - D.fy) * u; }
  return true;
}
function drawDiveWarn(b) {
  const D = b.dive, t = b.t, bl = 0.5 + 0.5 * Math.abs(Math.sin(t * (D.locked ? 30 : 14))), col = '#ff3a5a', R = 34;
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rgba(col, (D.locked ? 0.55 : 0.25) + 0.35 * bl); ctx.lineWidth = D.locked ? 3 : 1.8;
  ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 90;
  ctx.beginPath(); ctx.moveTo(b.cx(), b.cy()); ctx.lineTo(D.tx, D.ty); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = rgba(col, 0.08 + (D.locked ? 0.2 : 0.08) * bl);
  ctx.beginPath(); ctx.arc(D.tx, D.ty, R, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
  if (D.locked) { ctx.fillStyle = rgba('#ffffff', 0.6 + 0.4 * bl); ctx.font = '900 20px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', D.tx, D.ty + 7); }
}
// fin brutale (boss vaincu, joueur mort…) : tout revient au repos
export function limbReset(b) { b.dive = null; for (const p of b.parts) p.limb = null; }
