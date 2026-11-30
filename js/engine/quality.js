// =====================================================================
//  QUALITÉ GRAPHIQUE — un seul endroit décide quels effets coûteux sont actifs,
//  plus le compteur d'images par seconde (réglages → Affichage).
//
//  Effets les plus coûteux (du plus lourd au plus léger) :
//   1. Résolution (nombre de pixels dessinés à chaque image)        → tous les niveaux
//   2. Décor 3D temps réel (WebGL)                                  → coupé en Éco
//   3. Halos lumineux autour des aliens (dessin additif, 1 par alien) → coupés en Éco
//   4. Traînées et liens d'énergie des ballets d'aliens             → coupés en Éco
//   5. Ombrage sculpté des aliens / aliens détaillés                → coupés en Éco
//   6. Nombre de particules (étincelles, explosions)                → 700 / 450 / 240
//   7. Rayons tournants et poussière des fonds de menus             → coupés en Éco
// =====================================================================
import { view, onResize } from './renderer.js';
import { setParticleCap } from './particles.js';

// clés enregistrées dans la sauvegarde (inchangées) → noms affichés
export const QUALITY_LEVELS = [['auto', 'Auto'], ['high', 'Max'], ['med', 'Équilibré'], ['low', 'Éco']];
export const QUALITY_HELP = {
  auto: 'S’adapte tout seul : baisse la résolution, puis les effets, si le jeu ralentit.',
  high: 'Tous les effets, résolution maximale. Pour les iPhone récents.',
  med: 'Tous les effets, résolution réduite et moins de particules.',
  low: 'Pour les anciens iPhone : sans décor 3D, sans halos ni traînées, peu de particules.',
};
const PROFILES = {
  high: { particles: 700, glows: true, trails: true, shade: true, menuFx: true },
  med: { particles: 450, glows: true, trails: true, shade: true, menuFx: true },
  low: { particles: 240, glows: false, trails: false, shade: false, menuFx: false },
};
// effets actifs en ce moment (lus par le jeu à chaque image)
export const FX = { level: 'high', ...PROFILES.high };

export function refreshFx() {
  let lv = view.quality;
  // Auto : suit la résolution adaptative (1 → tout ; 0,85 / 0,7 → équilibré ; 0,55 → éco)
  if (!PROFILES[lv]) lv = view.adapt >= 0.95 ? 'high' : view.adapt >= 0.65 ? 'med' : 'low';
  Object.assign(FX, PROFILES[lv]);
  FX.level = lv;
  setParticleCap(FX.particles);
}
onResize(refreshFx); // la qualité ou la résolution adaptative a changé

// ---------- Compteur d'images par seconde ----------
let el = null, on = false, last = 0, acc = 0, n = 0, worst = 0;
const NOM = { high: 'Max', med: 'Équilibré', low: 'Éco' };
export function setFpsMeter(v) {
  on = !!v;
  if (on && !el) {
    el = document.createElement('div');
    el.id = 'fps';
    document.body.append(el);
  }
  if (el) el.style.display = on ? 'block' : 'none';
  last = 0; acc = 0; n = 0; worst = 0;
}
// appelé à chaque image avec l'heure exacte (performance.now)
export function fpsTick(now) {
  if (!on) return;
  if (last) { const d = (now - last) / 1000; acc += d; n++; if (d > worst) worst = d; }
  last = now;
  if (acc >= 0.5) {
    const fps = n / acc, low = 1 / worst;
    el.textContent = `${Math.round(fps)} i/s · pire ${Math.round(low)} · ${view.quality === 'auto' ? 'Auto→' : ''}${NOM[FX.level]} · ×${view.dpr.toFixed(1)}`;
    el.style.color = fps >= 55 ? '#6dffa8' : fps >= 40 ? '#ffd23f' : '#ff5a7a';
    acc = 0; n = 0; worst = 0;
  }
}
