// Événements de saison en partie : neige, givre, aliens cadeaux et flocons à ramasser.
// Tout s'allume seulement quand un événement est en cours (ou en aperçu) : voir js/economy/evenements.js
import { TAU, rand, clamp } from '../engine/math.js';
import { view, ctx, baseT } from '../engine/renderer.js';
import { fx } from '../engine/particles.js';
import { sprite, glow } from '../engine/sprites.js';
import { Sculptor, drawSculpt } from '../engine/sculpt.js';
import { ENEMIES } from './enemies.js';
import { ICONS } from './art.js';
import { PK } from './pickups.js';
import { sfx } from '../audio/sfx.js';
import { activeEvent } from '../economy/evenements.js';

// ---------- Flocon (jeton de l'événement) ----------
PK.flake = { r: 12, glow: '#bfefff' };
export function drawFlake(g, r, col = '#eaf8ff') {
  g.save();
  g.lineCap = 'round';
  // halo bleuté puis branches blanches
  for (const [w, c] of [[r * 0.34, 'rgba(120,200,255,0.55)'], [r * 0.16, col]]) {
    g.strokeStyle = c; g.lineWidth = w;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(ca * r, sa * r);
      for (const k of [0.45, 0.72]) {
        const bx = ca * r * k, by = sa * r * k, l = r * (0.36 - k * 0.18);
        for (const s of [-1, 1]) { const b = a + s * 0.85; g.moveTo(bx, by); g.lineTo(bx + Math.cos(b) * l, by + Math.sin(b) * l); }
      }
      g.stroke();
    }
  }
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, r * 0.16, 0, TAU); g.fill();
  g.restore();
}
ICONS.flake = (g, r) => drawFlake(g, r);

// ---------- Alien cadeau ----------
// Un paquet emballé, couvercle qui se soulève : deux yeux d'alien regardent dehors, petits tentacules dessous.
// Inoffensif mais farouche : il descend, flotte quelques secondes puis s'enfuit vers le haut.
const WRAP = [
  { box: '#e8283f', rib: '#ffd23f', eye: '#7dff7a' },
  { box: '#18b863', rib: '#ff3a4f', eye: '#ffe14a' },
  { box: '#2a6bff', rib: '#eef4ff', eye: '#7dfcff' },
  { box: '#9a4dff', rib: '#ffd23f', eye: '#7dff7a' },
];
const GOLD = { box: '#ffc93a', rib: '#ffffff', eye: '#ff4fd8' };
const bodyCache = new Map(), lidCache = new Map();
function giftBody(W) {
  let s = bodyCache.get(W.box);
  if (s) return s;
  const S = new Sculptor(36, 30, 4, { ox: 18, oy: 10, depth: 9, bevel: 0.9, rim: W.rib, outline: 0.9, ao: 0.6 });
  const box = (g) => { g.roundRect ? g.roundRect(-14, -6, 28, 22, 2.5) : g.rect(-14, -6, 28, 22); };
  S.paint(box, { c: W.box, mat: 'gloss', h: (q) => q.hCyl(-14, 0, 14, 0, 0.8, 0.3) });
  S.within(box, (q) => {
    q.paint((g) => g.rect(-3.2, -6, 6.4, 22), { c: W.rib, mat: W.rib === '#ffffff' || W.rib === '#eef4ff' ? 'gloss' : 'gold', h: (qq) => qq.hCyl(-3.2, 0, 3.2, 0, 0.95, 0.75) });
    q.paint((g) => g.rect(-14, 3, 28, 5), { c: W.rib, mat: W.rib === '#ffffff' || W.rib === '#eef4ff' ? 'gloss' : 'gold', h: (qq) => qq.hCyl(0, 3, 0, 8, 0.95, 0.75) });
    q.light((g) => g.rect(-12, -5, 1.2, 19), 'rgba(255,255,255,0.22)', 1);
  });
  s = S.bake(); bodyCache.set(W.box, s);
  return s;
}
function giftLid(W) {
  let s = lidCache.get(W.box);
  if (s) return s;
  const S = new Sculptor(40, 26, 4, { ox: 20, oy: 21, depth: 9, bevel: 0.9, rim: W.rib, outline: 0.9, ao: 0.6 });
  const mat = W.rib === '#ffffff' || W.rib === '#eef4ff' ? 'gloss' : 'gold';
  const lid = (g) => { g.roundRect ? g.roundRect(-16, -12, 32, 7.5, 2) : g.rect(-16, -12, 32, 7.5); };
  S.paint(lid, { c: W.box, mat: 'gloss', h: (q) => q.hCyl(0, -12, 0, -4.5, 0.85, 0.35) });
  S.within(lid, (q) => q.paint((g) => g.rect(-3.4, -12, 6.8, 7.5), { c: W.rib, mat, h: (qq) => qq.hCyl(-3.4, 0, 3.4, 0, 0.95, 0.75) }));
  // nœud : deux boucles et le cœur
  for (const sx of [-1, 1]) S.paint((g) => g.ellipse(sx * 5.6, -15.5, 5.4, 3.4, sx * -0.5, 0, TAU), { c: W.rib, mat, h: (q) => q.hDomeE(sx * 5.6, -15.5, 5.4, 3.4, 0.95, 0.45) });
  for (const sx of [-1, 1]) S.paint((g) => g.ellipse(sx * 5.6, -15.5, 2.2, 1.2, sx * -0.5, 0, TAU), { c: 'rgba(0,0,0,0.35)', h: 0.4 });
  S.paint((g) => g.arc(0, -13.6, 2.7, 0, TAU), { c: W.rib, mat, h: (q) => q.hRad(0, -13.6, 2.7, 1, 0.6) });
  S.light((g) => g.rect(-14, -11.2, 10, 0.9), 'rgba(255,255,255,0.3)', 1);
  s = S.bake(); lidCache.set(W.box, s);
  return s;
}
ENEMIES.cadeau = {
  id: 'cadeau', name: 'Alien cadeau', hp: 34, r: 16, coins: 6, rate: 99, cls: 'm',
  init(e, g, o) {
    e.noContact = true;
    const d = e.data;
    d.W = d.gold ? GOLD : WRAP[Math.floor(Math.random() * WRAP.length)];
    e.cg = d.W.rib;
    if (d.gold) { e.hp *= 1.7; }
    if (d.small) { e.hp *= 0.5; e.r = 12; }
    e.max = e.hp;
    d.peek = rand(0.5, 1.5); d.lift = 0; d.blink = 0;
  },
  update(e, g, dt) {
    const d = e.data;
    d.peek -= dt;
    const want = d.peek < 0 ? 1 : 0;
    if (d.peek < -1.3) d.peek = rand(0.7, 1.6);
    d.lift += (want - d.lift) * Math.min(1, dt * 9);
    d.blink = Math.max(0, d.blink - dt);
    if (Math.random() < dt * 0.6) d.blink = 0.14;
    // il s'enfuit : petite traînée de neige
    const p = e.path;
    if (p && p.t > p.inDur + p.stay) { if (!d.fled) { d.fled = true; fx.text(e.x, e.y - 26, 'IL S’ENFUIT !', '#dff6ff', 11, 0.8); } if (Math.random() < 0.5) fx.dot(e.x + rand(-8, 8), e.y + 14, rand(-10, 10), rand(20, 60), 0.6, 6, '#eaf8ff'); }
    else if (d.gold && Math.random() < dt * 8) fx.star(e.x + rand(-14, 14), e.y + rand(-14, 14), rand(3, 6), 0.5, '#ffe9a0');
  },
  onHit(e, g) { e.data.lift = 1; e.data.peek = -0.4; if (Math.random() < 0.25) fx.spark(e.x + rand(-10, 10), e.y - 8, rand(-90, 90), rand(-140, -40), 0.4, 6, e.data.W.rib, 1.4); },
  draw(c, e, t) {
    const d = e.data, W = d.W || WRAP[0], sc = d.small ? 0.88 : 1.15;
    c.scale(sc, sc);
    // petits tentacules sous le paquet
    c.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const w = Math.sin(t * 7 + i * 1.7) * 3;
      c.strokeStyle = '#2f8f4a'; c.lineWidth = 3.4;
      c.beginPath(); c.moveTo(i * 7, 14); c.quadraticCurveTo(i * 8 + w, 20, i * 7 + w * 1.4, 24); c.stroke();
      c.strokeStyle = '#8dffa0'; c.lineWidth = 1.4; c.stroke();
    }
    drawSculpt(c, giftBody(W), 0, 0);
    // fente sombre et yeux qui regardent dehors quand le couvercle se soulève
    const L = d.lift * 6.5;
    if (L > 0.6) {
      c.fillStyle = '#0a0414'; c.fillRect(-13, -6 - L, 26, L + 1);
      const eh = d.blink > 0 ? 0.6 : Math.min(2.6, L * 0.5), ex = Math.sin(t * 1.7) * 2;
      for (const s of [-1, 1]) {
        c.fillStyle = W.eye; c.beginPath(); c.ellipse(s * 5 + ex, -5.5 - L * 0.5, 2.8, eh, 0, 0, TAU); c.fill();
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(s * 5 + ex - 0.8, -6.3 - L * 0.5, 0.7, 0, TAU); c.fill();
      }
    }
    drawSculpt(c, giftLid(W), 0, -L);
    if (d.gold) { c.globalCompositeOperation = 'lighter'; const gl = glow('#ffd23f', 24); c.globalAlpha = 0.35 + 0.15 * Math.sin(t * 6); c.drawImage(gl.c, -24, -24, 48, 48); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  },
  death(e, g) {
    const d = e.data, n = d.gold ? 10 : d.small ? 1 : 3;
    for (let i = 0; i < n; i++) g.dropPickup('flake', e.x + rand(-14, 14), e.y + rand(-10, 10), 1);
    g.dropCoins(e.x, e.y, (d.gold ? 40 : 10) * g.D.loot, true);
    if (d.gold) g.dropPickup('gems', e.x, e.y);
    // confettis et neige
    const cols = [d.W.box, d.W.rib, '#ffffff', '#7dffb0', '#ff4f6e'];
    for (let i = 0; i < 26; i++) { const a = rand(TAU), sp = rand(80, 260); fx.debris(e.x, e.y, Math.cos(a) * sp, Math.sin(a) * sp - 120, rand(0.6, 1.1), rand(2, 4), cols[i % cols.length]); }
    for (let i = 0; i < 12; i++) fx.dot(e.x + rand(-10, 10), e.y + rand(-10, 10), rand(-80, 80), rand(-120, 20), rand(0.6, 1), 7, '#eaf8ff');
    fx.ring(e.x, e.y, 8, 60, 0.45, '#ffffff', 3);
    fx.text(e.x, e.y - 24, (d.gold ? 'CADEAU EN OR ! ' : '') + '+' + n + ' ❄', d.gold ? '#ffd23f' : '#dff6ff', d.gold ? 16 : 14, 1);
    sfx.jingle && sfx.jingle();
  },
};

// ---------- En partie : apparition des cadeaux ----------
const NO_GIFT = new Set(['duel', 'race', 'daily', 'wboss']);
export function festiveInit(g) {
  const A = activeEvent();
  g.fest = null;
  if (!A || g.def.fair || NO_GIFT.has(g.def.mode)) { g.snow = A ? makeSnow(60) : null; return; }
  g.fest = { A, next: rand(8, 12), n: 0 };
  g.snow = makeSnow(60);
}
export function festiveTick(g, dt) {
  if (g.snow) updateSnow(g.snow, dt, g.bg && g.bg.swayX ? -g.bg.swayX * 0.004 : 0);
  const F = g.fest;
  if (!F || !g.player.alive) return;
  F.next -= dt;
  if (F.next > 0) return;
  F.next = g.boss ? rand(26, 34) : rand(18, 26);
  spawnGifts(g, F);
}
export function spawnGifts(g, F = g.fest || { n: 0 }) {
  F.n++;
  const gold = Math.random() < 0.1, trio = !gold && F.n % 4 === 3;
  const tx0 = rand(view.w * 0.28, view.w * 0.72), ty0 = view.safeT + view.h * rand(0.15, 0.24);
  for (const k of trio ? [-1, 0, 1] : [0]) {
    const tx = clamp(tx0 + k * 62, 36, view.w - 36);
    g.addEnemy('cadeau', tx, -40 - Math.abs(k) * 20, { k: 'hover', tx, ty: ty0 + Math.abs(k) * 18, inDur: 1.4, stay: gold ? 5.5 : 7, exit: 'up', sway: 24 }, { data: { gold, small: trio } });
  }
  g.msg(gold ? 'CADEAU EN OR !' : trio ? 'TRAÎNEAU DE CADEAUX !' : 'ALIEN CADEAU !', gold ? '#ffd23f' : '#dff6ff', 16, 1.2);
  if (sfx.jingle) sfx.jingle();
}

// ---------- Neige (3 profondeurs) ----------
export function makeSnow(n) {
  const a = [];
  for (let i = 0; i < n; i++) a.push({ x: rand(view.w), y: rand(view.h), z: Math.pow(Math.random(), 1.6) * 0.85 + 0.15, ph: rand(TAU), crystal: Math.random() < 0.12 });
  return { a, t: 0 };
}
export function updateSnow(S, dt, wind = 0) {
  S.t += dt;
  for (const f of S.a) {
    f.y += (16 + 58 * f.z) * dt;
    f.x += (Math.sin(S.t * 0.7 + f.ph) * 10 * f.z + wind * 60 * f.z) * dt;
    if (f.y > view.h + 10) { f.y = -10; f.x = rand(view.w); }
    if (f.x < -10) f.x += view.w + 20; else if (f.x > view.w + 10) f.x -= view.w + 20;
  }
}
const dotSpr = () => sprite('snowdot', 16, 16, (g) => { const gr = g.createRadialGradient(8, 8, 0, 8, 8, 8); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(240,250,255,0.75)'); gr.addColorStop(1, 'rgba(220,240,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 16, 16); }, 0.5);
const crySpr = () => sprite('snowcry', 24, 24, (g) => { g.translate(12, 12); drawFlake(g, 10, '#ffffff'); }, 0.5);
// front = flocons proches (devant le décor, derrière les tirs) ; sinon flocons lointains
export function drawSnow(S, front) {
  if (!S) return;
  baseT();
  const d = dotSpr(), c = crySpr();
  for (const f of S.a) {
    if ((f.z > 0.72) !== front) continue;
    const s = 2 + f.z * 5;
    ctx.globalAlpha = front ? 0.55 : 0.35 + f.z * 0.5;
    if (f.crystal && f.z > 0.45) { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(S.t * 0.6 + f.ph); ctx.drawImage(c.c, -s, -s, s * 2, s * 2); ctx.restore(); }
    else ctx.drawImage(d.c, f.x - s / 2, f.y - s / 2, s, s);
  }
  ctx.globalAlpha = 1;
}
// Givre dans les coins de l'écran (décor enneigé)
const frostSpr = () => sprite('frost', 128, 128, (g) => {
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 128);
  gr.addColorStop(0, 'rgba(220,244,255,0.55)'); gr.addColorStop(0.35, 'rgba(190,230,255,0.22)'); gr.addColorStop(1, 'rgba(190,230,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(240,250,255,0.5)'; g.lineCap = 'round';
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 18; i++) {
    let x = rnd() * 30, y = rnd() * 30, a = rnd() * 1.4 + 0.1, l = 20 + rnd() * 60;
    g.lineWidth = 0.6 + rnd() * 1.1; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { const nx = x + Math.cos(a) * l / 4, ny = y + Math.sin(a) * l / 4; g.lineTo(nx, ny); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(a + 0.8) * l * 0.12, ny + Math.sin(a + 0.8) * l * 0.12); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(a - 0.8) * l * 0.12, ny + Math.sin(a - 0.8) * l * 0.12); g.moveTo(nx, ny); x = nx; y = ny; a += (rnd() - 0.5) * 0.4; }
    g.stroke();
  }
}, 0.4);
export function drawFrost(a = 1) {
  const s = frostSpr(), R = Math.min(view.w, view.h) * 0.42;
  baseT(); ctx.globalAlpha = 0.5 * a;
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    ctx.save(); ctx.translate(sx > 0 ? 0 : view.w, sy > 0 ? 0 : view.h); ctx.scale(sx, sy);
    ctx.drawImage(s.c, 0, 0, sy > 0 ? R * 0.6 : R, sy > 0 ? R * 0.6 : R); ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ---------- Menus : neige sur les écrans du jeu pendant l'événement ----------
let menuSnow = null, menuCheck = 0, menuOn = false;
export function menuFestiveUpdate(dt) {
  menuCheck -= dt;
  if (menuCheck <= 0) { menuCheck = 2; menuOn = !!activeEvent(); }
  if (!menuOn) return;
  if (!menuSnow) menuSnow = makeSnow(46);
  updateSnow(menuSnow, dt);
}
export function menuFestiveDraw(front) {
  if (!menuOn || !menuSnow) return;
  drawSnow(menuSnow, front);
  if (front) drawFrost(0.75);
}
