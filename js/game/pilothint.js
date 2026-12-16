// Astuce de pilotage des tout premiers niveaux : un doigt glisse sous le vaisseau
// tant que le joueur n'a pas piloté un peu lui-même (ensuite, elle ne revient plus).
import { ctx, baseT, view } from '../engine/renderer.js';
import { input } from '../engine/input.js';

const FONT = '"Avenir Next Condensed","Avenir Next","Roboto Condensed",system-ui,sans-serif';
const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyQ', 'KeyZ'];

export const makePilotHint = () => ({ t: 0, moved: 0, a: 0, done: false });

export function updatePilotHint(g, dt) {
  const h = g.pilotHint;
  if (!h) return;
  h.t += dt;
  const keys = input.keys && KEYS.some((k) => input.keys[k]);
  if ((input.down && !g.ignoreTouch) || keys) h.moved += dt;
  if (!h.done && h.moved > 1.2) { h.done = true; if (g.onPilotLearned) g.onPilotLearned(); }
  const want = h.done ? 0 : h.t > 0.9 && g.player.entering <= 0 ? 1 : 0;
  h.a += (want - h.a) * Math.min(1, dt * (want ? 3 : 5));
  if (h.done && h.a < 0.01) g.pilotHint = null;
}

function label(s, x, y, size, color) {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size * 0.24); ctx.strokeStyle = 'rgba(4,2,16,0.9)'; ctx.strokeText(s, x, y);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}

export function drawPilotHint(g) {
  const h = g.pilotHint;
  if (!h || h.a < 0.01) return;
  const p = g.player;
  baseT();
  const span = Math.min(80, view.w * 0.22);
  const fy = Math.min(p.y + 56, view.h - 70);
  const fx = p.x + Math.sin(h.t * 2.2) * span;
  const pulse = 1 + 0.12 * Math.sin(h.t * 8);
  ctx.save();
  ctx.globalAlpha = h.a;
  // trajet du doigt
  ctx.strokeStyle = 'rgba(159,246,255,0.4)'; ctx.lineWidth = 3; ctx.setLineDash([6, 8]);
  ctx.beginPath(); ctx.moveTo(p.x - span, fy); ctx.lineTo(p.x + span, fy); ctx.stroke(); ctx.setLineDash([]);
  // le doigt : pastille blanche + halo cyan qui respire
  ctx.fillStyle = 'rgba(56,242,255,0.18)'; ctx.beginPath(); ctx.arc(fx, fy, 30 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(56,242,255,0.95)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(fx, fy, 21 * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.arc(fx, fy, 12, 0, Math.PI * 2); ctx.fill();
  // texte au-dessus du vaisseau : le bas de l'écran est occupé par le bandeau radio et le bouton Spéciale
  const ty = Math.max(view.h * 0.42, p.y - 92);
  label('GLISSE TON DOIGT POUR PILOTER', view.w / 2, ty, Math.min(19, view.w * 0.05), '#9ff6ff');
  label('le tir est automatique', view.w / 2, ty + 22, Math.min(14, view.w * 0.037), '#fff3d6');
  ctx.restore();
}
