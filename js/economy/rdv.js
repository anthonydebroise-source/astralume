// Rendez-vous de la semaine : un seul jour par semaine (CONFIG.rdv.jour), 3 essais, récompenses par palier.
// Chaque palier n'est payé qu'une fois par Rendez-vous : on rejoue pour monter d'un cran.
import { S, saveSoon } from './save.js';
import { CONFIG } from '../config.js';
import { dayNumber } from '../engine/math.js';

export const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const rdvDayName = () => JOURS[CONFIG.rdv.jour];
export const RDV_TIERS = [
  { id: 'bronze', name: 'Bronze', icon: '🥉', col: '#e0a070', need: '40 % de la Nuée abattue', pct: 0.4 },
  { id: 'argent', name: 'Argent', icon: '🥈', col: '#d8e4f0', need: '70 % de la Nuée abattue', pct: 0.7 },
  { id: 'or', name: 'Or', icon: '🥇', col: '#ffd23f', need: 'Gardien du trésor vaincu', boss: true },
  { id: 'diamant', name: 'Diamant', icon: '💎', col: '#7df9ff', need: 'Gardien vaincu et 90 % de la Nuée', boss: true, pct: 0.9 },
];
// Récompenses : bien au-dessus d'un niveau normal (le butin ramassé en jeu est en plus doublé)
export function rdvReward(i, L) {
  const k = 1 + Math.min(320, L) / 60;
  return [
    { coins: Math.round(900 * k), crystals: Math.round(15 * k) },
    { coins: Math.round(1500 * k), crystals: Math.round(25 * k), gems: 5, chest: 'prism' },
    { coins: Math.round(2000 * k), crystals: Math.round(40 * k), gems: 15, chest: 'astral', shards: 10 },
    { crystals: Math.round(60 * k), gems: 25, parts: 15, chest: 'astral' },
  ][i];
}
export const isRdvDay = (d = new Date()) => d.getDay() === CONFIG.rdv.jour;
export function rdvState() {
  const day = dayNumber();
  if (!S.rdv || S.rdv.day !== day) S.rdv = { day, tries: 0, best: -1 };
  return S.rdv;
}
export const rdvTriesLeft = () => (isRdvDay() ? Math.max(0, CONFIG.rdv.essais - rdvState().tries) : 0);
export function rdvUseTry() { const R = rdvState(); R.tries++; saveSoon(); }
// Palier atteint : -1 = aucun
export function rdvTier(pct, bossDown) {
  let t = -1;
  RDV_TIERS.forEach((T, i) => { if ((!T.boss || bossDown) && (T.pct === undefined || pct >= T.pct)) t = i; });
  return t;
}
// Temps avant le prochain Rendez-vous (0 si c'est aujourd'hui)
export function rdvCountdown(now = new Date()) {
  if (isRdvDay(now)) return { today: true, ms: 0, date: now, text: 'aujourd’hui !' };
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  let n = 0; do { d.setDate(d.getDate() + 1); n++; } while (d.getDay() !== CONFIG.rdv.jour && n < 8);
  const ms = d - now, h = Math.floor(ms / 3600000), j = Math.floor(h / 24);
  return { today: false, ms, date: d, text: j >= 1 ? `dans ${j} j ${h % 24} h` : `dans ${h} h ${Math.floor(ms / 60000) % 60} min` };
}
// Temps restant le jour J
export function rdvHoursLeft(now = new Date()) { const d = new Date(now); d.setHours(24, 0, 0, 0); return Math.max(0, Math.ceil((d - now) / 3600000)); }
