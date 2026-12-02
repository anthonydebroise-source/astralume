// Visuels des menus dessinés au canvas : logo, planètes des mondes, coffres, roue
import { ctx, baseT, setT } from '../engine/renderer.js';
import { glow, makeCanvas } from '../engine/sprites.js';
import { TAU, rgba, lighten, darken, RNG, hslHex } from '../engine/math.js';
import { ICONS, starPath, polyPath, drawNovaStar } from '../game/art.js';

const FONT = '"Avenir Next Condensed","Avenir Next","Arial Narrow",system-ui,sans-serif';

export function drawLogo(r, t) {
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  const size = Math.min(52, r.w / 7.6);
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const word = 'ASTRALFURY';
  const total = ctx.measureText(word).width + 6 * (word.length - 1);
  let x = cx - total / 2;
  const pts = [];
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < word.length; i++) {
    const ch = word[i], w = ctx.measureText(ch).width;
    const lx = x + w / 2, ly = cy + Math.sin(t * 2 + i * 0.6) * 3;
    const on = Math.min(1, Math.max(0, t * 3 - i * 0.25));
    const hue = (t * 40 + i * 25) % 360;
    const col = hslHex(190 + Math.sin(i * 0.7 + t) * 60, 100, 60);
    if (on > 0) {
      ctx.globalAlpha = 0.35 * on; ctx.strokeStyle = col; ctx.lineWidth = 12; ctx.strokeText(ch, lx, ly);
      ctx.globalAlpha = 0.6 * on; ctx.lineWidth = 5; ctx.strokeText(ch, lx, ly);
      ctx.globalAlpha = on; ctx.lineWidth = 1.6; ctx.strokeStyle = '#ffffff'; ctx.strokeText(ch, lx, ly);
    }
    pts.push([lx, ly - size * 0.42]);
    x += w + 6;
  }
  ctx.globalAlpha = 0.5; ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = 1;
  ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
  const s = glow('#bfe8ff', 16);
  for (const [px, py] of pts) { const rr = 5 + 2 * Math.sin(t * 4 + px); ctx.globalAlpha = 0.9; ctx.drawImage(s.c, px - rr, py - rr, rr * 2, rr * 2); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.font = `700 ${size * 0.22}px ${FONT}`;
  ctx.fillStyle = 'rgba(220,230,255,0.85)';
  ctx.fillText('RALLUMEZ LES ÉTOILES', cx, cy + size * 0.75);
}

// Planète d'un monde (vignette statique, mise en cache)
export { planetCanvas } from './planets.js'; // planètes de la carte : voir planets.js

// Coffre animé
import { drawChestLux } from './treasure-art.js';
export function drawChest(x, y, s, C, t, shake = 0, open = 0) {
  if (C && C.id) { drawChestLux(x, y, s, C, t, shake, open); return; }
  const c = ctx;
  setT(x, y, s);
  const sh = shake ? Math.sin(t * 60) * 3 * shake : 0;
  c.translate(sh, 0); c.rotate(sh * 0.02);
  // halo
  c.globalCompositeOperation = 'lighter';
  const g1 = glow(C.color, 32);
  c.globalAlpha = Math.min(1, 0.75 + 0.2 * Math.sin(t * 3) + open * 0.5); c.drawImage(g1.c, -80, -80, 160, 160);
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  // corps
  const w = 64, hgt = 38;
  let gr = c.createLinearGradient(0, 0, 0, hgt);
  gr.addColorStop(0, lighten(C.color2, 0.15)); gr.addColorStop(1, darken(C.color2, 0.35));
  c.fillStyle = gr; c.beginPath(); c.roundRect ? c.roundRect(-w / 2, -6, w, hgt, 5) : c.rect(-w / 2, -6, w, hgt); c.fill();
  c.strokeStyle = lighten(C.color, 0.3); c.lineWidth = 2; c.stroke();
  c.fillStyle = C.color; c.fillRect(-w / 2, 8, w, 4); c.fillRect(-4, -6, 8, hgt);
  // couvercle
  c.save(); c.translate(-w / 2, -6); c.rotate(-open * 1.25); c.translate(w / 2, 6);
  gr = c.createLinearGradient(0, -30, 0, -4);
  gr.addColorStop(0, lighten(C.color, 0.6)); gr.addColorStop(1, C.color);
  c.fillStyle = gr;
  c.beginPath(); c.moveTo(-w / 2, -6); c.quadraticCurveTo(-w / 2, -32, 0, -34); c.quadraticCurveTo(w / 2, -32, w / 2, -6); c.closePath(); c.fill();
  c.strokeStyle = lighten(C.color, 0.6); c.lineWidth = 2; c.stroke();
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, -10, 5, 0, TAU); c.fill();
  c.restore();
  // gemmes décoratives
  c.fillStyle = '#ffffff';
  for (const sx of [-22, 22]) { c.save(); c.translate(sx, 18); c.rotate(t); starPath(c, 4, 4, 1.2, 0, false); c.fill(); c.restore(); }
  baseT();
}

// Roue de la fortune
export function drawWheel(cx, cy, R, segs, ang, t, iconFor) {
  const c = ctx, n = segs.length;
  c.globalCompositeOperation = 'lighter';
  const g1 = glow('#a259ff', 32); c.globalAlpha = 0.6; c.drawImage(g1.c, cx - R * 1.4, cy - R * 1.4, R * 2.8, R * 2.8); c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < n; i++) {
    const a0 = ang + (i / n) * TAU - Math.PI / 2, a1 = a0 + TAU / n;
    c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, a0, a1); c.closePath();
    const gr = c.createRadialGradient(cx, cy, R * 0.2, cx, cy, R);
    gr.addColorStop(0, darken(segs[i].color, 0.75)); gr.addColorStop(1, darken(segs[i].color, i % 2 ? 0.35 : 0.5));
    c.fillStyle = gr; c.fill();
    c.strokeStyle = rgba(segs[i].color, 0.9); c.lineWidth = 1.5; c.stroke();
    const am = (a0 + a1) / 2;
    setT(cx + Math.cos(am) * R * 0.68, cy + Math.sin(am) * R * 0.68);
    c.rotate(am + Math.PI / 2);
    iconFor(i, c);
    baseT();
  }
  c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
  for (let i = 0; i < n * 2; i++) {
    const a = ang + (i / (n * 2)) * TAU - Math.PI / 2;
    const on = Math.floor(t * 6 + i) % 2 === 0;
    c.fillStyle = on ? '#fff6c8' : '#ff9d3c';
    c.beginPath(); c.arc(cx + Math.cos(a) * (R + 7), cy + Math.sin(a) * (R + 7), 3, 0, TAU); c.fill();
  }
  c.beginPath(); c.arc(cx, cy, R * 0.18, 0, TAU);
  const gc = c.createRadialGradient(cx - 4, cy - 4, 0, cx, cy, R * 0.18); gc.addColorStop(0, '#ffffff'); gc.addColorStop(1, '#a259ff');
  c.fillStyle = gc; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
  // pointeur
  c.fillStyle = '#ffd23f'; c.strokeStyle = '#fff'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(cx, cy - R + 14); c.lineTo(cx - 12, cy - R - 16); c.lineTo(cx + 12, cy - R - 16); c.closePath(); c.fill(); c.stroke();
}
export { ICONS, drawNovaStar, polyPath, starPath };
