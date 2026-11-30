// =====================================================================
//  PLATEFORME — tout ce qui diffère entre le navigateur et l'app iPhone (Capacitor) :
//  partage, presse-papiers, vibrations, liens de partage, pause / reprise, liens entrants.
//  • Sur le web : les API du navigateur (comme avant).
//  • Dans l'app : les extensions Capacitor si elles sont installées
//    (@capacitor/share, @capacitor/clipboard, @capacitor/haptics, @capacitor/app),
//    sinon repli automatique sur la version web. Le reste du jeu n'appelle que ce fichier.
// =====================================================================
import { NATIVE, CONFIG } from './config.js';

// extension native (null sur le web, ou si elle n'est pas installée dans l'app)
function plugin(name) {
  try { return NATIVE && window.Capacitor && window.Capacitor.Plugins ? window.Capacitor.Plugins[name] || null : null; } catch (e) { return null; }
}

// ---------- Liens de partage ----------
// Dans l'app, l'adresse de la page est « capacitor://localhost » : inutilisable par un ami.
// On utilise donc CONFIG.publicUrl (adresse publique du jeu) quand elle est remplie.
export function adressePublique() {
  if (CONFIG.publicUrl) return CONFIG.publicUrl.replace(/#.*$/, '');
  if (NATIVE) console.warn('CONFIG.publicUrl est vide : les liens partagés depuis l’app ne fonctionneront pas chez les amis.');
  return location.origin + location.pathname;
}
export const lienPartage = (fragment) => adressePublique() + '#' + fragment;

// ---------- Partage et presse-papiers ----------
// Renvoie 'partage' (feuille de partage ouverte), 'annule' (le joueur l'a fermée) ou 'indisponible'.
export async function partager({ title, text, url }) {
  const P = plugin('Share');
  if (P) {
    try { await P.share({ title, text, url, dialogTitle: title }); return 'partage'; } catch (e) { if (/cancel/i.test(String((e && e.message) || e))) return 'annule'; }
  }
  if (typeof navigator !== 'undefined' && navigator.share) {
    try { await navigator.share({ title, text, url }); return 'partage'; } catch (e) { if (e && e.name === 'AbortError') return 'annule'; }
  }
  return 'indisponible';
}
// Copie un texte ; renvoie true si c'est fait.
export async function copier(texte) {
  const P = plugin('Clipboard');
  if (P) { try { await P.write({ string: texte }); return true; } catch (e) { /* repli web */ } }
  try { await navigator.clipboard.writeText(texte); return true; } catch (e) { return false; }
}

// ---------- Vibrations ----------
// Dans l'app : vrai moteur haptique de l'iPhone. Renvoie false sur le web (le jeu garde sa méthode web).
// kind : tap, hit, break, big, boss ; motif : durées vibration / pause en ms (voir engine/haptics.js)
const FORCE = { tap: 'LIGHT', hit: 'MEDIUM', break: 'HEAVY', big: 'HEAVY', boss: 'HEAVY' };
export function vibrationNative(kind, motif) {
  const P = plugin('Haptics');
  if (!P) return false;
  const style = FORCE[kind] || 'LIGHT';
  let t = 0;
  for (let i = 0; i < motif.length; i += 2) {
    setTimeout(() => { try { P.impact({ style }); } catch (e) { /* ignoré */ } }, t);
    t += motif[i] + (motif[i + 1] || 0);
  }
  if (kind === 'boss') setTimeout(() => { try { P.notification({ type: 'SUCCESS' }); } catch (e) { /* ignoré */ } }, t);
  return true;
}

// ---------- Pause / reprise de l'app ----------
// surPause : l'app passe en arrière-plan (ou la page se ferme) → on sauvegarde, on coupe le son, on met en pause.
// surReprise : retour au premier plan.
const pauses = [], reprises = [];
let actif = true;
const lancer = (liste) => { for (const f of liste) { try { f(); } catch (e) { console.error(e); } } };
function etat(v) { if (v === actif) return; actif = v; lancer(v ? reprises : pauses); }
export const surPause = (f) => { pauses.push(f); };
export const surReprise = (f) => { reprises.push(f); };
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => etat(!document.hidden));
  window.addEventListener('pagehide', () => { actif = false; lancer(pauses); });
}
const App = plugin('App');
if (App) { try { App.addListener('appStateChange', (s) => etat(!!(s && s.isActive))); } catch (e) { /* ignoré */ } }

// ---------- Liens entrants (défi du jour, duel fantôme) ----------
// f(adresse) est appelé tout de suite avec l'adresse de lancement, puis à chaque lien ouvert ensuite
// (web : changement de #… ; app : lien universel / lien de l'app reçu par @capacitor/app).
export function surLienEntrant(f) {
  f(location.href);
  if (typeof window !== 'undefined') window.addEventListener('hashchange', () => f(location.href));
  if (App) { try { App.addListener('appUrlOpen', (e) => { if (e && e.url) f(e.url); }); } catch (e) { /* ignoré */ } }
}

// ---------- Service worker ----------
// Utile sur le web (jeu hors ligne). Inutile dans l'app : les fichiers sont déjà dans l'app.
export const serviceWorkerActif = () => !NATIVE && typeof navigator !== 'undefined' && 'serviceWorker' in navigator && !location.search.includes('nosw');
