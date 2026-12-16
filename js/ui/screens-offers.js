// Écran « Offres » (pass VIP, pack de départ, restaurer mes achats) et boutons de pub à récompense.
// Tout passe par js/monetisation.js : ici, uniquement l'affichage.
import { h, btn, register, go, refresh, modal, toast, flyRewards, curBar } from './ui.js';
import { SVG } from './icons.js';
import { S, saveSoon } from '../economy/save.js';
import { grant } from '../economy/economy.js';
import { DRONE_BY_ID, SHIP_BY_ID } from '../economy/data.js';
import { CONFIG } from '../config.js';
import { acheter, restaurerAchats, owned, isVip, product, montrerPubRecompense, canShowAd, adsLeft, packDrone, packPropose } from '../monetisation.js';
import { sfx } from '../audio/sfx.js';
import { music } from '../audio/music.js';

// ---------- Bouton de pub à récompense (toujours au choix) ----------
// label : texte du bouton ; onReward : appelé si la pub a été vue (ou tout de suite avec le pass VIP)
export function adButton(slot, label, onReward, opts = {}) {
  const left = adsLeft(slot, opts.game);
  if (left <= 0) return opts.hideWhenOut ? null : h('div', { class: 'muted small center ad-out' }, opts.outText || 'Revenez demain pour une nouvelle récompense.');
  const vip = isVip();
  const b = btn(h('span', { class: 'ad-lbl' }, h('span', { class: 'ad-ic' }, vip ? '👑' : '▶'), label, h('small', null, vip ? 'VIP : sans pub' : `pub · ${left} restante${left > 1 ? 's' : ''}`)), 'cyan wide ad-btn', async () => {
    if (b.classList.contains('off')) return;
    b.classList.add('off');
    const ok = await montrerPubRecompense(slot, { game: opts.game });
    if (ok) onReward(b); else b.classList.remove('off');
  });
  return b;
}

// ---------- Fin de niveau : doubler les gains ----------
export function doubleGainsBox(R) {
  const mul = CONFIG.balance.doubleMul, c = Math.round(R.got.coins || 0), k = R.got.crystals || 0;
  if (R.doubled) return h('div', { class: 'panel ad-done center' }, `✓ Gains doublés (×${mul})`);
  if (c + k <= 0) return null;
  return h('div', { class: 'ad-panel' }, adButton('double', `Gains ×${mul}`, (b) => {
    const extra = { coins: c * (mul - 1), crystals: k * (mul - 1) };
    grant(extra);
    R.got.coins = c * mul; R.got.crystals = k * mul; R.doubled = true;
    flyRewards(b, extra); sfx.buy(); saveSoon();
    refresh();
  }, { hideWhenOut: true }));
}

// ---------- Cartes d'offres ----------
function offerCard(id, extra, onBought) {
  const P = product(id), have = owned(id);
  const perks = h('ul', { class: 'of-perks' }, ...P.perks.map((t) => h('li', null, t)));
  const buy = have ? h('div', { class: 'of-have' }, '✓ Acquis') : btn(`Acheter · ${P.price}`, 'gold big wide', async () => {
    const r = await acheter(id);
    if (r.ok) { sfx.chestOpen(3); toast(P.name, 'Merci ! Contenu ajouté à ton compte.', SVG.star, '#ffd23f'); if (onBought) onBought(); refresh(); }
  });
  return h('div', { class: 'panel of-card of-' + id }, h('div', { class: 'of-head' }, h('span', { class: 'of-ic' }, id === 'pass_vip' ? '👑' : '🎁'), h('div', null, h('b', null, P.name), h('small', null, P.type === 'permanent' ? 'Achat unique · à vie' : ''))), extra || null, perks, buy);
}
function packDetails() {
  const d = packDrone(), D = d && DRONE_BY_ID[d];
  return h('div', { class: 'muted small' }, D ? `Drone offert : ${D.name}. ` : '', 'Contenu fixe, sans hasard.');
}
export function offersBody() {
  const restore = btn('Restaurer mes achats', 'ghost wide', async () => {
    const r = await restaurerAchats();
    toast('Restauration', r.rendus.length ? `${r.rendus.length} achat(s) restauré(s).` : 'Aucun achat à restaurer sur ce compte.', SVG.star, '#38f2ff');
    refresh();
  });
  return [
    CONFIG.iap.real ? null : h('div', { class: 'of-test' }, CONFIG.iap.simulation ? 'Mode test : les achats sont simulés, aucun paiement réel.' : 'Bientôt disponible : les achats arriveront avec l’app sur l’App Store.'),
    offerCard('pass_vip', h('div', { class: 'muted small' }, `Vaisseau exclusif : ${SHIP_BY_ID[CONFIG.balance.vipShip].name}.`)),
    offerCard('pack_depart', packDetails()),
    h('p', { class: 'muted small center' }, 'Les coffres et la roue s’obtiennent uniquement avec la monnaie gagnée en jouant : aucun achat ne donne de contenu aléatoire.'),
    restore,
  ];
}
register('offers', {
  build() {
    // onglets Trésors : réutilisés via l'écran des coffres
    const tabs = h('div', { class: 'tabs secttabs' }, h('button', { class: 'tab', onclick: () => { sfx.ui(); go('chests', {}, false); } }, 'Coffres'), h('button', { class: 'tab', onclick: () => { sfx.ui(); go('wheel', {}, false); } }, 'Roue'), h('button', { class: 'tab on' }, 'Offres'));
    return h('div', null, h('div', { class: 'topbar' }, h('button', { class: 'iconbtn', html: SVG.back, onclick: () => { sfx.back(); go('hub', {}, false); } }), h('div', { class: 'title' }, 'Trésors'), curBar(['coins', 'crystals', 'gems'])), tabs,
      h('div', { class: 'scroll' }, ...offersBody()));
  },
  enter() { music.play('menu'); },
});

// ---------- Pack de départ : fenêtre proposée une seule fois, après le premier colosse ----------
export function offerPackPopup() {
  return new Promise((res) => {
    packPropose();
    let m;
    m = modal([h('div', { class: 'unl-new' }, 'OFFRE UNIQUE'), h('h2', { class: 'gold-t' }, 'Pack de départ'), h('p', { class: 'center muted small' }, 'Bravo pour ton premier colosse ! Une seule fois, ce pack t’est proposé :'),
      offerCard('pack_depart', packDetails(), () => m.close()), btn('Plus tard', 'ghost wide', () => m.close())], { dismiss: false, onClose: res });
  });
}
export { canShowAd };
