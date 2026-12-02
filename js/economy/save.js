// =====================================================================
//  SAUVEGARDE — le SEUL fichier du jeu qui lit ou écrit le stockage.
//  • numéro de version + migrations : une mise à jour ne fait jamais perdre la progression ;
//  • copie de secours + vérification : une sauvegarde abîmée est remplacée par la dernière bonne ;
//  • couche de stockage interchangeable : navigateur aujourd'hui, Capacitor Preferences demain.
// =====================================================================
import { surPause } from '../platform.js';
import { NATIVE } from '../config.js'; // sert à la ligne « STORE » ci-dessous, le jour du passage à l'app

// ---------- Clés de stockage ----------
const KEY = 'astralume.save.v1';          // sauvegarde principale (nom historique conservé)
const BACKUP = 'astralume.save.backup';   // copie de secours (dernière sauvegarde valide)
const BROKEN = 'astralume.save.broken';   // sauvegarde abîmée mise de côté (pour dépannage)
const KV = 'astralume.kv.';               // petites données annexes (ex. boutique simulée)

// ---------- Couche de stockage ----------
// Toutes les couches offrent : init() (asynchrone, au démarrage), get(clé), set(clé, texte), remove(clé).
// get/set sont synchrones pour le jeu : la couche Capacitor garde une copie en mémoire et écrit en arrière-plan.
const webStorage = {
  name: 'navigateur',
  async init() {},
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, // stockage plein ou privé
  remove(k) { try { localStorage.removeItem(k); } catch (e) { /* ignoré */ } },
};
// Capacitor Preferences (app iOS) — nécessite l'extension @capacitor/preferences.
export function capacitorStorage() {
  const P = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Preferences;
  const mem = new Map();
  return {
    name: 'Capacitor Preferences',
    async init() {
      const pr = P();
      if (!pr) throw new Error('Extension Preferences absente');
      const { keys } = await pr.keys();
      for (const k of keys) { const r = await pr.get({ key: k }); if (r && r.value != null) mem.set(k, r.value); }
      // première ouverture après le passage à l'app : on reprend la sauvegarde du navigateur si elle existe
      if (!mem.has(KEY)) for (const k of [KEY, BACKUP]) { const v = webStorage.get(k); if (v) { mem.set(k, v); await pr.set({ key: k, value: v }); } }
    },
    get(k) { return mem.has(k) ? mem.get(k) : null; },
    set(k, v) { mem.set(k, v); const pr = P(); if (pr) pr.set({ key: k, value: v }).catch(() => {}); return true; },
    remove(k) { mem.delete(k); const pr = P(); if (pr) pr.remove({ key: k }).catch(() => {}); },
  };
}
// ---------- Compte Claude (page publiée sur claude.ai) ----------
// Le stockage du navigateur d'une page publiée peut être vidé (selon l'appareil, d'une mise à jour à l'autre).
// Ici, la sauvegarde est AUSSI gardée sur le serveur, dans l'espace privé du joueur : data/users/<son id>/<clé>.
// Personne d'autre ne peut la lire, pas même le propriétaire de la page. Elle survit aux mises à jour.
// Le jeu lit et écrit toujours en mémoire (synchrone) ; l'envoi au serveur se fait en arrière-plan, regroupé.
const savedAtOf = (raw) => { try { const o = JSON.parse(raw); return (o && (o.savedAt || 0)) || 0; } catch (e) { return -1; } };
const progressOf = (raw) => { try { const o = JSON.parse(raw); return (o.maxLevel || 0) * 1e6 + ((o.stats && o.stats.stars) || 0); } catch (e) { return -1; } };
// la copie la plus récente gagne (à défaut de date : la plus avancée)
function newest(a, b) {
  if (a == null) return b; if (b == null) return a;
  const ta = savedAtOf(a), tb = savedAtOf(b);
  if (ta > 0 || tb > 0) return tb > ta ? b : a;
  return progressOf(b) > progressOf(a) ? b : a;
}
function withTimeout(p, ms) { return Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]); }
export function cloudStorage() {
  const mem = new Map(), dirty = new Map(), busy = new Set();
  let col = null, off = false, pause = 0, timer = 0;
  const docId = (k) => k.replace(/[^A-Za-z0-9_.~:@+-]/g, '_');
  async function push(k) { // un seul envoi à la fois par document ; on envoie toujours la dernière valeur
    if (!col || off || busy.has(k) || !dirty.has(k)) return;
    const v = dirty.get(k); dirty.delete(k); busy.add(k);
    try { if (v === null) await col.doc(docId(k)).delete(); else await col.doc(docId(k)).set({ v, at: Date.now() }); cloudInfo.ok = true; cloudInfo.last = Date.now(); }
    catch (e) {
      const c = e && e.code;
      if (c === 'invalid_argument' || c === 'not_granted' || c === 'revoked' || c === 'capability_disabled' || c === 'capability_removed' || c === 'quota_exceeded') { off = true; cloudInfo.ok = false; console.warn('Sauvegarde du compte indisponible :', c); }
      else { if (!dirty.has(k)) dirty.set(k, v); pause = Date.now() + (c === 'resource_exhausted' ? 15000 : 4000 + Math.random() * 2000); }
    }
    busy.delete(k);
    if (dirty.has(k)) schedule(2000);
  }
  function flush() { timer = 0; if (Date.now() < pause) { schedule(pause - Date.now()); return; } for (const k of [...dirty.keys()]) push(k); }
  function schedule(ms = 2500) { if (!timer) timer = setTimeout(flush, ms); }
  return {
    name: 'compte Claude',
    async init() {
      // copie locale d'abord (au cas où le serveur ne répond pas)
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('astralume.')) mem.set(k, localStorage.getItem(k)); } } catch (e) { /* stockage local bloqué */ }
      const C = typeof window !== 'undefined' && window.claude && typeof window.claude.use === 'function' ? window.claude : null;
      if (!C) throw new Error('hors de claude.ai');
      const [db, user] = await withTimeout(Promise.all([C.use('db'), C.use('user')]), 8000) || [];
      const uid = user ? await withTimeout(user.id(), 4000) : null;
      if (!db || !uid) throw new Error('stockage du compte non accordé');
      col = db.collection('data/users/' + uid);
      const snap = await withTimeout(col.get(), 8000);
      if (!snap) throw new Error('serveur injoignable');
      const remote = new Map();
      for (const d of snap.docs) { const b = d.data(); if (b && typeof b.v === 'string') remote.set(d.id, b.v); }
      // fusion : la sauvegarde la plus récente gagne ; les petites données du serveur complètent la copie locale
      for (const k of new Set([...mem.keys(), ...[...remote.keys()]])) {
        const id = docId(k), r = remote.get(id), l = mem.get(k);
        const best = k === KEY || k === BACKUP ? newest(l, r) : l != null ? l : r;
        if (best != null) { mem.set(k, best); try { localStorage.setItem(k, best); } catch (e) { /* ignoré */ } }
        if (best != null && best !== r) dirty.set(k, best); // le serveur n'a pas la dernière version : on l'envoie
      }
      cloudInfo.ok = true; cloudInfo.found = remote.has(docId(KEY));
      if (dirty.size) schedule(1500);
      surPause(() => { if (timer) { clearTimeout(timer); timer = 0; } flush(); }); // arrière-plan : envoi immédiat
    },
    get(k) { return mem.has(k) ? mem.get(k) : null; },
    set(k, v) { mem.set(k, v); try { localStorage.setItem(k, v); } catch (e) { /* ignoré */ } if (!off) { dirty.set(k, v); schedule(); } return true; },
    remove(k) { mem.delete(k); try { localStorage.removeItem(k); } catch (e) { /* ignoré */ } if (!off) { dirty.set(k, null); schedule(); } },
  };
}
export const cloudInfo = { ok: false, found: false, last: 0 };

// ▼▼▼ LA LIGNE À CHANGER pour passer à l'app : « let STORE = NATIVE ? capacitorStorage() : webStorage; » ▼▼▼
// Sur claude.ai : sauvegarde sur le compte du joueur (repli automatique sur le navigateur ailleurs).
let STORE = NATIVE ? webStorage : cloudStorage();
// ▲▲▲
export async function initStorage() {
  try { await STORE.init(); } catch (e) { if (STORE !== webStorage) console.info('Sauvegarde sur cet appareil :', e.message); STORE = webStorage; }
}
export const storageName = () => STORE.name;

// petites données annexes (texte JSON) — même stockage que la sauvegarde
export function kvGet(name, def = null) { try { const r = STORE.get(KV + name); return r == null ? def : JSON.parse(r); } catch (e) { return def; } }
export function kvSet(name, v) { STORE.set(KV + name, JSON.stringify(v)); }

// ---------- Version et migrations ----------
// Pour changer le format : augmenter SAVE_VERSION et ajouter la migration correspondante (jamais en retirer).
export const SAVE_VERSION = 4;
const MIGRATIONS = {
  // v2 : contrôle « relatif » par défaut (le vaisseau reste sous le doigt)
  2: (S) => { if (!S.mig2) { S.settings.control = 'relative'; S.settings.offset = 1; } delete S.mig2; },
  // v3 : un drone d'escorte offert et équipé
  3: (S) => {
    if (!S.mig3) {
      if (!S.drones.sentinelle) S.drones.sentinelle = { own: 1, lvl: 1, m: 0 };
      if (!S.slots.includes('sentinelle')) { const i = S.slots[0] ? (S.slots[1] ? -1 : 1) : 0; if (i >= 0) S.slots[i] = 'sentinelle'; }
    }
    delete S.mig3;
  },
  // v4 : format versionné + données de monétisation (rien à convertir, les valeurs par défaut suffisent)
  4: (S) => { if (!S.mon) S.mon = { owned: {}, ads: { day: -1, n: {} }, packOffered: false }; },
};
function migrate(S) {
  let v = Number.isFinite(S.v) ? S.v : 1;
  if (v > SAVE_VERSION) { console.warn('Sauvegarde plus récente que le jeu : conservée telle quelle'); return; }
  while (v < SAVE_VERSION) { v++; try { if (MIGRATIONS[v]) MIGRATIONS[v](S); } catch (e) { console.error('Migration ' + v, e); } S.v = v; }
}

// ---------- Valeurs par défaut ----------
export function defaults() {
  return {
    v: SAVE_VERSION,
    created: Date.now(),
    cur: { coins: 150, crystals: 10, gems: 0, parts: 0 },
    pilot: { lvl: 1, xp: 0 },
    maxLevel: 1,
    lv: {},                 // niveau -> [étoiles normal, difficile, cauchemar]
    ship: 'etincelle',
    ships: { etincelle: { own: 1, pw: 0, rt: 0, sp: 0, m: { dmg: 0, rate: 0, spec: 0 }, aw: 0 } },
    drones: { sentinelle: { own: 1, lvl: 1, m: 0 } }, // id -> { own:1, lvl:1, m:0 }
    slots: ['sentinelle', null],
    shards: {},             // éclats d'étoile par vaisseau
    up: { hull: 0, shield: 0, magnet: 0, fortune: 0, nova: 0, arsenal: 0, luck: 0, crit: 0, charge: 0, slot2: 0 },
    gacha: { r: 0, e: 0, l: 0 },
    wheel: { day: -1, free: 1, paid: 0 },
    daily: { last: -1, streak: 0, week: 0, pending: false, best: 0 },
    missions: { day: -1, list: [], bonus: false },
    ach: {},
    stats: {
      kills: 0, bosses: 0, coins: 0, crystals: 0, gems: 0, parts: 0, levels: 0, hard: 0, night: 0,
      constel: 0, perfects: 0, salvage: 0, novas: 0, chests: 0, legend: 0, spins: 0, nohit: 0,
      specials: 0, time: 0, deaths: 0, elites: 0, stars: 0,
    },
    starsClaimed: 0,
    freeChests: [],
    achN: {},
    boosts: { nova: 0, shield: 0, power: 0 },
    settings: {
      master: { on: true, vol: 0.9 }, music: { on: true, vol: 0.7 }, sfx: { on: true, vol: 0.85 },
      control: 'relative', offset: 1, quality: 'auto', shake: true, hitbox: true,
    },
    seenIntro: false,
    lastDiff: 0,
    pseudo: '',             // nom affiché en multijoueur
    duel: { w: 0, l: 0, sent: 0 },
    mon: { owned: {}, ads: { day: -1, n: {} }, packOffered: false }, // achats et pubs (module monétisation)
  };
}

function merge(def, obj) {
  if (obj === null || typeof obj !== 'object' || Array.isArray(def)) return obj === undefined ? def : obj;
  const out = { ...def };
  for (const k of Object.keys(obj)) {
    const dv = def[k], ov = obj[k];
    if (dv && typeof dv === 'object' && !Array.isArray(dv) && ov && typeof ov === 'object' && !Array.isArray(ov)) out[k] = merge(dv, ov);
    else out[k] = ov;
  }
  return out;
}

export let S = defaults();
// d'où vient la sauvegarde chargée : 'principale', 'secours' (copie de secours), 'neuve' (première partie), 'réinitialisée' (tout était abîmé)
export const saveInfo = { source: 'neuve', version: SAVE_VERSION };

// ---------- Vérification ----------
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
function parseSave(raw) {
  if (!raw) return null;
  try { const o = JSON.parse(raw); return isObj(o) && isObj(o.cur) && isObj(o.ships) && Number.isFinite(o.maxLevel) ? o : null; } catch (e) { return null; }
}
const num = (v, d = 0, lo = 0, hi = 1e12) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
function sanitize(S) {
  const D = defaults();
  for (const k of Object.keys(D.cur)) S.cur[k] = Math.floor(num(S.cur[k]));
  S.maxLevel = Math.floor(num(S.maxLevel, 1, 1, 320));
  S.pilot.lvl = Math.floor(num(S.pilot.lvl, 1, 1, 999)); S.pilot.xp = num(S.pilot.xp);
  if (!isObj(S.lv)) S.lv = {};
  if (!Array.isArray(S.slots)) S.slots = D.slots;
  if (!Array.isArray(S.freeChests)) S.freeChests = [];
  if (!S.ships.etincelle) S.ships.etincelle = D.ships.etincelle;
  for (const id in S.ships) { const sh = S.ships[id]; if (!isObj(sh)) { delete S.ships[id]; continue; } sh.m = merge({ dmg: 0, rate: 0, spec: 0 }, sh.m || {}); }
  if (!S.ships[S.ship] || !S.ships[S.ship].own) S.ship = 'etincelle';
}

// ---------- Chargement ----------
export function load() {
  const raw = STORE.get(KEY);
  let data = parseSave(raw), source = 'principale';
  if (!data) {
    if (raw) STORE.set(BROKEN, raw);              // on garde la sauvegarde abîmée de côté
    data = parseSave(STORE.get(BACKUP));
    source = data ? 'secours' : raw ? 'réinitialisée' : 'neuve';
  }
  S = data ? merge(defaults(), data) : defaults();
  sanitize(S);
  migrate(S);
  saveInfo.source = source; saveInfo.version = S.v;
  if (source === 'secours' || source === 'principale') writeBackup();  // la version chargée devient la copie de secours
  if (source !== 'principale') save();
  return S;
}

// ---------- Écriture ----------
let pending = 0, lastBackup = 0;
function writeBackup() { lastBackup = Date.now(); STORE.set(BACKUP, JSON.stringify(S)); }
export function save() {
  if (pending) { clearTimeout(pending); pending = 0; }
  S.savedAt = Date.now(); // sert à garder la copie la plus récente (appareil / compte)
  const txt = JSON.stringify(S);
  STORE.set(KEY, txt);
  if (Date.now() - lastBackup > 120000) writeBackup(); // copie de secours rafraîchie toutes les 2 minutes au plus
}
export function saveSoon() {
  if (pending) return;
  pending = setTimeout(save, 350);
}
export function resetSave() {
  S = defaults();
  save(); writeBackup();
  location.reload();
}
export function exportSave() { return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
// restaure une sauvegarde exportée (code texte) ; renvoie true si elle est valide
export function importSave(code) {
  let o = null;
  try { o = parseSave(decodeURIComponent(escape(atob(String(code).trim())))); } catch (e) { o = null; }
  if (!o) return false;
  STORE.set(KEY, JSON.stringify(o)); load();
  return true;
}

// sauvegarde immédiate (et copie de secours) quand on quitte ou met le jeu en arrière-plan
surPause(() => { save(); writeBackup(); }); // arrière-plan (web ou app) : sauvegarde + copie de secours
