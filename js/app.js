// État global partagé entre la boucle principale et l'interface
import { CONFIG } from './config.js';
export const app = {
  game: null,          // partie en cours (Game) ou null
  startLevel: null,    // (L, diff, boosts) => void — défini dans main.js
  quitToMenu: null,    // () => void
  version: CONFIG.appVersion,
};
