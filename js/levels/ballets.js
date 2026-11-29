// Ballets d'aliens : grandes vagues (18 à 34 aliens) qui entrent en figures, se rangent en formes,
// changent de forme en cours de route (anneau → étoile → galaxie…) et attaquent de façon synchronisée.
// Un « chef d'orchestre » peut tenir le centre : l'abattre disperse toute la formation.
import { TAU, clamp, ease } from '../engine/math.js';
import { view } from '../engine/renderer.js';

const GA = 2.399963; // angle d'or (disposition en tournesol)
// rot : la forme tourne sur elle-même ; sq : écrasement vertical (perspective et place laissée au joueur)
const SH = {
  ring: { rot: 1, sq: 0.6 }, rings: { rot: 1, sq: 0.6 }, star: { rot: 1, sq: 0.7 }, galaxy: { rot: 1, sq: 0.62 },
  arms: { rot: 1, sq: 0.62 }, diamond: { rot: 0, sq: 1 }, cross: { rot: 1, sq: 0.66 }, grid: { rot: 0, sq: 1 },
  chevron: { rot: 0, sq: 1 }, wave: { rot: 0, sq: 1 }, heart: { rot: 0, sq: 1 }, crown: { rot: 0, sq: 1 },
};
export const SHAPE_NAMES = Object.keys(SH);
const lerpPath = (P, u) => { const n = P.length / 2 - 1, v = clamp(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(v)), f = v - i; return [P[i * 2] + (P[i * 2 + 2] - P[i * 2]) * f, P[i * 2 + 1] + (P[i * 2 + 3] - P[i * 2 + 1]) * f]; };

// Position de l'emplacement i (sur n) dans une forme, avant rotation/écrasement
function shapeXY(s, i, n, R, T) {
  switch (s) {
    case 'ring': { const a = (i / n) * TAU - Math.PI / 2; return [Math.cos(a) * R, Math.sin(a) * R]; }
    case 'rings': {
      const m = Math.round(n * 0.4), inner = i < m, k = inner ? i : i - m, c = inner ? m : n - m;
      const a = (k / Math.max(1, c)) * TAU + (inner ? 0.4 : 0), r = inner ? R * 0.5 : R;
      return [Math.cos(a) * r, Math.sin(a) * r];
    }
    case 'star': {
      const u = (i / n) * 10, v = Math.floor(u), f = u - v;
      const P = (j) => { const a = (j / 10) * TAU - Math.PI / 2, r = j % 2 ? R * 0.42 : R; return [Math.cos(a) * r, Math.sin(a) * r]; };
      const A = P(v), B = P(v + 1); return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f];
    }
    case 'galaxy': { const r = R * Math.sqrt((i + 0.7) / n), a = i * GA; return [Math.cos(a) * r, Math.sin(a) * r]; }
    case 'arms': { const arm = i % 3, k = Math.floor(i / 3), m = Math.ceil(n / 3), u = (k + 1) / m, a = (arm * TAU) / 3 + u * 2.7; return [Math.cos(a) * R * (0.18 + u * 0.82), Math.sin(a) * R * (0.18 + u * 0.82)]; }
    case 'diamond': {
      const V = [[0, -R * 0.62], [R, 0], [0, R * 0.62], [-R, 0]], u = (i / n) * 4, v = Math.floor(u), f = u - v, A = V[v % 4], B = V[(v + 1) % 4];
      return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f];
    }
    case 'cross': { const d = i % 2, k = Math.floor(i / 2), m = Math.ceil(n / 2), u = m > 1 ? (k / (m - 1) - 0.5) * 2 : 0; return [u * R, (d ? -u : u) * R]; }
    case 'grid': {
      const cols = n > 24 ? 7 : n > 15 ? 6 : 5, r = Math.floor(i / cols), c = i % cols, rows = Math.ceil(n / cols), odd = r % 2 ? 0.5 : 0;
      return [(c - (cols - 1) / 2 + odd - 0.25) * Math.min(48, (R * 2.1) / cols), (r - (rows - 1) / 2) * 34];
    }
    case 'chevron': {
      const m = n > 18 ? 2 : 1, l = i % m, j = Math.floor(i / m), k = Math.ceil(j / 2), side = j % 2 ? -1 : 1, per = Math.ceil(n / m / 2);
      const sp = Math.min(30, (R * 1.05) / Math.max(1, per));
      return [side * k * sp, -k * sp * 0.62 + l * 30 + per * sp * 0.3];
    }
    case 'wave': {
      const rows = n > 16 ? 2 : 1, per = Math.ceil(n / rows), r = Math.floor(i / per), c = i % per;
      return [(per > 1 ? c / (per - 1) - 0.5 : 0) * R * 1.95, r * 42 - (rows - 1) * 21 + Math.sin(c * 0.8 + T * 2.4 + r * 1.7) * 20];
    }
    case 'heart': {
      const t = (i / n) * TAU, k = R / 17;
      return [16 * Math.sin(t) ** 3 * k, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k * 0.82];
    }
    default: { // crown : couronne à pointes (clin d'œil à la quête)
      const u = n > 1 ? i / (n - 1) : 0.5, x = (u - 0.5) * 2 * R, spikes = 5, ph = (u * spikes) % 1;
      const row = i % 3 === 2 ? 1 : 0;
      return [x, row ? 36 : -Math.abs(ph - 0.5) * 2 * R * 0.55 + R * 0.2];
    }
  }
}
function slotOf(F, shape, i, T) {
  const D = SH[shape] || SH.grid;
  let [x, y] = i < 0 ? [0, 0] : shapeXY(shape, i, F.n, F.R, T);
  if (D.rot) { const c = Math.cos(F.rot), s = Math.sin(F.rot); [x, y] = [x * c - y * s, x * s + y * c]; }
  const k = 1 + 0.06 * Math.sin(T * 1.6);
  return [F.cx + x * k, F.cy + y * D.sq * k];
}
// emplacement courant (avec transition douce entre deux formes)
export function balletSlot(F, i, T) {
  const cur = slotOf(F, F.plan[F.step], i, T);
  if (F.mt >= 1 || F.step === 0) return cur;
  const prv = slotOf(F, F.plan[F.step - 1], i, T), u = ease.inOutCubic(F.mt);
  return [prv[0] + (cur[0] - prv[0]) * u, prv[1] + (cur[1] - prv[1]) * u];
}

// ---------- Description de vague -> apparitions ----------
export function balletSpawns(ev, rng, choreo) {
  const W = view.w, H = view.h, top = view.safeT;
  const n = ev.n, out = [];
  const F = {
    n, R: Math.min(W * 0.36, 142), cx: W / 2, cy: top + H * 0.25, cx0: W / 2, cy0: top + H * 0.25, rot: 0, rotW: (rng.chance(0.5) ? 1 : -1) * rng.range(0.25, 0.45),
    plan: ev.plan || ['ring', 'star', 'galaxy'], step: 0, mt: 1, stepDur: ev.stepDur || 5.2, state: 'gather', T: 0, st: 0, lt: null,
    danger: !!ev.danger, attacks: ev.attacks || ['ripple'], ai: 0, acd: 2.2, stay: ev.stay || 16, mem: [], leader: null, total: n + (ev.leader ? 1 : 0),
    entry: ev.entry || 'streams', reg: false, links: ev.links !== false, col: null, portal: null,
  };
  const types = ev.types || [ev.type];
  const typeOf = (i) => types[Math.min(types.length - 1, Math.floor((i / n) * types.length))];
  const shooters = new Set();
  if (ev.shooter && ev.shooterN) { const st = Math.max(2, Math.floor(n / ev.shooterN)); for (let i = Math.floor(st / 2); i < n && shooters.size < ev.shooterN; i += st) shooters.add(i); }
  const X = (u) => W * u, Y = (v) => top + H * v;
  const s0 = (i) => slotOf(F, F.plan[0], i, 0);
  const side = rng.chance(0.5) ? 1 : -1;
  if (F.entry === 'burst') F.portal = { x: W / 2, y: top + H * 0.1, t: 0 };
  for (let i = 0; i < n; i++) {
    let pts, dur, d;
    switch (F.entry) {
      case 'helix': { // double hélice : deux brins entrelacés qui descendent
        const s = i % 2, k = Math.floor(i / 2); pts = [];
        for (let j = 0; j <= 40; j++) { const u = j / 40; pts.push(X(0.5 + Math.sin(u * Math.PI * 2.6 + s * Math.PI) * 0.36 * (1 - u * 0.35)), Y(-0.06 + u * 0.5)); }
        dur = 3; d = k * 0.13; break;
      }
      case 'vortex': { // tourbillon qui se resserre sur la formation
        const a0 = Math.PI + (i / n) * Math.PI; pts = [];
        for (let j = 0; j <= 48; j++) { const u = j / 48, a = a0 + u * Math.PI * 2.4 * side, r = (1 - u) * W * 0.56 + u * W * 0.14; pts.push(F.cx + Math.cos(a) * r, F.cy + Math.sin(a) * r * 0.55 - (1 - u) * 30); }
        dur = 3.2; d = i * 0.06; break;
      }
      case 'burst': { // feu d'artifice : tous jaillissent d'un portail, s'écartent puis rejoignent leur place
        const [tx, ty] = s0(i), P = F.portal, dx = tx - P.x, dy = ty - P.y, l = Math.hypot(dx, dy) || 1;
        const cx = P.x + (dx / l) * F.R * 1.5, cy = P.y + (dy / l) * F.R * 0.9 - 30; pts = [];
        for (let j = 0; j <= 24; j++) { const u = j / 24, v = 1 - u; pts.push(v * v * P.x + 2 * v * u * cx + u * u * tx, v * v * P.y + 2 * v * u * cy + u * u * ty); }
        dur = 1.5; d = 0.6 + i * 0.05; break;
      }
      case 'sides': { // couloirs latéraux : arrivent à l'horizontale en ondulant
        const s = i % 2 ? -side : side, lane = Math.floor(i / 2) % 5; pts = [];
        for (let j = 0; j <= 30; j++) { const u = j / 30, x = s > 0 ? -0.1 + u * 0.9 : 1.1 - u * 0.9; pts.push(X(x), Y(0.06 + lane * 0.055 + Math.sin(u * Math.PI * 3) * 0.025)); }
        dur = 2.6; d = Math.floor(i / 2) * 0.16; break;
      }
      case 'rain': { // chute à la verticale, dépasse puis remonte (rebond)
        const [tx, ty] = s0(i); pts = [];
        for (let j = 0; j <= 20; j++) { const u = j / 20, b = u < 0.7 ? ease.inCubic(u / 0.7) * (ty + 60 + 40) - 40 : ty + 60 - ease.outCubic((u - 0.7) / 0.3) * 60; pts.push(tx, b); }
        dur = 1.6; d = rng.range(0, 1.4); break;
      }
      default: { // streams : 2 à 4 flots en figures de voltige
        const k = n > 22 ? 4 : n > 12 ? 3 : 2, gi = i % k, kinds = ev.choreo || ['loop', 'spiral', 'eight', 'snake', 'cascade', 'cross'];
        const c = choreo(kinds[gi % kinds.length], gi % 2 ? -side : side, W, H, top, F.danger, rng);
        pts = c.pts; dur = c.dur; d = gi * 0.5 + Math.floor(i / k) * 0.15;
      }
    }
    const big = !!ev.big;
    out.push({ d, x: pts[0], y: pts[1], type: shooters.has(i) ? ev.shooter : typeOf(i), fm: F.danger ? 0.6 : 0.4, lm: big ? 0.7 : 0.75, warp: F.entry === 'vortex' || F.entry === 'burst',
      path: { k: 'ballet', F, i, pts, dur, ph: 0 } });
  }
  if (ev.leader) out.push({ d: 1.2, x: F.cx, y: -70, type: ev.leader, fm: 0.9, lm: 3, leader: true, path: { k: 'ballet', F, i: -1, pts: [F.cx, -70, F.cx, F.cy - 40], dur: 2.2, ph: 0 } });
  return out;
}

// ---------- Mise à jour (appelée par chaque membre ; le chef de chœur ne calcule qu'une fois par image) ----------
function ctrl(F, g, dt) {
  if (F.lt === g.t) return;
  const fdt = F.lt === null ? 0 : Math.min(0.05, g.t - F.lt);
  F.lt = g.t; F.T += fdt; F.st += fdt;
  if (!F.reg) { F.reg = true; F.col = g.pal.eglow; (g.ballets || (g.ballets = [])).push(F); }
  if (F.portal) F.portal.t += fdt;
  F.rot += F.rotW * fdt * (F.state === 'show' ? 1 : 0.4);
  F.cx = F.cx0 + Math.sin(F.T * 0.45) * view.w * 0.05; F.cy = F.cy0 + Math.sin(F.T * 0.7) * 10;
  if (F.mt < 1) F.mt = Math.min(1, F.mt + fdt / 1.3);
  const alive = F.mem.filter((e) => e && !e.dead);
  if (F.state === 'gather') {
    const ready = alive.length && alive.every((e) => e.path.ph >= 2);
    if ((ready && F.mem.filter(Boolean).length >= F.total * 0.9) || F.st > 9) { // formation verrouillée
      F.state = 'show'; F.st = 0; F.lock = 1;
      for (const e of alive) e.flash = 0.22;
      if (g.onBalletLock) g.onBalletLock(F);
    }
  } else if (F.state === 'show') {
    if (F.lock > 0) F.lock = Math.max(0, F.lock - fdt * 1.5);
    // changement de forme
    if (F.st > F.stepDur * (F.step + 1) && F.step < F.plan.length - 1) { F.step++; F.mt = 0; for (const e of alive) e.flash = 0.12; if (g.onBalletMorph) g.onBalletMorph(F); }
    // attaques synchronisées (jamais pendant une transformation)
    F.acd -= fdt * (g.D ? g.D.fire : 1);
    if (F.acd <= 0 && F.mt >= 1 && alive.length && g.state === 'play') { attack(F, g, alive); F.acd = F.danger ? 2.6 : 3.6; }
    if (F.st > F.stay) { F.state = 'exit'; F.st = 0; }
  }
  // chef d'orchestre abattu : panique générale
  if (F.leader && F.leader.dead && !F.leader.escaped && !F.panic && F.state !== 'exit') {
    F.panic = true; F.state = 'exit'; F.st = 0;
    if (g.onBalletPanic) g.onBalletPanic(F);
  }
}
function attack(F, g, alive) {
  const kind = F.attacks[F.ai++ % F.attacks.length], p = g.player;
  const mem = alive.filter((e) => e.path.ph === 2 && e.y < view.h * 0.6);
  if (!mem.length || !p.alive) return;
  const sp = 105 + (F.danger ? 25 : 0);
  if (kind === 'ripple') { // vague : chaque alien tire tour à tour, en balayant la formation
    const list = mem.filter((e, j) => F.danger || j % 2 === 0).sort((a, b) => a.path.i - b.path.i);
    list.forEach((e, j) => { g.later(0.45 + j * 0.055, () => { if (e.dead || e.path.ph !== 2) return; const a = Math.atan2(p.y - e.y, p.x - e.x); g.spawnEB(e.x, e.y, Math.cos(a) * sp, Math.sin(a) * sp, 'orb'); }); e.flash = 0.14; });
  } else if (kind === 'burst') { // éclat : tout le monde tire vers l'extérieur de la forme
    for (const e of mem) e.flash = 0.18;
    g.later(0.5, () => { for (const e of mem) { if (e.dead || e.path.ph !== 2) continue; const a = Math.atan2(e.y - F.cy, e.x - F.cx); if (Math.sin(a) < -0.35) continue; g.spawnEB(e.x, e.y, Math.cos(a) * sp * 0.85, Math.sin(a) * sp * 0.85 + 20, 'orb'); } });
  } else if (kind === 'curtain') { // rideau : le bas de la formation lâche une pluie verticale
    const low = mem.slice().sort((a, b) => b.y - a.y).slice(0, Math.max(3, Math.ceil(mem.length * 0.4)));
    low.forEach((e, j) => { e.flash = 0.14; g.later(0.4 + (j % 4) * 0.12, () => { if (!e.dead && e.path.ph === 2) g.spawnEB(e.x, e.y + 6, 0, sp * 1.05, 'needle'); }); });
  } else { // dive : 2 ou 3 aliens quittent la formation et piquent sur le joueur
    const k = F.danger ? 3 : 2;
    for (let j = 0; j < k && mem.length; j++) {
      const e = mem.splice(Math.floor(Math.random() * mem.length), 1)[0], q = e.path;
      q.ph = 3; q.t0 = q.t; q.dx = p.x; q.dsx = e.x; q.dsy = e.y; q.sd = e.x < view.w / 2 ? 1 : -1; e.flash = 0.2;
    }
  }
}

export function updateBallet(e, dt, g) {
  const p = e.path, F = p.F, W = view.w, H = view.h;
  if (!F.mem[p.i < 0 ? F.n : p.i]) { F.mem[p.i < 0 ? F.n : p.i] = e; if (p.i < 0) F.leader = e; }
  ctrl(F, g, dt);
  const [sx, sy] = balletSlot(F, p.i, F.T);
  if (p.ph < 2 || F.state === 'exit') { (e.trl || (e.trl = [])).push(e.x, e.y); if (e.trl.length > 16) e.trl.splice(0, 2); } else if (e.trl && e.trl.length) e.trl.splice(0, 2);
  if (F.state === 'exit' && p.ph !== 4) { p.ph = 4; p.t0 = p.t; const dx = e.x - F.cx, dy = e.y - F.cy, l = Math.hypot(dx, dy) || 1; p.vx = (dx / l) * (F.panic ? 190 : 120); p.vy = (dy / l) * 70 - (F.panic ? 30 : 90); }
  if (p.ph === 0) { // entrée chorégraphiée
    p.calm = true; p.hovering = false;
    const [x, y] = lerpPath(p.pts, p.t / p.dur); e.x = x; e.y = y;
    if (e.alpha < 1) e.alpha = Math.min(1, e.alpha + dt * 3);
    if (p.t >= p.dur) { p.ph = 1; p.t0 = p.t; p.ex = e.x; p.ey = e.y; }
  } else if (p.ph === 1) { // rejoint sa place
    const u = ease.inOutCubic(Math.min(1, (p.t - p.t0) / 0.8));
    e.x = p.ex + (sx - p.ex) * u; e.y = p.ey + (sy - p.ey) * u;
    if (u >= 1) p.ph = 2;
  } else if (p.ph === 2) { // en formation
    e.x = sx; e.y = sy; p.hovering = true; p.calm = !F.danger && p.i >= 0;
  } else if (p.ph === 3) { // piqué sur le joueur puis retour par le haut
    p.hovering = false; p.calm = true;
    const s = p.t - p.t0, D = 3;
    if (s < D * 0.6) { const u = s / (D * 0.6); e.x = p.dsx + (p.dx - p.dsx) * ease.inOutCubic(u) + Math.sin(u * TAU) * 36 * p.sd; e.y = p.dsy + (H + 60 - p.dsy) * u * u; }
    else { const u = Math.min(1, (s - D * 0.6) / (D * 0.4)); e.x = sx + (1 - u) * 40 * p.sd; e.y = -40 + (sy + 40) * ease.outCubic(u); if (u >= 1) p.ph = 2; }
  } else { // sortie : la formation s'éparpille (ou fuit en panique)
    p.hovering = false; p.calm = true;
    const s = p.t - p.t0, acc = 1 + s * 1.6;
    e.x += p.vx * acc * dt; e.y += (p.vy - s * 60) * acc * dt;
  }
  void W;
}

// Bilan : formation entièrement détruite -> bonus
export function balletsCheck(g) {
  if (!g.ballets || !g.ballets.length) return;
  for (let i = g.ballets.length - 1; i >= 0; i--) {
    const F = g.ballets[i];
    const spawned = F.mem.filter(Boolean).length;
    if (spawned < F.total) continue;
    if (F.mem.some((e) => e && !e.dead)) continue;
    g.ballets.splice(i, 1);
    const killed = F.mem.filter((e) => e && e.dead && !e.escaped).length;
    if (g.onBalletDone) g.onBalletDone(F, killed, F.total);
  }
}
