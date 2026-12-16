// =====================================================================
//  STATISTIQUES — version simulée : chaque événement est écrit dans la console.
//  Plus tard : brancher GameAnalytics avec setStatsProvider() (rien d'autre à changer dans le jeu).
// =====================================================================
import { CONFIG, PLATFORM } from './config.js';
import { kvGet, kvSet } from './economy/save.js';

export const EVENTS = {
  FIRST_OPEN: 'premiere_ouverture',
  LEVEL_START: 'niveau_debut',
  LEVEL_COMPLETE: 'niveau_fin',
  LEVEL_FAIL: 'niveau_echec',
  BOSS_DEFEATED: 'boss_vaincu',
  AD_WATCHED: 'pub_regardee',
  PURCHASE_CLICK: 'achat_clic',
  PURCHASE_SUCCESS: 'achat_reussi',
  LEVEL_QUIT: 'niveau_abandon',          // le joueur quitte un niveau depuis la pause
  LEVEL_HIDDEN: 'niveau_cache',          // l'app passe en arrière-plan pendant un niveau (appel, verrouillage, autre app)
  JS_ERROR: 'erreur_js',                 // plantage du code (message court, fichier, ligne)
  INSTALL_HINT: 'conseil_installation',  // iPhone dans Safari : conseil d'installer l'app (choix du joueur)
};

const recent = [];      // les 200 derniers événements (consultables pour le dépannage)
let provider = null;    // service d'analyse branché plus tard : { send(evenement) }

// Enregistre un événement : nom (voir EVENTS) + détails (numéro de niveau, raison de la pub…)
export function logEvent(name, data = {}) {
  const ev = { name, data, t: Date.now(), platform: PLATFORM };
  recent.push(ev); if (recent.length > 200) recent.shift();
  if (CONFIG.stats.console) console.log('%c[Stats] ' + name, 'color:#38f2ff;font-weight:bold', data);
  if (provider) { try { provider.send(ev); } catch (e) { console.warn('Statistiques : envoi impossible', e); } }
}
export function setStatsProvider(p) { provider = p; }

// ---------- Plantages ----------
// Erreurs JavaScript (message court, fichier, ligne) : au plus 5 différentes par session, jamais deux fois la même
const vues = new Set();
function noter(msg, fichier, ligne, ou) {
  msg = String(msg || '').slice(0, 160);
  if (!msg || /^Script error\.?$/i.test(msg)) return;
  fichier = String(fichier || '').split(/[?#]/)[0].split('/').pop().slice(0, 40);
  const k = msg + '|' + fichier + '|' + ligne;
  if (vues.has(k) || vues.size >= 5) return;
  vues.add(k);
  logEvent(EVENTS.JS_ERROR, { msg, fichier: fichier || undefined, ligne: ligne || undefined, ou: ou || undefined });
}
// position (fichier, ligne) tirée de la pile d'appels
function lieu(err) { const m = String((err && err.stack) || '').match(/([\w.-]+\.js):(\d+)/); return m ? [m[1], +m[2]] : ['', 0]; }
// erreur rattrapée par le jeu (boucle d'affichage…) : notée quand même
export function noteErreur(err, ou) { const [f, l] = lieu(err); noter((err && err.message) || err, f, l, ou); }
export function initErreurs() {
  if (typeof window === 'undefined') return;
  window.addEventListener('error', (e) => noter(e.message || (e.error && e.error.message), e.filename, e.lineno));
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    if (r && (r.name === 'NotAllowedError' || r.name === 'AbortError')) return; // son bloqué par iOS, requête annulée : normal
    const [f, l] = lieu(r);
    noter('promesse : ' + ((r && r.message) || r), f, l);
  });
}
export function statsLog() { return recent.slice(); }

// Première ouverture du jeu sur cet appareil (envoyée une seule fois)
export function logFirstOpen() {
  if (kvGet('firstOpen')) return;
  kvSet('firstOpen', Date.now());
  logEvent(EVENTS.FIRST_OPEN, { version: CONFIG.appVersion });
}
