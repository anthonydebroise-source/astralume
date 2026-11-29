// Améliorations de partie (« 1 parmi 3 ») : réservées aux modes de score (survie infinie, défi du jour,
// boss de la semaine). Elles s'empilent pendant la partie puis disparaissent.
import { TAU, rand, dist2, rgba } from '../engine/math.js';
import { ctx, baseT } from '../engine/renderer.js';
import { glow } from '../engine/sprites.js';
import { fx } from '../engine/particles.js';
import { sfx } from '../audio/sfx.js';

export const PERKS = {
  dmg: { name: 'Surcharge', icon: '💥', col: '#ff6a4f', max: 3, desc: (l) => `Dégâts +${15 * l} %` },
  rate: { name: 'Cadence', icon: '⚡', col: '#ffd23f', max: 3, desc: (l) => `Cadence de tir +${15 * l} %` },
  pierce: { name: 'Perforants', icon: '🗡️', col: '#9ff6ff', max: 2, desc: (l) => `Les tirs traversent ${l} ennemi${l > 1 ? 's' : ''}` },
  ricochet: { name: 'Ricochets', icon: '🎱', col: '#7dff9a', max: 2, desc: (l) => `Les tirs rebondissent ${l} fois sur les bords` },
  split: { name: 'Éclats', icon: '✴️', col: '#ff9d3c', max: 1, desc: () => 'Chaque impact projette deux éclats' },
  homing: { name: 'Têtes chercheuses', icon: '🎯', col: '#ff4fd8', max: 2, desc: (l) => (l > 1 ? 'Les tirs filent droit sur les ennemis' : 'Les tirs s’incurvent vers les ennemis') },
  orbit: { name: 'Orbes gardiens', icon: '🔮', col: '#c8a2ff', max: 2, desc: (l) => `${l * 2} orbes tournent autour de toi, brûlent les aliens et avalent les tirs` },
  thunder: { name: 'Foudre', icon: '🌩️', col: '#9fd8ff', max: 3, desc: (l) => `Un éclair frappe un ennemi toutes les ${[0, 2.6, 1.8, 1.2][l]} s` },
  shield: { name: 'Bouclier vivant', icon: '🛡️', col: '#38f2ff', max: 3, desc: (l) => `+1 bouclier toutes les ${[0, 28, 20, 14][l]} s` },
  magnet: { name: 'Grand aimant', icon: '🧲', col: '#ff6a8a', max: 2, desc: (l) => `Aimant +${40 * l} % et pièces +${20 * l} %` },
  charge: { name: 'Réacteur nova', icon: '🌟', col: '#fffb8f', max: 3, desc: (l) => `Spéciale chargée ${30 * l} % plus vite` },
  crit: { name: 'Coup fatal', icon: '☠️', col: '#ffd23f', max: 2, desc: (l) => `+${10 * l} % de coups critiques (×2)` },
  slow: { name: 'Temps suspendu', icon: '⏳', col: '#b8c8ff', max: 2, desc: (l) => `Tirs ennemis ralentis de ${12 * l} %` },
  vamp: { name: 'Régénération', icon: '❤️', col: '#ff4f8a', max: 1, desc: () => 'Récupère 1 cœur tous les 100 aliens abattus' },
};

export function perkLevel(g, id) { return (g.perks && g.perks[id]) || 0; }
// trois propositions différentes, jamais une amélioration déjà au maximum
export function rollPerks(g, n = 3) {
  const ids = Object.keys(PERKS).filter((id) => perkLevel(g, id) < PERKS[id].max);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids.slice(0, n).map((id) => ({ id, ...PERKS[id], lvl: perkLevel(g, id) + 1 }));
}
export function applyPerk(g, id) {
  if (!g.perks) g.perks = {};
  const l = (g.perks[id] = Math.min(PERKS[id].max, (g.perks[id] || 0) + 1));
  const p = g.player;
  if (id === 'magnet') p.magR *= 1.4;
  if (id === 'charge') p.chargeMul *= 1.3;
  if (id === 'crit') p.crit += 0.1;
  if (id === 'shield') g.perkShT = 0;
  sfx.upgrade(); fx.ring(p.x, p.y, 10, 120, 0.5, PERKS[id].col, 4);
  g.msg(PERKS[id].name.toUpperCase() + (l > 1 ? ' ' + 'I'.repeat(l) : '') + ' !', PERKS[id].col, 18, 1.4);
}
// options de tir du joueur (appelé à la création de chaque tir)
export function perkBullet(g, b) {
  const P = g.perks;
  if (!P || b.kind === 'shard' || b.kind === 'flame' || b.kind === 'wave' || b.kind === 'orb' || b.kind === 'vortex' || b.ghost) return;
  if (P.pierce) b.pierce = (b.pierce || 0) + P.pierce;
  if (P.ricochet) b.bounce = (b.bounce || 0) + P.ricochet;
  if (P.split) b.split = Math.max(b.split || 0, 1);
  if (P.homing) b.homing = Math.max(b.homing || 0, P.homing * 2.4);
}
// effets continus (orbes, foudre, bouclier vivant)
export function updatePerks(g, dt) {
  const P = g.perks;
  if (!P || g.state !== 'play') return;
  const p = g.player;
  if (!p.alive) return;
  if (P.orbit) {
    const n = P.orbit * 2, R = 46;
    g.orbA = (g.orbA || 0) + dt * 3.2;
    g.orbs = [];
    for (let i = 0; i < n; i++) {
      const a = g.orbA + (i / n) * TAU, x = p.x + Math.cos(a) * R, y = p.y + Math.sin(a) * R * 0.85;
      g.orbs.push([x, y]);
      g.cancelBullets({ x, y, r: 12 }, true, 2);
      for (const e of g.enemies) if (!e.dead && !e.ground && dist2(e.x, e.y, x, y) < (e.r * e.scale + 10) ** 2) g.hitEnemy(e, 40 * dt * p.dmgMul, x, y, true);
    }
  } else g.orbs = null;
  if (P.thunder) {
    g.perkThT = (g.perkThT || 0) + dt;
    if (g.perkThT >= [0, 2.6, 1.8, 1.2][P.thunder]) {
      let best = null, bd = 340 * 340;
      for (const e of g.enemies) { if (e.dead || e.ground || e.hidden || e.y < 20) continue; const d = dist2(e.x, e.y, p.x, p.y); if (d < bd) { bd = d; best = e; } }
      if (best) {
        g.perkThT = 0;
        g.zaps = g.zaps || [];
        g.zaps.push({ x1: p.x, y1: p.y - 14, x2: best.x, y2: best.y, t: 0.18, seed: Math.random() * 99 });
        g.hitEnemy(best, (16 + p.effLvl() * 3) * p.dmgMul, best.x, best.y);
        fx.ring(best.x, best.y, 6, 40, 0.3, '#9fd8ff', 3); sfx.zap();
      }
    }
  }
  if (P.shield) {
    g.perkShT = (g.perkShT || 0) + dt;
    if (g.perkShT >= [0, 28, 20, 14][P.shield] && p.shield < 3) { g.perkShT = 0; p.shield++; sfx.shieldUp(); fx.ring(p.x, p.y, 8, 50, 0.4, '#38f2ff', 3); }
  }
  if (g.zaps) { for (const z of g.zaps) z.t -= dt; g.zaps = g.zaps.filter((z) => z.t > 0); }
}
export function perkKill(g) {
  if (!g.perks || !g.perks.vamp) return;
  g.vampN = (g.vampN || 0) + 1;
  const p = g.player;
  if (g.vampN >= 100) { g.vampN = 0; if (p.hp < p.maxHp) { p.hp++; sfx.heal(); g.msg('+1 CŒUR', '#ff4f8a', 16, 1); } }
}
export function drawPerks(g) {
  if (!g.orbs && !(g.zaps && g.zaps.length)) return;
  baseT();
  ctx.globalCompositeOperation = 'lighter';
  if (g.orbs) {
    const gl = glow('#c8a2ff', 16);
    for (const [x, y] of g.orbs) { ctx.globalAlpha = 0.9; ctx.drawImage(gl.c, x - 16, y - 16, 32, 32); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, TAU); ctx.fill(); }
  }
  if (g.zaps) for (const z of g.zaps) {
    ctx.globalAlpha = Math.min(1, z.t * 8);
    for (const [w, c] of [[6, rgba('#9fd8ff', 0.5)], [2, '#ffffff']]) {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(z.x1, z.y1);
      for (let i = 1; i < 7; i++) { const u = i / 7; ctx.lineTo(z.x1 + (z.x2 - z.x1) * u + rand(-12, 12), z.y1 + (z.y2 - z.y1) * u + rand(-6, 6)); }
      ctx.lineTo(z.x2, z.y2); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
