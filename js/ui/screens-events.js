// Écrans des événements de saison : « Noël astral » (flocons, paliers, cadeau du jour, peinture exclusive)
// et « Collection des événements » (toutes les récompenses exclusives, passées et présentes).
import { h, btn, iconBtn, register, go, back, refresh, widget, curBar, curIcon, rewardPopup, flyRewards, toast, modal } from './ui.js';
import { SVG } from './icons.js';
import { S } from '../economy/save.js';
import { BOOSTS, SHIP_BY_ID } from '../economy/data.js';
import { setSkin } from '../economy/economy.js';
import { CONFIG } from '../config.js';
import { ctx, setT, baseT } from '../engine/renderer.js';
import { glow } from '../engine/sprites.js';
import { flash, addShake } from '../engine/renderer.js';
import { iconURL } from '../game/art.js';
import { drawHypercar } from '../game/hypercar.js';
import { ENEMIES } from '../game/enemies.js';
import { fmt, TAU } from '../engine/math.js';
import { sfx } from '../audio/sfx.js';
import { music } from '../audio/music.js';
import { app } from '../app.js';
import {
  SEASON_EVENTS, activeEvent, upcomingEvent, eventStatus, eventDates, eventEnd, eventStart, untilText, evState, tierReady,
  dailyGiftReady, claimDailyGift, claimTier, exclusiveInfo, exclusiveOwned, saleOn, canBuyExclusive, buyExclusiveGems, setPreview, inPreview,
} from '../economy/evenements.js';

const topbar = (title) => h('div', { class: 'topbar' }, iconBtn(SVG.back, back, 'Retour'), h('div', { class: 'title' }, title), curBar());
const CHEST_NAME = { neon: 'Coffre Néon', prism: 'Coffre Prisme', astral: 'Coffre Astral', boss: 'Coffre de Colosse' };

// petites pastilles « récompense » d'un palier
function chips(r) {
  const out = h('div', { class: 'ev-chips' });
  for (const k of ['coins', 'crystals', 'gems', 'parts']) if (r[k]) out.append(h('span', null, curIcon(k, 'ic'), fmt(r[k])));
  if (r.chest) for (const c of [].concat(r.chest)) out.append(h('span', null, h('img', { class: 'ic', src: iconURL('chest_' + c, 48), alt: '' }), CHEST_NAME[c] || 'Coffre'));
  if (r.boost) out.append(h('span', null, h('img', { class: 'ic', src: iconURL('boost_nova', 48), alt: '' }), Object.keys(r.boost).map((k) => `${BOOSTS[k] ? BOOSTS[k].name : k} ×${r.boost[k]}`).join(' · ')));
  if (r.skin) { const sk = exclusiveInfo({ kind: 'skin', ship: r.skin[0], idx: r.skin[1] }); out.append(h('span', { class: 'excl' }, '🎨 Peinture « ' + sk.name + ' »' + (sk.skill ? ' + ' + sk.skill.icon + ' ' + sk.skill.name : ''))); }
  return out;
}

// Compétence exclusive d'une récompense d'événement (encadré)
export function skillBox(S, extra) {
  if (!S) return null;
  return h('div', { class: 'skill-box', style: `--c:${S.col}` }, h('b', null, `${S.icon} COMPÉTENCE EXCLUSIVE · ${S.name}`), h('span', null, S.desc), extra ? h('small', null, extra) : null);
}
// Vaisseau dans sa peinture exclusive (vitrine) : petit canevas à part, pour rester visible
// même dans un panneau ou une fenêtre (qui cachent le décor du fond)
function shipShowcase(ship, idx, col, scale = 1.9) {
  const cv = h('canvas', { class: 'ev-ship' });
  const c = cv.getContext('2d');
  const t0 = performance.now();
  const loop = (now) => {
    if (!cv.isConnected) { if (now - t0 > 1500) return; requestAnimationFrame(loop); return; }
    const dpr = Math.min(3, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const t = (now - t0) / 1000, k = (Math.min(W, H) / 118) * scale;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cx = W / 2, cy = H * 0.47;
    c.globalCompositeOperation = 'lighter';
    const g = glow(col, 32); c.globalAlpha = 0.55; c.drawImage(g.c, cx - 34 * k, cy - 34 * k, 68 * k, 68 * k); c.globalAlpha = 1;
    c.strokeStyle = col; c.globalAlpha = 0.35; c.lineWidth = 1;
    for (let i = 0; i < 2; i++) { c.beginPath(); c.ellipse(cx, cy + 19 * k, (20 + i * 6) * k, (4 + i * 1.5) * k, 0, 0, TAU); c.stroke(); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.setTransform(dpr * k, 0, 0, dpr * k, dpr * cx, dpr * (cy + Math.sin(t * 2) * 2));
    try { drawHypercar(c, ship, t, Math.sin(t * 0.9) * 0.25, { skin: idx }); } catch (e) { /* image pas encore prête */ }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return cv;
}

// Bannière : sapin néon, collines de neige, aliens cadeaux qui regardent dehors
const fakeGifts = [0, 1, 2].map((i) => ({ data: { W: null, lift: 0, blink: 0, peek: i * 0.7 }, r: 16 }));
function banner(E) {
  const el = h('div', { class: 'ev-banner', style: `--c:${E.col}` });
  widget(el, (r, t) => {
    const x0 = r.x, y0 = r.y, w = r.w, hh = r.h;
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, hh); ctx.clip();
    const sky = ctx.createLinearGradient(0, y0, 0, y0 + hh); sky.addColorStop(0, '#0a0730'); sky.addColorStop(1, '#2a1650');
    ctx.fillStyle = sky; ctx.fillRect(x0, y0, w, hh);
    // étoiles
    for (let i = 0; i < 40; i++) { const sx = x0 + ((i * 97) % 100) / 100 * w, sy = y0 + ((i * 53) % 100) / 100 * hh * 0.6; ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 1.3 + i)); ctx.fillStyle = '#ffffff'; ctx.fillRect(sx, sy, 1.4, 1.4); }
    ctx.globalAlpha = 1;
    // collines enneigées
    for (const [k, c] of [[0.72, '#b9d4ff'], [0.82, '#e8f2ff']]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x0, y0 + hh);
      for (let i = 0; i <= 20; i++) { const u = i / 20; ctx.lineTo(x0 + u * w, y0 + hh * k + Math.sin(u * 6 + k * 9) * hh * 0.05); }
      ctx.lineTo(x0 + w, y0 + hh); ctx.closePath(); ctx.fill();
    }
    // sapin
    const tx = x0 + w * 0.5, ty = y0 + hh * 0.84, th = hh * 0.66;
    ctx.fillStyle = '#5a3a2a'; ctx.fillRect(tx - 5, ty - 6, 10, 12);
    for (let k = 0; k < 3; k++) {
      const yb = ty - 4 - k * th * 0.26, ww = th * (0.5 - k * 0.11), ht = th * 0.42;
      const gr = ctx.createLinearGradient(tx - ww, 0, tx + ww, 0); gr.addColorStop(0, '#0f5a35'); gr.addColorStop(0.5, '#1fae5e'); gr.addColorStop(1, '#0b4429');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(tx - ww, yb); ctx.lineTo(tx, yb - ht); ctx.lineTo(tx + ww, yb); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7dffb0'; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.6; ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(240,248,255,0.85)'; ctx.beginPath(); ctx.moveTo(tx - ww, yb); ctx.quadraticCurveTo(tx, yb - 7, tx + ww, yb); ctx.quadraticCurveTo(tx, yb - 2, tx - ww, yb); ctx.fill();
    }
    // guirlande lumineuse
    ctx.globalCompositeOperation = 'lighter';
    const cols = ['#ff4f6e', '#ffd23f', '#38f2ff', '#7dffb0', '#ff4fd8'];
    for (let i = 0; i < 16; i++) {
      const k = Math.floor(i / 6), yb = ty - 12 - k * th * 0.26 - (i % 6) * 3, ww = th * (0.42 - k * 0.1);
      const lx = tx - ww + (((i % 6) + 0.5) / 6) * ww * 2, on = Math.sin(t * 3 + i * 1.7) > -0.3;
      if (!on) continue;
      const g2 = glow(cols[i % cols.length], 16); ctx.globalAlpha = 0.9; ctx.drawImage(g2.c, lx - 6, yb - 6, 12, 12);
    }
    const st = glow('#ffd23f', 32); ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 2); ctx.drawImage(st.c, tx - 22, ty - th * 0.9 - 22, 44, 44);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fff3b0'; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * TAU, rr = i % 2 ? 3.2 : 7.5; ctx.lineTo(tx + Math.cos(a) * rr, ty - th * 0.9 + Math.sin(a) * rr); }
    ctx.fill();
    // aliens cadeaux au pied du sapin
    const G = ENEMIES.cadeau;
    fakeGifts.forEach((e, i) => {
      if (!e.data.W) G.init({ data: e.data, hp: 1 }, null, {});
      e.data.peek -= 1 / 60; if (e.data.peek < -1.3) e.data.peek = 1 + i * 0.5;
      e.data.lift += ((e.data.peek < 0 ? 1 : 0) - e.data.lift) * 0.15;
      setT(tx + (i - 1) * w * 0.26, y0 + hh * 0.86 - (i === 1 ? 2 : 6), 1.25);
      G.draw(ctx, e, t + i);
      baseT();
    });
    ctx.restore();
  });
  return el;
}

// ================= ÉCRAN DE L'ÉVÉNEMENT =================
register('event', {
  build() {
    const A = activeEvent();
    if (!A) return h('div', null, topbar('Événements'), h('div', { class: 'scroll' }, h('div', { class: 'panel center' }, 'Aucun événement en ce moment.'), btn('Collection des événements', 'wide', () => go('collection'))));
    const E = A.E, st = evState(E, A.preview), now = new Date();
    const left = eventEnd(E) - now;
    const tk = E.token;
    const flakeIc = () => h('span', { class: 'ev-flake' }, '❄');
    // cadeau sous le sapin (une fois par jour)
    const gift = dailyGiftReady(A)
      ? btn(`🎁 Cadeau sous le sapin : +${E.dailyGift} ${tk.icon}`, 'gold wide pulse', () => { const n = claimDailyGift(A); sfx.levelUp(); toast('Cadeau du jour', `+${n} ${tk.name} !`, '🎁', E.col); refresh(); })
      : h('div', { class: 'muted small center' }, '🎁 Cadeau sous le sapin récupéré : reviens demain pour le suivant !');
    // paliers
    const track = h('div', { class: 'ev-track' });
    const maxNeed = E.tiers[E.tiers.length - 1].need;
    E.tiers.forEach((T, i) => {
      const got = st.claimed.includes(i), ready = tierReady(A, i), k = Math.min(1, st.tok / T.need);
      const row = h('div', { class: 'ev-tier' + (got ? ' got' : ready ? ' ready' : '') + (T.star ? ' ev-star' : ''), style: `--c:${T.star ? '#ffd23f' : E.col2}` },
        h('div', { class: 'ev-need' }, h('b', null, T.need), flakeIc()),
        h('div', { class: 'ev-mid' }, T.name ? h('small', null, T.name) : T.star ? h('small', null, 'RÉCOMPENSE EXCLUSIVE') : null, chips(T.r),
          got || ready ? null : h('div', { class: 'ev-bar' }, h('i', { style: `width:${Math.round(k * 100)}%` }))),
        got ? h('em', { class: 'ok' }, '✓') : ready ? btn('Réclamer', 'gold small', (ev) => {
          const res = claimTier(A, i);
          if (!res.ok) { toast(res.why === 'apercu' ? 'Aperçu' : 'Indisponible', res.why === 'apercu' ? `C’est un aperçu : les récompenses se gagnent pendant l’événement (${eventDates(E)}).` : 'L’événement est terminé.', SVG.lock, '#ff4f6e'); return; }
          if (res.skin) {
            flash(E.col, 0.5); addShake(0.25); sfx.chestOpen(3);
            const sk = exclusiveInfo({ kind: 'skin', ship: res.skin[0], idx: res.skin[1] });
            let m;
            m = modal([h('h2', { class: 'gold-t' }, 'Peinture exclusive !'), h('p', { class: 'center' }, `« ${sk.name} » pour ${SHIP_BY_ID[res.skin[0]].name}. Elle n’existe que pendant ${E.name} !`),
              shipShowcase(res.skin[0], res.skin[1], E.col), skillBox(sk.skill, 'Équipe-la sur ton ' + SHIP_BY_ID[res.skin[0]].name + ' : la compétence s’active dans tous tes niveaux.'),
              h('div', { class: 'row', style: 'gap:8px;margin-top:10px' }, btn('Plus tard', 'ghost', () => { m.close(); refresh(); }), h('div', { class: 'spacer' }), btn('Équiper', 'gold', () => { setSkin(res.skin[0], res.skin[1]); sfx.upgrade(); m.close(); refresh(); }))], { dismiss: false });
          } else { rewardPopup(`Palier ${i + 1} : ${T.need} ${tk.name}`, res.bundle, () => refresh()); flyRewards(ev.target, res.bundle); }
        }) : h('em', null, `${Math.min(st.tok, T.need)}/${T.need}`));
      track.append(row);
    });
    const X = E.exclusive[0], xi = X ? exclusiveInfo(X) : null, owned = X && exclusiveOwned(X);
    return h('div', { class: 'evscr' }, topbar(E.name), h('div', { class: 'scroll' },
      banner(E),
      A.preview ? h('div', { class: 'ev-preview' }, h('b', null, 'APERÇU'), ` Rien n’est gardé et les récompenses ne se gagnent pas. La vraie fête : ${eventDates(E)}`, btn('Quitter l’aperçu', 'ghost small', () => { setPreview(null); go('hub', {}, false); })) : null,
      h('div', { class: 'ev-head', style: `--c:${E.col}` },
        h('div', null, h('b', null, `${E.icon} ${E.name.toUpperCase()}`), h('small', null, A.preview ? eventDates(E) : `Seulement pendant les fêtes · fin dans ${untilText(left)}`)),
        h('div', { class: 'ev-count' }, h('b', null, fmt(st.tok)), h('small', null, tk.name))),
      h('p', { class: 'small', style: 'margin:6px 2px' }, E.desc),
      gift,
      xi ? h('div', { class: 'ev-excl', style: `--c:${E.col}` },
        shipShowcase(X.ship, X.idx, E.col),
        h('div', { class: 'ev-excl-t' }, h('small', null, 'RÉCOMPENSE EXCLUSIVE'), h('b', null, `Peinture « ${xi.name} »`),
          h('span', null, `Pour ${SHIP_BY_ID[X.ship].name}. Introuvable ailleurs : elle ne se gagne que pendant ${E.name}.`), skillBox(xi.skill),
          owned ? h('em', { class: 'ok' }, '✓ Obtenue') : h('em', null, `Palier ${E.tiers.findIndex((T) => T.r.skin) + 1} · ${E.tiers.find((T) => T.r.skin).need} ${tk.icon}`))) : null,
      h('div', { class: 'subtitle' }, `Paliers · ${fmt(Math.min(st.tok, maxNeed))} / ${maxNeed} ${tk.icon}`),
      track,
      h('div', { class: 'panel small' }, h('b', null, 'Comment gagner des flocons ? '), 'Les aliens cadeaux 🎁 traversent tous les niveaux et la plupart des modes. Abats-les avant qu’ils ne s’enfuient ! Les trios valent moins, le cadeau en or vaut 10 flocons. Et chaque jour, un cadeau t’attend sous le sapin.'),
      h('div', { class: 'row', style: 'gap:8px;margin:10px 0 18px' },
        btn('Collection', 'ghost', () => go('collection')), h('div', { class: 'spacer' }),
        btn(SVG.play.replace('<svg', '<svg style="width:18px;height:18px"') + ' JOUER', 'primary', () => { import('./screens-main.js').then((M) => { go('hub', {}, false); M.levelSheet(Math.min(320, S.maxLevel)); }); }))));
  },
  enter() { music.play('menu'); },
});

// ================= COLLECTION DES ÉVÉNEMENTS =================
register('collection', {
  build() {
    const list = h('div', null);
    const now = new Date();
    for (const E of SEASON_EVENTS.slice().reverse()) {
      const status = eventStatus(E, now);
      for (const X of E.exclusive) {
        const xi = exclusiveInfo(X), owned = exclusiveOwned(X);
        const tag = owned ? h('em', { class: 'ok' }, '✓ Obtenue') : status === 'actif' ? h('em', { class: 'live' }, 'À gagner maintenant !') : status === 'avenir' ? h('em', null, `Bientôt · dans ${untilText(eventStart(E) - now)}`) : h('em', { class: 'miss' }, 'Manquée');
        let action = null;
        if (status === 'actif' && !owned) action = btn('Voir l’événement', 'gold small', () => go('event'));
        else if (status === 'fini' && !owned && saleOn()) {
          if (canBuyExclusive(E, X)) action = btn(h('span', null, 'Acheter ', curIcon('gems', 'ic'), ' ' + fmt(X.prix.gems)), 'gold small', () => { if (buyExclusiveGems(E, X)) { flash(E.col, 0.4); sfx.upgrade(); toast('Ajoutée à ta collection', `Peinture « ${xi.name} »`, '🎨', E.col); refresh(); } else toast('Pas assez de gemmes', 'Il te faut ' + X.prix.gems + ' gemmes.', SVG.lock, '#ff4f6e'); });
          if (CONFIG.events.vente.argent && X.prix.eur) action = h('div', { class: 'row', style: 'gap:6px' }, action, btn(X.prix.eur, 'small', () => toast('Bientôt', 'L’achat en euros arrivera avec la version App Store.', SVG.star, '#38f2ff')));
        }
        list.append(h('div', { class: 'col-card' + (owned ? ' owned' : status === 'fini' ? ' missed' : ''), style: `--c:${E.col}` },
          shipShowcase(X.ship, X.idx, E.col),
          h('div', { class: 'col-t' }, h('small', null, `${E.icon} ${E.name.toUpperCase()} · ${E.year}`), h('b', null, `${xi.what} « ${xi.name} »`),
            h('span', null, `${SHIP_BY_ID[X.ship].name} · ${eventDates(E)}`), xi.skill ? h('span', { class: 'skill-mini' }, `${xi.skill.icon} ${xi.skill.name} : ${xi.skill.short}`) : null, tag, action)));
      }
    }
    return h('div', null, topbar('Collection'), h('div', { class: 'scroll' },
      h('p', { class: 'small', style: 'margin:4px 2px 10px' }, 'Chaque événement a sa récompense exclusive : elle ne se gagne que pendant l’événement. Retrouve ici toutes celles qui sont déjà passées dans le jeu.'),
      list,
      saleOn() ? null : h('p', { class: 'muted small center' }, 'Les récompenses manquées ne sont pas en vente pour l’instant.')));
  },
  enter() { music.play('menu'); },
});

// Bouton d'accueil pendant l'événement (et en aperçu)
export { activeEvent, upcomingEvent, inPreview };
