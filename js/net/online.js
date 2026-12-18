// =====================================================================
//  EN LIGNE (Supabase) — classement, parrainage, statistiques anonymes.
//  Tout est coupé tant que CONFIG.online.url et CONFIG.online.cle sont vides.
//  Mise en place pas à pas : docs/serveur/GUIDE_EN_LIGNE.md
//
//  Données envoyées : un numéro de joueur tiré au hasard, le nom de pilote choisi dans le jeu,
//  les scores, et des événements de jeu (niveau commencé/réussi/raté…). Rien de personnel.
//  Le joueur peut couper les statistiques dans Réglages.
// =====================================================================
import { CONFIG, PLATFORM } from '../config.js';
import { S, saveSoon } from '../economy/save.js';
import { grant } from '../economy/economy.js';
import { setStatsProvider, statsLog, logEvent } from '../stats.js';
import { adressePublique } from '../platform.js';

// nom de pilote jamais choisi par le joueur (« Pilote123 » tiré au hasard)
export const nomParDefaut = () => !S.pseudo || /^Pilote\d{3}$/.test(S.pseudo);
export const enLigne = () => !!(CONFIG.online && CONFIG.online.url && CONFIG.online.cle);

function uuid() {
  if (globalThis.crypto && crypto.randomUUID) return crypto.randomUUID();
  const b = new Uint8Array(16); (globalThis.crypto || { getRandomValues: (a) => a.map(() => Math.floor(Math.random() * 256)) }).getRandomValues(b);
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const x = [...b].map((v) => v.toString(16).padStart(2, '0')).join('');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}
// Fiche « en ligne » du joueur, gardée dans la sauvegarde
export function moi() {
  if (!S.online || typeof S.online !== 'object') S.online = {};
  const o = S.online;
  if (!o.id) { o.id = uuid(); saveSoon(); }
  // nom de pilote par défaut (le même que celui proposé en multijoueur)
  if (!S.pseudo) { S.pseudo = 'Pilote' + (100 + (parseInt(o.id.slice(0, 4), 16) % 900)); saveSoon(); }
  return o;
}

// Appel d'une fonction du serveur (voir docs/serveur/supabase.sql)
async function rpc(fn, args, opts = {}) {
  if (!enLigne()) throw new Error('hors-ligne');
  const key = CONFIG.online.cle;
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const tm = ctl ? setTimeout(() => ctl.abort(), opts.timeout || 9000) : 0;
  try {
    // l'adresse peut être donnée avec ou sans « /rest/v1 » à la fin
    const base = CONFIG.online.url.trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
    const r = await fetch(base + '/rest/v1/rpc/' + fn, {
      method: 'POST', keepalive: !!opts.keepalive, signal: ctl ? ctl.signal : undefined,
      // nouvelle clé « publishable » (sb_publishable_…) : seulement dans apikey ; ancienne clé « anon » (eyJ…) : aussi en Bearer
      headers: Object.assign({ apikey: key, 'Content-Type': 'application/json' }, key.startsWith('eyJ') ? { Authorization: 'Bearer ' + key } : {}),
      body: JSON.stringify(args),
    });
    if (!r.ok) throw new Error('serveur ' + r.status);
    const t = await r.text();
    try { return t ? JSON.parse(t) : null; } catch (_) { return t; }
  } finally { if (tm) clearTimeout(tm); }
}

// Présentation au serveur (une fois par lancement, ou après un changement de nom)
let hello = null;
export function bonjour(force = false) {
  if (!enLigne()) return Promise.resolve(null);
  if (force) hello = null;
  if (!hello) {
    hello = rpc('bonjour', { p_id: moi().id, p_pseudo: S.pseudo || 'Pilote', p_plateforme: PLATFORM, p_version: CONFIG.appVersion })
      .then((code) => { if (typeof code === 'string' && code) { moi().code = code; saveSoon(); } return code; })
      .catch(() => { hello = null; return null; });
  }
  return hello;
}

// ---------- Classement ----------
// Tableaux : 'progression' (niveau atteint), 'survie-2' (Survie depuis la v2 de la difficulté ; 'survie' = ancienne), 'ruee', 'defi-<jour>', '<id d'événement>' (flocons)
export async function envoyerScore(tableau, score) {
  if (!enLigne() || !(score > 0)) return;
  try {
    await bonjour();
    // progression : le serveur la vérifie avec les niveaux gagnés notés dans le journal → on envoie le journal d'abord
    if (tableau === 'progression') for (let i = 0; i < 4 && file.length; i++) await vider();
    await rpc('envoyer_score', { p_id: moi().id, p_tableau: tableau, p_score: Math.floor(score) });
  } catch (_) { /* hors connexion : tant pis */ }
}
export async function meilleurs(tableau, n = 50) {
  await bonjour();
  const rows = await rpc('meilleurs_scores', { p_tableau: tableau, p_nombre: n, p_id: moi().id });
  return Array.isArray(rows) ? rows : [];
}
export async function monRang(tableau) {
  const rows = await rpc('mon_rang', { p_tableau: tableau, p_id: moi().id });
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}

// ---------- Parrainage ----------
const P = () => CONFIG.parrainage || { filleul: { gems: 30, chest: 'prism' }, parrain: { gems: 25, chest: 'astral' }, max: 10 };
export const codeOk = (c) => /^[A-HJ-NP-Z2-9]{6}$/.test(String(c || '').trim().toUpperCase());
export function lienParrainage() {
  const c = moi().code;
  return adressePublique() + (c ? (adressePublique().includes('?') ? '&' : '?') + 'parrain=' + c : '');
}
// Code reçu par un lien « ?parrain=XXXXXX » : gardé jusqu'à ce qu'il soit traité
function codeDuLien() {
  try { const c = new URLSearchParams(location.search).get('parrain'); return codeOk(c) ? c.trim().toUpperCase() : null; } catch (_) { return null; }
}
// Le code est vérifié par le serveur. Le cadeau de bienvenue n'est donné qu'une fois par sauvegarde.
export async function utiliserCode(code) {
  const o = moi();
  code = String(code || '').trim().toUpperCase();
  if (!codeOk(code)) return { ok: false, msg: 'Ce code ne ressemble pas à un code de parrainage (6 caractères).' };
  if (o.parrainDe) return { ok: false, msg: 'Tu as déjà utilisé un code de parrainage.' };
  if (o.code && code === o.code) return { ok: false, msg: 'C’est ton propre code : envoie-le plutôt à tes amis !' };
  // sans serveur, impossible de vérifier le code : pas de cadeau
  if (!enLigne()) return { ok: false, msg: 'Le parrainage sera bientôt disponible.' };
  let r = null;
  try { await bonjour(); r = await rpc('parrainer', { p_id: o.id, p_code: code }); } catch (_) { return { ok: false, msg: 'Pas de connexion au serveur : réessaie plus tard.' }; }
  if (r === 'inconnu') return { ok: false, msg: 'Code inconnu : vérifie les 6 caractères.' };
  if (r === 'soi-meme') return { ok: false, msg: 'C’est ton propre code !' };
  if (r === 'deja') { o.parrainDe = code; saveSoon(); return { ok: false, msg: 'Tu as déjà un parrain.' }; }
  o.parrainDe = code;
  if (!o.bienvenue) { o.bienvenue = true; grant(P().filleul); }
  saveSoon();
  logEvent('parrainage', { role: 'filleul' });
  return { ok: true, cadeau: P().filleul };
}
// Au lancement : un code arrivé par lien ?
export async function codeEnAttente() {
  const c = codeDuLien(), o = moi();
  if (!c || !enLigne() || o.parrainDe || o.lienVu === c) return null;
  o.lienVu = c; saveSoon();
  return utiliserCode(c);
}
// Parrain : de nouveaux amis ont rejoint ? (récompense par ami, jusqu'à P().max)
let lastCheck = 0;
export async function nouveauxFilleuls() {
  if (!enLigne() || Date.now() - lastCheck < 5 * 60000) return null;
  lastCheck = Date.now();
  try {
    const n = await rpc('nb_filleuls', { p_id: moi().id });
    const o = moi(), deja = o.recompenses || 0, k = Math.min(Number(n) || 0, P().max) - deja;
    o.filleuls = Number(n) || 0; saveSoon();
    if (k <= 0) return null;
    const gift = {};
    for (const key in P().parrain) gift[key] = key === 'chest' ? Array(k).fill(P().parrain.chest) : P().parrain[key] * k;
    grant(gift);
    o.recompenses = deja + k; saveSoon();
    logEvent('parrainage', { role: 'parrain', amis: o.filleuls });
    return { n: k, gift };
  } catch (_) { return null; }
}

// ---------- Statistiques anonymes ----------
const file = [];
let timer = 0;
const fournisseur = {
  send(ev) {
    if (S.settings && S.settings.stats === false) return;
    file.push({ nom: ev.name, donnees: ev.data, plateforme: ev.platform, version: CONFIG.appVersion, t: ev.t });
    if (file.length > 300) file.splice(0, file.length - 300);
    if (file.length >= 20) vider();
    else if (!timer) timer = setTimeout(vider, 20000);
  },
};
export async function vider(keepalive = false) {
  if (timer) { clearTimeout(timer); timer = 0; }
  if (!file.length || !enLigne()) return;
  const lot = file.splice(0, 50);
  try { await rpc('journal', { p_id: moi().id, p_evenements: lot }, { keepalive }); }
  catch (_) { if (!keepalive) file.unshift(...lot); }
  if (file.length && !timer) timer = setTimeout(vider, 20000);
}

// Démarrage : présentation, statistiques, parrainage
export function initEnLigne() {
  moi();
  if (!enLigne()) return;
  setStatsProvider(fournisseur);
  for (const ev of statsLog()) fournisseur.send(ev); // événements déjà notés depuis le lancement
  const days = Math.floor((Date.now() - (S.created || Date.now())) / 86400000);
  logEvent('session', { niveau_max: S.maxLevel, pilote: S.pilot.lvl, jours: days, ecran: `${screen.width}x${screen.height}` });
  bonjour();
  try { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') vider(true); }); } catch (_) { /* */ }
}
