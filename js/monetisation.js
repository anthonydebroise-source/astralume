// =====================================================================
//  MONÉTISATION — version SIMULÉE (aucune vraie pub, aucun vrai paiement).
//  • montrerPubRecompense(raison) : pub à récompense, toujours au choix du joueur ;
//  • acheter(produit) / restaurerAchats() : achats intégrés (plus tard : achats Apple) ;
//  • les produits payants ne donnent JAMAIS de contenu aléatoire (coffres et roue = monnaie du jeu).
//  Le jour du passage à l'app : remplacer adReelle() et achatReel()/restaurationReelle() (voir LISEZMOI_MONETISATION.md).
// =====================================================================
import { CONFIG, adLimit } from './config.js';
import { S, saveSoon, kvGet, kvSet } from './economy/save.js';
import { logEvent, EVENTS } from './stats.js';
import { unlockShip, unlockDrone, ownsDrone, emit } from './economy/economy.js';
import { DRONES } from './economy/data.js';
import { dayNumber } from './engine/math.js';

// ---------- État ----------
function mon() { if (!S.mon) S.mon = { owned: {}, ads: { day: -1, n: {} }, packOffered: false }; if (!S.mon.owned) S.mon.owned = {}; if (!S.mon.ads) S.mon.ads = { day: -1, n: {} }; return S.mon; }
function adsToday() { const a = mon().ads, d = dayNumber(); if (a.day !== d) { a.day = d; a.n = {}; } return a; }
export const owned = (id) => !!mon().owned[id];
export const isVip = () => owned('pass_vip');

// ---------- Pubs à récompense ----------
// combien de fois cet emplacement peut encore servir (par jour, ou par partie si « perGame »)
export function adsLeft(slot, game = null) {
  const L = adLimit(slot);
  if (L.perGame) return Math.max(0, L.perGame - ((game && game.adUses && game.adUses[slot]) || 0));
  return Math.max(0, (L.perDay ?? 1) - (adsToday().n[slot] || 0));
}
export const canShowAd = (slot, game = null) => adsLeft(slot, game) > 0;

// Affiche une pub à récompense. Renvoie une promesse : true = récompense à donner, false = annulée / indisponible.
// Le pass VIP donne la récompense tout de suite, sans vidéo.
export function montrerPubRecompense(raison, opts = {}) {
  if (!canShowAd(raison, opts.game)) return Promise.resolve(false);
  const fin = (ok) => {
    if (!ok) return false;
    if (opts.game) { opts.game.adUses = opts.game.adUses || {}; opts.game.adUses[raison] = (opts.game.adUses[raison] || 0) + 1; }
    else { const a = adsToday(); a.n[raison] = (a.n[raison] || 0) + 1; }
    saveSoon();
    logEvent(EVENTS.AD_WATCHED, { raison, vip: isVip(), simulee: !CONFIG.ads.real });
    return true;
  };
  if (isVip()) return Promise.resolve(fin(true));
  return (CONFIG.ads.real ? adReelle(raison) : adSimulee(raison)).then(fin);
}
// Pub simulée : écran plein « publicité » de quelques secondes, le joueur peut annuler (pas de récompense)
function adSimulee(raison) {
  return new Promise((resolve) => {
    const root = document.getElementById('ui') || document.body;
    const ov = document.createElement('div');
    ov.className = 'ad-sim';
    const secs = CONFIG.ads.simSeconds;
    ov.innerHTML = `<div class="ad-box"><small>PUBLICITÉ · simulation</small><b>Une vraie vidéo s'affichera ici dans l'app</b><em>${libelle(raison)}</em><div class="ad-bar"><i></i></div><button class="btn ghost small">Annuler</button></div>`;
    root.append(ov);
    const bar = ov.querySelector('.ad-bar i'), t0 = performance.now();
    let done = false;
    const close = (ok) => { if (done) return; done = true; ov.remove(); resolve(ok); };
    ov.querySelector('button').addEventListener('click', () => close(false));
    const tick = () => { if (done) return; const k = Math.min(1, (performance.now() - t0) / (secs * 1000)); bar.style.width = (k * 100) + '%'; if (k >= 1) close(true); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
}
// Vraie pub (AdMob) : à brancher dans l'app. Doit renvoyer une promesse true si la vidéo a été vue en entier.
function adReelle(raison) {
  // Exemple futur : return AdMob.showRewardVideoAd().then(() => true).catch(() => false);
  console.warn('Pubs réelles pas encore branchées : simulation', raison);
  return adSimulee(raison);
}
export function libelle(raison) {
  return { double: 'Récompense : gains du niveau ×' + CONFIG.balance.doubleMul, continue: 'Récompense : continuer la partie', chest: 'Récompense : coffre gratuit', wheel: 'Récompense : tour de roue bonus' }[raison] || 'Récompense';
}

// ---------- Achats intégrés ----------
export const product = (id) => CONFIG.products[id];
// Achat : renvoie une promesse { ok, deja, annule }
export async function acheter(id) {
  const P = product(id);
  if (!P) return { ok: false };
  const bientot = !CONFIG.iap.real && !CONFIG.iap.simulation;
  logEvent(EVENTS.PURCHASE_CLICK, { produit: id, prix: P.price, bientot });
  if (owned(id)) return { ok: true, deja: true };
  // pas encore de vrais achats : on mesure seulement l'intérêt (clic) et on prévient le joueur
  if (bientot) { await bientotDisponible(P); return { ok: false, bientot: true }; }
  const ok = CONFIG.iap.real ? await achatReel(P) : await achatSimule(P);
  if (!ok) return { ok: false, annule: true };
  memoriserAchat(id);
  accorder(id);
  logEvent(EVENTS.PURCHASE_SUCCESS, { produit: id, prix: P.price, simule: !CONFIG.iap.real });
  return { ok: true };
}
// Restaurer : redonne tous les produits permanents déjà payés (obligatoire sur l'App Store)
export async function restaurerAchats() {
  const list = CONFIG.iap.real ? await restaurationReelle() : kvGet('boutique.simulee', []);
  const rendus = [];
  for (const id of list) if (product(id) && !owned(id)) { accorder(id); rendus.push(id); }
  return { ok: true, rendus, total: list.length };
}
// Achats pas encore ouverts (version web de test) : simple fenêtre d'information, rien n'est donné
function bientotDisponible(P) {
  return new Promise((resolve) => {
    const root = document.getElementById('ui') || document.body;
    const ov = document.createElement('div');
    ov.className = 'ad-sim';
    ov.innerHTML = `<div class="ad-box"><small>BIENTÔT DISPONIBLE</small><b>${P.name} — ${P.price}</b><em>Les achats arriveront avec l'app sur l'App Store. Merci pour ton intérêt : il nous aide à préparer la suite !</em><div class="ad-row"><button class="btn gold small">Compris</button></div></div>`;
    root.append(ov);
    ov.addEventListener('click', (e) => { if (!e.target.closest('button')) return; ov.remove(); resolve(); });
  });
}
// Achat simulé : fenêtre de confirmation (aucun paiement)
function achatSimule(P) {
  return new Promise((resolve) => {
    const root = document.getElementById('ui') || document.body;
    const ov = document.createElement('div');
    ov.className = 'ad-sim';
    ov.innerHTML = `<div class="ad-box"><small>ACHAT · simulation</small><b>${P.name} — ${P.price}</b><em>Mode test : aucun paiement réel. Dans l'app, la fenêtre d'achat Apple s'ouvrira ici.</em><div class="ad-row"><button class="btn ghost small" data-k="0">Annuler</button><button class="btn gold small" data-k="1">Confirmer l'achat</button></div></div>`;
    root.append(ov);
    ov.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; ov.remove(); resolve(b.dataset.k === '1'); });
  });
}
// boutique simulée : se souvient des achats en dehors de la sauvegarde (comme un compte Apple)
function memoriserAchat(id) { if (CONFIG.iap.real) return; const l = kvGet('boutique.simulee', []); if (!l.includes(id)) { l.push(id); kvSet('boutique.simulee', l); } }
// Vrais achats Apple : à brancher dans l'app (extension d'achats intégrés)
async function achatReel(P) { console.warn('Achats réels pas encore branchés : simulation', P.id); return achatSimule(P); }
async function restaurationReelle() { console.warn('Restauration réelle pas encore branchée'); return kvGet('boutique.simulee', []); }

// ---------- Contenu des produits (fixe, jamais aléatoire) ----------
export function packDrone() {
  const pref = CONFIG.balance.packDrone;
  if (!ownsDrone(pref)) return pref;
  const d = DRONES.find((x) => !ownsDrone(x.id));
  return d ? d.id : null;
}
function accorder(id) {
  const m = mon();
  m.owned[id] = true;
  if (id === 'pass_vip') unlockShip(CONFIG.balance.vipShip, true);
  if (id === 'pack_depart') {
    const d = packDrone(); if (d) unlockDrone(d, true);
    const e = S.ships.etincelle; if (e) { e.skins = e.skins || []; if (!e.skins.includes(4)) e.skins.push(4); }
    for (const [k, n] of Object.entries(CONFIG.balance.packBoosts)) S.boosts[k] = (S.boosts[k] || 0) + n;
    m.packOffered = true;
  }
  saveSoon();
  emit('purchase', { id });
}

// ---------- Pack de départ : proposé une seule fois, après le premier colosse ----------
export function packAProposer() {
  const m = mon();
  return CONFIG.balance.packAfterBoss && !m.packOffered && !owned('pack_depart') && (S.stats.bosses || 0) >= 1;
}
export function packPropose() { mon().packOffered = true; saveSoon(); }
