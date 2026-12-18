// Écran « Classement » (en ligne) et fenêtre « Parrainage »
import { h, btn, iconBtn, register, go, back, refresh, modal, toast, rewardRow } from './ui.js';
import { SVG } from './icons.js';
import { S, saveSoon } from '../economy/save.js';
import { fmt } from '../engine/math.js';
import { dayNumber } from '../engine/math.js';
import { sfx } from '../audio/sfx.js';
import { music } from '../audio/music.js';
import { app } from '../app.js';
import { CONFIG } from '../config.js';
import { partager, copier } from '../platform.js';
import { activeEvent } from '../economy/evenements.js';
import { enLigne, meilleurs, monRang, bonjour, moi, lienParrainage, utiliserCode, nomParDefaut } from '../net/online.js';

const topbar = (title) => h('div', { class: 'topbar' }, iconBtn(SVG.back, back, 'Retour'), h('div', { class: 'title' }, title), h('div', { class: 'spacer' }));

// Tableaux proposés (le Noël n'apparaît que pendant l'événement)
function boards() {
  const A = activeEvent();
  const list = [
    { id: 'progression', name: 'Progression', unit: (v) => `niveau ${v}`, mine: () => S.maxLevel },
    { id: 'survie-2', name: 'Survie', unit: (v) => fmt(v), mine: () => (S.modeBest && S.modeBest.endless && S.modeBest.endless.v === 2 && S.modeBest.endless.score) || 0 },
    { id: 'defi-' + dayNumber(), name: 'Défi du jour', unit: (v) => fmt(v), mine: () => (S.dailyCh && S.dailyCh.day === dayNumber() ? S.dailyCh.best : 0) },
    { id: 'ruee', name: 'Ruée', unit: (v) => fmt(v), mine: () => (S.modeBest && S.modeBest.rush && S.modeBest.rush.score) || 0 },
  ];
  if (A && !A.preview) list.splice(1, 0, { id: A.E.id, name: `${A.E.icon} ${A.E.name.split(' ')[0]}`, unit: (v) => `${fmt(v)} ❄`, mine: () => 0 });
  return list;
}
let tab = 'progression';
const cache = new Map(); // tableau -> { t, rows, me, err }

function loadBoard(id) {
  const c = cache.get(id);
  if (c && (c.loading || Date.now() - c.t < 30000)) return;
  cache.set(id, { loading: true, t: Date.now(), rows: c ? c.rows : null });
  Promise.all([meilleurs(id, 50), monRang(id).catch(() => null)])
    .then(([rows, me]) => cache.set(id, { t: Date.now(), rows, me }))
    .catch(() => cache.set(id, { t: Date.now(), err: true, rows: null }))
    .finally(() => { if (tab === id) refresh(); });
}

register('leaderboard', {
  build() {
    const list = boards();
    if (!list.some((b) => b.id === tab)) tab = list[0].id;
    const B = list.find((b) => b.id === tab);
    const tabs = h('div', { class: 'seg lb-tabs' }, ...list.map((b) => h('button', { class: b.id === tab ? 'on' : '', onclick: () => { sfx.ui(); tab = b.id; refresh(); } }, b.name)));
    // nom de pilote
    const name = h('input', { type: 'text', class: 'pseudo-in', maxlength: 16, value: S.pseudo || app.pseudo(), autocomplete: 'off', spellcheck: 'false' });
    name.addEventListener('change', () => { const v = name.value.replace(/[^\p{L}\p{N} _\-.]/gu, '').trim().slice(0, 16); S.pseudo = v || S.pseudo; name.value = S.pseudo; saveSoon(); bonjour(true); cache.clear(); toast('Nom de pilote', 'Ton nom sera mis à jour dans le classement.', SVG.star, '#38f2ff'); refresh(); });
    const todo = nomParDefaut();
    const body = h('div', { class: 'lb-list' });
    if (!enLigne()) {
      body.append(h('div', { class: 'panel center small' }, h('b', null, 'Classement en ligne bientôt disponible'), h('p', { class: 'muted' }, 'En attendant, voici ton record :'), h('div', { class: 'lb-row me' }, h('b', null, '–'), h('span', null, S.pseudo || 'Toi'), h('em', null, B.unit(B.mine())))));
    } else {
      loadBoard(tab);
      const c = cache.get(tab) || {};
      if (c.err) body.append(h('div', { class: 'panel center small' }, 'Impossible de joindre le classement. Vérifie ta connexion internet.', btn('Réessayer', 'small', () => { cache.delete(tab); refresh(); })));
      else if (!c.rows) body.append(h('div', { class: 'muted center small', style: 'padding:24px' }, 'Chargement…'));
      else if (!c.rows.length) body.append(h('div', { class: 'panel center small' }, 'Personne pour l’instant : sois le premier !'));
      else {
        for (const r of c.rows) body.append(h('div', { class: 'lb-row' + (r.moi ? ' me' : '') + (r.rang <= 3 ? ' top' : '') }, h('b', null, r.rang <= 3 ? ['🥇', '🥈', '🥉'][r.rang - 1] : r.rang), h('span', null, r.pseudo + (r.moi ? ' (toi)' : '')), h('em', null, B.unit(r.score))));
        if (c.me && !c.rows.some((r) => r.moi)) body.append(h('div', { class: 'lb-gap' }, '···'), h('div', { class: 'lb-row me' }, h('b', null, c.me.rang), h('span', null, (S.pseudo || 'Toi') + ' (toi)'), h('em', null, B.unit(c.me.score))));
        if (c.me) body.append(h('p', { class: 'muted small center' }, `Tu es ${c.me.rang}${c.me.rang === 1 ? 'er' : 'e'} sur ${c.me.total} pilote${c.me.total > 1 ? 's' : ''}.`));
        else body.append(h('p', { class: 'muted small center' }, tab === 'progression' ? 'Tu entreras dans ce classement dès ton premier niveau gagné.' : 'Tu entreras dans ce classement dès ton premier score.'));
      }
    }
    return h('div', null, topbar('Classement'), h('div', { class: 'scroll' },
      h('div', { class: 'pseudo-row' + (todo ? ' todo' : '') }, h('span', null, 'Ton nom de pilote'), name),
      todo ? h('p', { class: 'pseudo-tip' }, '✏️ Touche le nom pour choisir le tien : c’est lui qui s’affiche dans le classement.') : null,
      tabs, body,
      h('div', { class: 'row', style: 'gap:8px;margin:12px 0 16px' }, btn('🤝 Parrainage', 'gold small', () => parrainageModal()), h('div', { class: 'spacer' }),
        enLigne() ? btn('Actualiser', 'ghost small', () => { cache.delete(tab); refresh(); }) : null)));
  },
  enter() { music.play('menu'); },
});

// ---------- Parrainage ----------
export function parrainageModal() {
  const o = moi(), P = CONFIG.parrainage;
  const code = o.code || (enLigne() ? '…' : null);
  const input = h('input', { type: 'text', class: 'pseudo-in code-in', maxlength: 6, placeholder: 'ABC234', autocomplete: 'off', spellcheck: 'false' });
  let m;
  const send = async () => {
    const url = lienParrainage();
    const r = await partager({ title: 'AstralFury', text: 'Viens jouer à AstralFury avec moi ! Avec mon lien, tu reçois un cadeau de bienvenue :', url });
    if (r === 'indisponible') toast(await copier(url) ? 'Lien copié' : 'Ton lien', url, SVG.star, '#38f2ff');
  };
  m = modal([
    h('h2', { class: 'gold-t' }, 'Parrainage'),
    h('p', { class: 'center' }, `Invite tes amis : ils reçoivent un cadeau de bienvenue, et toi une récompense pour chaque ami qui rejoint le jeu (jusqu’à ${P.max}).`),
    h('div', { class: 'par-gifts' },
      h('div', null, h('small', null, 'TON AMI REÇOIT'), rewardRow(P.filleul)),
      h('div', null, h('small', null, 'TU REÇOIS, PAR AMI'), rewardRow(P.parrain))),
    code ? h('div', { class: 'par-code' }, h('small', null, 'TON CODE'), h('b', null, code)) : h('p', { class: 'muted small center' }, 'Ton code personnel apparaîtra quand le jeu sera relié au serveur.'),
    o.filleuls ? h('p', { class: 'center small' }, `Amis parrainés : ${o.filleuls}`) : null,
    btn('Envoyer mon lien d’invitation', 'gold wide', send),
    o.parrainDe ? h('p', { class: 'muted small center' }, `✓ Tu as été parrainé (code ${o.parrainDe}).`) : !enLigne() ? null : h('div', { class: 'par-enter' }, h('span', null, 'Un ami t’a donné son code ?'), input, btn('Valider', 'small', async () => {
      const r = await utiliserCode(input.value);
      if (r.ok) { m.close(); sfx.levelUp(); toast('Cadeau de bienvenue !', 'Il t’attend : pièces, gemmes et coffre.', '🎁', '#ffd23f'); refresh(); }
      else toast('Parrainage', r.msg, SVG.lock, '#ff4f6e');
    })),
  ]);
  if (enLigne() && !o.code) bonjour().then(() => { if (moi().code && m.el.isConnected) { m.close(); parrainageModal(); } });
  return m;
}
export { go };
