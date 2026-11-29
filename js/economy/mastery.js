// Maîtrise : chaque vaisseau gagne des rangs en jouant (Recrue → Légende), +2 % de dégâts par rang.
// Secteur parfait : terminer un niveau sans perdre de cœur (médaille et gemmes, une fois par niveau).
import { S } from './save.js';

export const MASTERY = [
  { n: 'Recrue', at: 0, c: '#9aa0c8' }, { n: 'Pilote', at: 250, c: '#7dff9a' }, { n: 'As', at: 800, c: '#38f2ff' },
  { n: 'Vétéran', at: 1800, c: '#c8a2ff' }, { n: 'Maître', at: 3500, c: '#ffb43a' }, { n: 'Légende', at: 6500, c: '#ffd23f' },
];
export function masteryOf(id) {
  const s = S.ships && S.ships[id], x = (s && s.mx) || 0;
  let r = 0; for (let i = 0; i < MASTERY.length; i++) if (x >= MASTERY[i].at) r = i;
  const nx = MASTERY[r + 1];
  return { rank: r, name: MASTERY[r].n, col: MASTERY[r].c, x, next: nx ? nx.at : null, k: nx ? (x - MASTERY[r].at) / (nx.at - MASTERY[r].at) : 1 };
}
// renvoie le nouveau rang s'il vient d'être atteint
export function addMastery(id, pts) {
  const s = S.ships && S.ships[id];
  if (!s || !pts) return null;
  const before = masteryOf(id).rank;
  s.mx = (s.mx || 0) + Math.round(pts);
  const after = masteryOf(id);
  return after.rank > before ? after : null;
}
export const masteryDmg = (id) => 1 + 0.02 * masteryOf(id).rank;
export function markPerfect(L) { if (!S.perfect) S.perfect = {}; if (S.perfect[L]) return false; S.perfect[L] = 1; return true; }
export const isPerfect = (L) => !!(S.perfect && S.perfect[L]);
export const perfectCount = () => (S.perfect ? Object.keys(S.perfect).length : 0);
