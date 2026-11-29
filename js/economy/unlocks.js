// Déblocage progressif : les fonctions du jeu apparaissent au fil des niveaux terminés,
// chacune annoncée par une fenêtre « Nouveau ! » (le débutant n'est pas noyé sous les menus).
import { S } from './save.js';

export const UNLOCKS = [
  { id: 'chests', L: 2, name: 'Coffres', icon: 'chest', col: '#38f2ff', to: 'chests', desc: 'Ouvre des coffres pour gagner vaisseaux, drones, cristaux et pièces.' },
  { id: 'map', L: 2, name: 'Carte stellaire', icon: 'map', col: '#7dff9a', to: 'map', desc: 'Rejoue les secteurs déjà conquis et décroche leurs 3 étoiles.' },
  { id: 'missions', L: 3, name: 'Missions et cadeau du jour', icon: 'target', col: '#47ffa3', to: 'missions', desc: 'Chaque jour : un cadeau de connexion et des missions récompensées.' },
  { id: 'wheel', L: 4, name: 'Roue de la fortune', icon: 'wheel', col: '#ff4fd8', to: 'wheel', desc: 'Un tour gratuit régulièrement, avec des lots rares.' },
  { id: 'trophies', L: 5, name: 'Salle des trophées', icon: 'trophy', col: '#c9a0ff', to: 'trophies', desc: 'Admire ta collection de vaisseaux et de drones.' },
  { id: 'season', L: 6, name: 'Saison', icon: 'star', col: '#ffd23f', to: null, desc: 'Gagne des rangs en jouant et récupère les cadeaux de saison.' },
  { id: 'modes', L: 8, name: 'Modes de jeu et événements', icon: 'play', col: '#ffb43a', to: 'modes', desc: 'Survie infinie, ruée des colosses, défi du jour et boss de la semaine.' },
  { id: 'duel', L: 10, name: 'Duel et multijoueur', icon: 'bolt', col: '#38f2ff', to: 'versus', desc: 'Défie tes amis par simple lien, ou en direct.' },
];
const BY = Object.fromEntries(UNLOCKS.map((u) => [u.id, u]));
export const unlockOf = (id) => BY[id];

function ensure() {
  if (S.unlockSeen) return S.unlockSeen;
  // sauvegarde existante : tout ce qui est déjà atteint est considéré comme vu (pas de déluge de fenêtres)
  S.unlockSeen = {};
  for (const u of UNLOCKS) if ((S.maxLevel || 1) >= u.L) S.unlockSeen[u.id] = 1;
  return S.unlockSeen;
}
export function unlocked(id) { ensure(); const u = BY[id]; return !u || (S.maxLevel || 1) >= u.L; }
export function nextUnlock() { ensure(); return UNLOCKS.find((u) => (S.maxLevel || 1) < u.L) || null; }
export function pendingUnlocks() { const seen = ensure(); return UNLOCKS.filter((u) => (S.maxLevel || 1) >= u.L && !seen[u.id]); }
export function markUnlocksSeen(list) { const seen = ensure(); for (const u of list) seen[u.id] = 1; }
