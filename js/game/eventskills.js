// Compétences EXCLUSIVES d'événement.
// Une récompense d'événement (peinture, vaisseau…) ne s'obtient QUE pendant son événement, et elle apporte une
// compétence de jeu qu'on ne trouve nulle part ailleurs. Une fois gagnée, elle reste pour toujours :
// la compétence s'active dans tous les niveaux tant que la peinture est appliquée sur son vaisseau
// (même après un changement de vaisseau en cours de niveau). Pas dans les duels ni les défis à armes égales.
//
// Ajouter une compétence pour un futur événement :
//   1. une entrée dans EVENT_SKILLS ci-dessous (nom, icône, couleur, texte, init / tick / draw) ;
//   2. « skill: '<id>' » sur la récompense exclusive dans js/game/skins.js (peinture d'événement).
import { TAU, rand, dist2 } from '../engine/math.js';
import { ctx, baseT, view } from '../engine/renderer.js';
import { fx } from '../engine/particles.js';
import { sfx } from '../audio/sfx.js';
import { haptic } from '../engine/haptics.js';
import { S } from '../economy/save.js';
import { shipSkin } from './skins.js';

const GIVRE_CD = 10, GIVRE_R = 190;
export const EVENT_SKILLS = {
  givre: {
    name: 'Tempête de givre', icon: '❄️', col: '#9fe8ff', event: 'noel2026',
    short: 'Onde de givre toutes les 10 s',
    desc: 'Toutes les 10 secondes, une onde de givre jaillit de ton vaisseau : les tirs ennemis proches deviennent des flocons (et des pièces), tous les aliens à l’écran gèlent 2 secondes et les colosses encaissent de gros dégâts de glace.',
    init(g) { return { t: 4, wave: 0 }; },
    tick(g, st, dt) {
      st.wave = Math.max(0, st.wave - dt);
      st.t -= dt;
      if (st.t > 0) return;
      st.t = GIVRE_CD; st.wave = 0.6;
      const p = g.player, R = GIVRE_R;
      g.cancelBullets({ x: p.x, y: p.y, r: R }, true);
      // le givre gagne tout l'écran : chaque alien visible gèle 2 s ; dégâts de glace autour du vaisseau et sur les colosses
      for (const e of g.enemies) {
        if (e.dead || e.T.invul || e.hidden || !e.entered || e.y < view.safeT - 10 || e.y > view.h + 20) continue;
        e.stun = Math.max(e.stun || 0, 2); e.frozenT = g.t + 2;
      }
      g.forTargets((t) => { if (!t.shielded && (t.isPart || dist2(t.x, t.y, p.x, p.y) < (R * 1.5) ** 2)) g.hitTarget(t, 22 * p.dmgMul, t.x, t.y, true); });
      for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + rand(-0.1, 0.1), v = rand(180, 320); fx.spark(p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, Math.cos(a) * v, Math.sin(a) * v, rand(0.35, 0.6), 10, i % 3 ? '#dff8ff' : '#9fe8ff', 2); }
      fx.ring(p.x, p.y, 14, R, 0.5, '#9fe8ff', 5); fx.ring(p.x, p.y, 8, R * 0.72, 0.4, '#ffffff', 2); fx.ring(p.x, p.y, 30, view.h * 1.15, 0.8, '#bfefff', 3);
      sfx.zap(); haptic('tap');
    },
    // charge visible : un anneau de givre se referme autour du vaisseau dans la dernière seconde
    draw(g, st) {
      const p = g.player;
      if (!p.alive) return;
      baseT();
      if (st.t < 1.2) {
        const k = 1 - st.t / 1.2;
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(159,232,255,${0.25 + 0.55 * k})`; ctx.lineWidth = 2 + 2 * k;
        ctx.beginPath(); ctx.arc(p.x, p.y, 70 - 40 * k, 0, TAU); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }
      // petit flocon de charge sous le vaisseau (rempli au fil des 10 s)
      const f = 1 - st.t / GIVRE_CD, y = p.y + 46;
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = 'rgba(159,232,255,0.35)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(p.x, y, 7, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#bfefff'; ctx.beginPath(); ctx.arc(p.x, y, 7, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.stroke();
      ctx.lineWidth = 1.3; ctx.strokeStyle = '#ffffff';
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; ctx.beginPath(); ctx.moveTo(p.x - Math.cos(a) * 4, y - Math.sin(a) * 4); ctx.lineTo(p.x + Math.cos(a) * 4, y + Math.sin(a) * 4); ctx.stroke(); }
      ctx.globalAlpha = 1;
    },
  },
};

// compétences possédées et actives (peinture d'événement appliquée sur son vaisseau)
export function ownedSkills() {
  const out = [];
  for (const id in S.ships || {}) {
    const st = S.ships[id];
    if (!st || !st.own || !st.skin || !(st.skins || []).includes(st.skin)) continue;
    const sk = shipSkin(id, st.skin);
    if (sk && sk.skill && EVENT_SKILLS[sk.skill] && !out.includes(sk.skill)) out.push(sk.skill);
  }
  return out;
}
export function skillsInit(g) {
  const fair = g.def.fair || g.def.mode === 'duel' || g.def.mode === 'race';
  g.skills = fair ? [] : ownedSkills().map((id) => ({ id, S: EVENT_SKILLS[id], st: EVENT_SKILLS[id].init(g) }));
  if (g.skills.length) g.later(2.2, () => g.msg(g.skills.map((k) => k.S.name.toUpperCase()).join(' · ') + ' ACTIVE', '#9fe8ff', 13, 1.8));
}
export function skillsTick(g, dt) {
  if (!g.skills || !g.skills.length || g.state !== 'play' || !g.player.alive) return;
  for (const k of g.skills) k.S.tick(g, k.st, dt);
}
export function skillsDraw(g) {
  if (!g.skills || !g.skills.length) return;
  for (const k of g.skills) if (k.S.draw) k.S.draw(g, k.st);
}
// alien gelé : bloc de glace translucide et éclats de givre par-dessus
export function drawFrozen(e, g) {
  const left = (e.frozenT || 0) - g.t;
  if (left <= 0 || !(e.stun > 0)) return;
  const r = e.r * e.scale * 1.05, a = Math.min(1, left / 0.4);
  ctx.globalAlpha = 0.5 * a;
  const gr = ctx.createRadialGradient(e.x - r * 0.3, e.y - r * 0.35, r * 0.1, e.x, e.y, r);
  gr.addColorStop(0, 'rgba(240,252,255,0.9)'); gr.addColorStop(0.6, 'rgba(150,220,255,0.45)'); gr.addColorStop(1, 'rgba(120,200,255,0.15)');
  ctx.fillStyle = gr; ctx.beginPath();
  for (let i = 0; i < 7; i++) { const an = (i / 7) * TAU + e.x * 0.01, rr = r * (0.85 + 0.15 * ((i * 37) % 5) / 4); ctx[i ? 'lineTo' : 'moveTo'](e.x + Math.cos(an) * rr, e.y + Math.sin(an) * rr); }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(230,250,255,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.globalAlpha = 1;
}
