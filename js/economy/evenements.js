// Événements de saison (Noël astral…) : dates, jetons, paliers et récompenses EXCLUSIVES.
// Règle d'or : une récompense exclusive ne s'obtient QUE pendant son événement.
// Une fois l'événement fini, elle reste visible dans la « Collection des événements »
// (obtenue ou manquée). La revente éventuelle se règle dans CONFIG.events.vente (coupée par défaut).
//
// Ajouter un événement plus tard : copier le bloc de Noël ci-dessous, changer l'id, les dates,
// le jeton, les paliers et la récompense exclusive (une nouvelle peinture dans js/game/skins.js
// avec « exclusive: '<id de l'événement>' » et « skill: '<compétence>' »).
// Chaque récompense exclusive DOIT apporter une compétence de jeu unique (js/game/eventskills.js) :
// un vrai plus en partie, introuvable ailleurs, pas seulement un visuel.
import { S, saveSoon } from './save.js';
import { CONFIG } from '../config.js';
import { grant, grantSkin, skinOwned, pay, canPay } from './economy.js';
import { dayNumber } from '../engine/math.js';
import { logEvent } from '../stats.js';
import { shipSkins } from '../game/skins.js';
import { EVENT_SKILLS } from '../game/eventskills.js';

export const SEASON_EVENTS = [
  {
    id: 'noel2026', name: 'Noël astral', year: 2026, icon: '🎄', col: '#ff4f6e', col2: '#7dffb0',
    du: '2026-12-18', au: '2027-01-04',            // dates incluses (heure du téléphone)
    token: { name: 'flocons', one: 'flocon', icon: '❄️', col: '#bfefff' },
    desc: 'La Nuée a volé les cadeaux de la galaxie ! Des aliens cadeaux traversent tous les niveaux : abats-les avant qu’ils ne s’enfuient pour récupérer leurs flocons.',
    dailyGift: 20,                                   // cadeau sous le sapin : flocons offerts chaque jour de l'événement
    tiers: [
      { need: 15, r: { coins: 1500 } },
      { need: 35, r: { crystals: 25 } },
      { need: 60, r: { chest: 'prism' } },
      { need: 90, r: { gems: 20 } },
      { need: 130, r: { boost: { nova: 2, shield: 2, power: 2 } } },
      { need: 180, r: { chest: 'astral', crystals: 30 } },
      { need: 250, r: { skin: ['etincelle', 5] }, star: true },
      { need: 320, r: { gems: 40 } },
      { need: 400, r: { chest: 'astral', gems: 60 }, name: 'Hotte pleine' },
    ],
    // récompense(s) exclusive(s) : affichées dans la Collection, prix utilisés seulement si la vente est activée
    exclusive: [{ kind: 'skin', ship: 'etincelle', idx: 5, prix: { gems: 800, eur: '1,99 €', produit: 'noel2026_sucre_orge' } }],
  },
];
export const EVENT_BY_ID = Object.fromEntries(SEASON_EVENTS.map((e) => [e.id, e]));

// ---------- Dates ----------
const dateOf = (s, end) => { const [y, m, d] = s.split('-').map(Number); return end ? new Date(y, m - 1, d, 23, 59, 59) : new Date(y, m - 1, d); };
export const eventStart = (E) => dateOf(E.du);
export const eventEnd = (E) => dateOf(E.au, true);
// 'avenir' | 'actif' | 'fini'
export function eventStatus(E, now = new Date()) { return now < eventStart(E) ? 'avenir' : now > eventEnd(E) ? 'fini' : 'actif'; }
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const fmtDate = (d) => `${d.getDate()} ${MOIS[d.getMonth()]}`;
export const eventDates = (E) => `du ${fmtDate(eventStart(E))} au ${fmtDate(eventEnd(E))}`;
// « dans 3 j 4 h » / « 5 h 12 min »
export function untilText(ms) {
  ms = Math.max(0, ms);
  const h = Math.floor(ms / 3600000), j = Math.floor(h / 24);
  return j >= 1 ? `${j} j ${h % 24} h` : `${h} h ${Math.floor(ms / 60000) % 60} min`;
}

// ---------- Aperçu (tests) ----------
// Montre l'événement avant ses dates : neige, aliens cadeaux, flocons, paliers…
// mais RIEN n'est gardé et la récompense exclusive ne peut pas être gagnée.
// S'active depuis Réglages, ou en ouvrant le jeu avec « ?apercu=noel » à la fin de l'adresse.
let previewId = null;
const previewState = {};
export function setPreview(id) { previewId = id && EVENT_BY_ID[id] ? id : null; for (const k in previewState) delete previewState[k]; }
export const inPreview = () => !!previewId;
try {
  const q = new URLSearchParams(location.search).get('apercu');
  if (q) { const E = SEASON_EVENTS.find((e) => e.id === q || e.id.startsWith(q)); if (E) previewId = E.id; }
} catch (_) { /* hors navigateur */ }

// Événement en cours : { E, preview } ou null
export function activeEvent(now = new Date()) {
  const E = SEASON_EVENTS.find((e) => eventStatus(e, now) === 'actif');
  if (E) return { E, preview: false };
  if (previewId) return { E: EVENT_BY_ID[previewId], preview: true };
  return null;
}
// Prochain événement annoncé (compte à rebours quelques jours avant)
export function upcomingEvent(now = new Date()) {
  const lim = (CONFIG.events && CONFIG.events.annonceJours) || 14;
  for (const E of SEASON_EVENTS) {
    const ms = eventStart(E) - now;
    if (ms > 0 && ms < lim * 86400000) return { E, ms };
  }
  return null;
}

// ---------- Progression ----------
export function evState(E, preview = false) {
  if (preview) return (previewState[E.id] ||= { tok: 0, claimed: [], gift: -1 });
  if (!S.evt || typeof S.evt !== 'object') S.evt = {};
  const st = (S.evt[E.id] ||= { tok: 0, claimed: [], gift: -1 });
  if (!Array.isArray(st.claimed)) st.claimed = [];
  return st;
}
// jetons gagnés en partie (fin de niveau) ; renvoie le nombre ajouté
export function addTokens(n) {
  const A = activeEvent();
  n = Math.floor(n || 0);
  if (!A || n <= 0) return 0;
  const st = evState(A.E, A.preview);
  st.tok += n;
  if (!A.preview) saveSoon();
  return n;
}
export const tierReady = (A, i) => { const st = evState(A.E, A.preview); return st.tok >= A.E.tiers[i].need && !st.claimed.includes(i); };
export const dailyGiftReady = (A) => !!A.E.dailyGift && evState(A.E, A.preview).gift !== dayNumber();
// nombre de choses à récupérer (pastille sur l'accueil)
export function eventBadge(A = activeEvent()) {
  if (!A) return 0;
  let n = dailyGiftReady(A) ? 1 : 0;
  A.E.tiers.forEach((_, i) => { if (tierReady(A, i)) n++; });
  return n;
}
export function claimDailyGift(A) {
  if (!dailyGiftReady(A)) return 0;
  const st = evState(A.E, A.preview);
  st.gift = dayNumber(); st.tok += A.E.dailyGift;
  if (!A.preview) { saveSoon(); logEvent('evenement_cadeau', { evenement: A.E.id, flocons: st.tok }); }
  return A.E.dailyGift;
}
// Réclamer un palier. L'exclusivité est vérifiée ici : uniquement pendant les vraies dates, jamais en aperçu.
export function claimTier(A, i) {
  const T = A.E.tiers[i];
  if (!T || !tierReady(A, i)) return { ok: false, why: 'pas-pret' };
  if (A.preview) return { ok: false, why: 'apercu' };
  if (eventStatus(A.E) !== 'actif') return { ok: false, why: 'fini' };
  const st = evState(A.E);
  const { skin, ...rest } = T.r;
  if (skin) { grantSkin(skin[0], skin[1]); st.got = true; }
  grant(rest);
  st.claimed.push(i);
  saveSoon();
  logEvent('evenement_palier', { evenement: A.E.id, palier: i + 1, flocons: st.tok });
  return { ok: true, bundle: rest, skin };
}

// ---------- Collection (récompenses exclusives, passées et présentes) ----------
export function exclusiveInfo(x) {
  if (x.kind === 'skin') { const sk = shipSkins(x.ship)[x.idx] || {}; return { name: sk.name || 'Peinture', paint: sk.paint, accent: sk.accent, ship: x.ship, idx: x.idx, what: 'Peinture de vaisseau', skill: sk.skill ? EVENT_SKILLS[sk.skill] : null }; }
  return { name: x.name || 'Récompense', what: '' };
}
export function exclusiveOwned(x) { return x.kind === 'skin' ? skinOwned(x.ship, x.idx) : false; }
// Revente d'une récompense d'un événement TERMINÉ (seulement si CONFIG.events.vente.actif)
export const saleOn = () => !!(CONFIG.events && CONFIG.events.vente && CONFIG.events.vente.actif);
export function canBuyExclusive(E, x) { return saleOn() && eventStatus(E) === 'fini' && !exclusiveOwned(x) && !!(x.prix && x.prix.gems) && CONFIG.events.vente.gemmes; }
export function buyExclusiveGems(E, x) {
  if (!canBuyExclusive(E, x) || !canPay({ gems: x.prix.gems }) || !pay({ gems: x.prix.gems })) return false;
  if (x.kind === 'skin') grantSkin(x.ship, x.idx);
  logEvent('collection_achat', { evenement: E.id, prix: x.prix.gems });
  saveSoon();
  return true;
}
