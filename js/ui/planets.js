// =====================================================================
//  PLANÈTES DE LA CARTE — chaque monde devient une vraie planète :
//  • sa surface est tirée du décor peint de son monde (corail, glace, lave…), enroulée sur une sphère ;
//  • éclairage 3D (côté jour / côté nuit), les néons du décor brillent sur la face de nuit ;
//  • atmosphère lumineuse à la couleur du monde, anneaux et lunes pour certains mondes ;
//  • les 3 versions d'un même biome (cycles) prennent la teinte de leur palette.
//  Sans décor peint (dunes, abysse quantique) : surface générée aux couleurs du monde.
// =====================================================================
import { makeCanvas } from '../engine/sprites.js';
import { TAU, rgba, lighten, darken, RNG } from '../engine/math.js';
import { starPath } from '../game/art.js';
import { themeImage, themeHasImage } from '../game/customdecor.js';

const TEX = 192;                  // taille de la texture de surface (pixels)
const texCache = new Map();
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

// ---------- Texture de surface ----------
// fenêtre du décor peint (différente selon le cycle, pour que les 3 versions d'un biome diffèrent)
function paintedTexture(W, im) {
  const c = makeCanvas(TEX, TEX), g = c.getContext('2d');
  const s = Math.min(im.naturalWidth, im.naturalHeight) * 0.78;
  const ox = (im.naturalWidth - s) * (0.5 + 0.35 * Math.sin(W.w * 1.7));
  const oy = (im.naturalHeight - s) * ((W.cyc * 0.37 + 0.15) % 1);
  g.filter = 'saturate(1.35) contrast(1.15) brightness(1.08)';
  g.drawImage(im, ox, oy, s, s, 0, 0, TEX, TEX);
  g.filter = 'none';
  return c;
}
// surface générée (mondes sans décor peint) : bruit fractal aux couleurs du monde
function noiseTexture(W) {
  const P = W.pal, rng = new RNG(W.w * 97 + 13), c = makeCanvas(TEX, TEX), g = c.getContext('2d');
  const N = 16, grid = Array.from({ length: (N + 1) * (N + 1) }, () => rng.next());
  const val = (x, y, f) => { const X = (x * f) % N, Y = (y * f) % N, xi = Math.floor(X), yi = Math.floor(Y), xf = X - xi, yf = Y - yi, s = (t) => t * t * (3 - 2 * t);
    const a = grid[yi * (N + 1) + xi], b = grid[yi * (N + 1) + xi + 1], c2 = grid[(yi + 1) * (N + 1) + xi], d = grid[(yi + 1) * (N + 1) + xi + 1];
    return a + (b - a) * s(xf) + (c2 - a) * s(yf) + (a - b - c2 + d) * s(xf) * s(yf); };
  const dunes = W.theme.id === 'dunes';
  const cols = (dunes ? [darken(P.g2, 0.55), P.g1, P.g2, lighten(P.g2, 0.3), lighten(P.deco, 0.2)] : [P.bg0, darken(P.bg2, 0.2), P.bg2, darken(P.neb1, 0.35)]).map(hex);
  const id = g.createImageData(TEX, TEX), D = id.data;
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const u = x / TEX * N, v = y / TEX * N;
    let n = val(u, v, 1) * 0.55 + val(u, v, 2.1) * 0.28 + val(u, v, 4.3) * 0.17;
    if (dunes) { const w = v * 4.2 + n * 3.2 + Math.sin(u * 0.8) * 0.8; n = Math.pow(0.5 + 0.5 * Math.sin(w), 1.6) * 0.8 + n * 0.25; } // longues dunes ondulées, crêtes claires
    const k = Math.min(cols.length - 1.001, Math.max(0, n * (cols.length - 1))), i = Math.floor(k), f = k - i;
    const A = cols[i], B = cols[i + 1], o = (y * TEX + x) * 4;
    D[o] = A[0] + (B[0] - A[0]) * f; D[o + 1] = A[1] + (B[1] - A[1]) * f; D[o + 2] = A[2] + (B[2] - A[2]) * f; D[o + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  if (!dunes) { // abysse quantique : réseau de circuits lumineux et nœuds qui brillent
    g.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      let x = rng.range(0, TEX), y = rng.range(0, TEX); const col = i % 3 ? P.neb2 : P.deco2;
      g.strokeStyle = rgba(col, 0.85); g.lineWidth = rng.range(0.8, 1.8); g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { if (k % 2) x += rng.range(-34, 34); else y += rng.range(-30, 30); g.lineTo(x, y); }
      g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill();
    }
    for (let i = 0; i < 6; i++) { g.fillStyle = rgba(P.neb2, 0.35); g.fillRect(0, rng.range(0, TEX), TEX, rng.range(1, 2.5)); } // lignes de « décalage »
  } else { // crêtes de verre qui scintillent
    for (let i = 0; i < 40; i++) { g.fillStyle = rgba('#ffffff', rng.range(0.4, 0.9)); g.fillRect(rng.range(0, TEX), rng.range(0, TEX), 1.4, 1.4); }
  }
  return c;
}
function surface(W) {
  const th = W.theme.id, im = themeImage(th);
  const key = W.w + (im ? 'p' : 'n');
  let t = texCache.get(key);
  if (!t) { const c = im ? paintedTexture(W, im) : noiseTexture(W); t = c.getContext('2d').getImageData(0, 0, TEX, TEX).data; texCache.set(key, t); }
  return { data: t, painted: !!im, pending: !im && themeHasImage(th) };
}

// ---------- Sphère éclairée ----------
// renvoie une toile carrée (2 × size) ; .pending = true si le décor peint n'est pas encore chargé
const planetCache = new Map();
export function planetCanvas(W, size, lit) {
  const S0 = surface(W);
  const key = W.w + '|' + size + '|' + lit + '|' + (S0.painted ? 'p' : 'n');
  let c = planetCache.get(key);
  if (c) return c;
  const px = size * 2, P = W.pal, rng = new RNG(W.w * 31 + 7);
  c = makeCanvas(px, px);
  const g = c.getContext('2d');
  const cx = px / 2, cy = px / 2, R = px * 0.33;
  const atm = hex(lighten(P.neb2, 0.15)), night = hex(P.deco), tilt = -0.35 + 0.25 * Math.sin(W.w * 2.3);
  const ringed = W.w % 3 === 1 || W.w === 31, moon = !ringed && W.w % 4 !== 2;
  // halo d'atmosphère derrière la planète
  let gr = g.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.45);
  gr.addColorStop(0, rgba(P.neb2, lit ? 0.6 : 0.42)); gr.addColorStop(0.45, rgba(P.neb2, 0.14)); gr.addColorStop(1, rgba(P.neb2, 0));
  g.fillStyle = gr; g.fillRect(0, 0, px, px);
  // mondes « espace » : voile de nébuleuse derrière
  if (W.type === 'space') {
    for (let i = 0; i < 3; i++) { const a = rng.range(0, TAU), d = R * rng.range(0.6, 1.1), r = R * rng.range(0.7, 1.1);
      gr = g.createRadialGradient(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0, cx + Math.cos(a) * d, cy + Math.sin(a) * d, r);
      gr.addColorStop(0, rgba(i % 2 ? P.neb3 : P.neb1, 0.28)); gr.addColorStop(1, rgba(P.neb1, 0)); g.fillStyle = gr; g.fillRect(0, 0, px, px); }
  }
  if (ringed) ring(g, cx, cy, R, tilt, P, false);
  // sphère, pixel par pixel : surface + éclairage + atmosphère + néons de nuit
  const T = S0.data, id = g.getImageData(0, 0, px, px), D = id.data;
  const L = [-0.62, -0.55, 0.56], ll = Math.hypot(...L); L[0] /= ll; L[1] /= ll; L[2] /= ll;
  const ct = Math.cos(tilt), st = Math.sin(tilt), spin = W.w * 0.77;
  const tint = W.cyc > 0 && S0.painted ? hex(P.neb1) : null, tk = W.cyc === 1 ? 0.42 : 0.5;
  const x0 = Math.floor(cx - R - 1), x1 = Math.ceil(cx + R + 1);
  for (let y = x0; y <= x1; y++) for (let x = x0; x <= x1; x++) {
    const nx = (x + 0.5 - cx) / R, ny = (y + 0.5 - cy) / R, r2 = nx * nx + ny * ny;
    if (r2 >= 1) continue;
    const nz = Math.sqrt(1 - r2);
    // repère de la planète (inclinée) → longitude / latitude → texture
    const qx = nx * ct - ny * st, qy = nx * st + ny * ct;
    const lon = Math.atan2(qx, nz) + spin, lat = Math.asin(Math.max(-1, Math.min(1, qy)));
    let u = ((lon / Math.PI) * 0.5 + 0.5) % 1; if (u < 0) u += 1;
    const v = 0.5 + lat / Math.PI;
    const ti = ((Math.min(TEX - 1, Math.floor(v * TEX)) * TEX) + Math.floor(u * TEX)) * 4;
    let tr = T[ti], tg = T[ti + 1], tb = T[ti + 2];
    if (tint) { const lum = (tr * 0.3 + tg * 0.59 + tb * 0.11) / 255; tr += (tint[0] * lum * 1.6 - tr) * tk; tg += (tint[1] * lum * 1.6 - tg) * tk; tb += (tint[2] * lum * 1.6 - tb) * tk; }
    const dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
    const lightK = 0.07 + 1.05 * Math.pow(dif, 0.85);
    // néons de la surface visibles la nuit (pixels lumineux et saturés du décor)
    const mx = Math.max(tr, tg, tb), mn = Math.min(tr, tg, tb), sat = (mx - mn) / (mx + 1), glowN = mx > 150 && sat > 0.35 ? (mx - 150) / 105 * sat : 0;
    const nightK = Math.max(0, 1 - dif * 3) * glowN * 0.9;
    // atmosphère : bord lumineux (plus fort côté jour), voile léger partout
    const rim = Math.pow(1 - nz, 2.6), atmK = rim * (0.35 + 0.9 * dif) + 0.05;
    // reflet spéculaire doux
    const hz = nz + L[2], hx = nx + L[0], hy = ny + L[1], hl = Math.hypot(hx, hy, hz), spec = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), 28) * 0.35;
    const o = (y * px + x) * 4, edge = Math.min(1, (1 - Math.sqrt(r2)) * R * 1.2);
    const rr = tr * lightK + atm[0] * atmK + night[0] * nightK * 0.4 + tr * nightK + 255 * spec;
    const gg = tg * lightK + atm[1] * atmK + night[1] * nightK * 0.4 + tg * nightK + 255 * spec;
    const bb = tb * lightK + atm[2] * atmK + night[2] * nightK * 0.4 + tb * nightK + 255 * spec;
    const a0 = D[o + 3] / 255, a = edge + a0 * (1 - edge);
    D[o] = (Math.min(255, rr) * edge + D[o] * a0 * (1 - edge)) / (a || 1);
    D[o + 1] = (Math.min(255, gg) * edge + D[o + 1] * a0 * (1 - edge)) / (a || 1);
    D[o + 2] = (Math.min(255, bb) * edge + D[o + 2] * a0 * (1 - edge)) / (a || 1);
    D[o + 3] = a * 255;
  }
  g.putImageData(id, 0, 0);
  // fin liseré lumineux côté jour
  g.save(); g.globalCompositeOperation = 'lighter';
  g.strokeStyle = rgba(lighten(P.neb2, 0.5), 0.55); g.lineWidth = px * 0.008;
  g.beginPath(); g.arc(cx, cy, R * 0.995, Math.PI * 0.85, Math.PI * 1.75); g.stroke();
  g.restore();
  if (ringed) ring(g, cx, cy, R, tilt, P, true);
  if (moon) moonAt(g, cx, cy, R, W, P, rng);
  if (lit) { // étoile rallumée : éclat doré
    const sx = cx + R * 0.92, sy = cy - R * 0.92;
    gr = g.createRadialGradient(sx, sy, 0, sx, sy, R * 0.55); gr.addColorStop(0, 'rgba(255,240,190,0.85)'); gr.addColorStop(1, 'rgba(255,210,90,0)');
    g.fillStyle = gr; g.fillRect(sx - R * 0.55, sy - R * 0.55, R * 1.1, R * 1.1);
    g.fillStyle = '#fff6c8'; g.save(); g.translate(sx, sy); starPath(g, 4, R * 0.34, R * 0.07, 0, false); g.fill(); g.restore();
  }
  if (S0.pending) c.pending = true; else planetCache.set(key, c);
  return c;
}
// anneau : moitié arrière (derrière la planète) ou avant
function ring(g, cx, cy, R, tilt, P, front) {
  g.save(); g.translate(cx, cy); g.rotate(tilt);
  g.beginPath(); front ? g.rect(-R * 2, 0, R * 4, R * 2) : g.rect(-R * 2, -R * 2, R * 4, R * 2); g.clip();
  const bands = [[1.42, 0.07, P.deco2, 0.55], [1.56, 0.05, P.neb2, 0.75], [1.68, 0.035, lighten(P.deco2, 0.4), 0.5], [1.8, 0.02, P.neb2, 0.35]];
  for (const [k, w, col, a] of bands) { g.strokeStyle = rgba(col, a * (front ? 1 : 0.6)); g.lineWidth = R * w; g.beginPath(); g.ellipse(0, 0, R * k, R * k * 0.28, 0, 0, TAU); g.stroke(); }
  g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba('#ffffff', front ? 0.35 : 0.15); g.lineWidth = R * 0.012;
  g.beginPath(); g.ellipse(0, 0, R * 1.56, R * 1.56 * 0.28, 0, 0, TAU); g.stroke();
  g.restore();
}
// petite lune éclairée du même côté que la planète
function moonAt(g, cx, cy, R, W, P, rng) {
  const a = -2.2 + rng.range(-0.5, 0.9), d = R * 1.32, mr = R * rng.range(0.15, 0.21), mx = cx + Math.cos(a) * d, my = cy + Math.sin(a) * d;
  let gr = g.createRadialGradient(mx - mr * 0.45, my - mr * 0.45, mr * 0.1, mx, my, mr);
  gr.addColorStop(0, '#f2eee6'); gr.addColorStop(0.45, lighten(P.neb3, 0.45)); gr.addColorStop(1, darken(P.neb3, 0.55));
  g.fillStyle = gr; g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fill();
  g.strokeStyle = rgba(P.neb2, 0.6); g.lineWidth = mr * 0.12; g.beginPath(); g.arc(mx, my, mr * 0.96, Math.PI * 0.9, Math.PI * 1.7); g.stroke();
}
