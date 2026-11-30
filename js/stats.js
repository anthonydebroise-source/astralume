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
export function statsLog() { return recent.slice(); }

// Première ouverture du jeu sur cet appareil (envoyée une seule fois)
export function logFirstOpen() {
  if (kvGet('firstOpen')) return;
  kvSet('firstOpen', Date.now());
  logEvent(EVENTS.FIRST_OPEN, { version: CONFIG.appVersion });
}
