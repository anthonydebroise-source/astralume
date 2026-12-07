// Vibrations : API standard (Android, iOS récents) ; sinon astuce iOS 18+ :
// basculer un interrupteur natif (<input switch>) produit un « tic » du moteur haptique.
import { vibrationNative } from '../platform.js';
let on = true, lbl = null, lastT = 0, lastBig = 0;
export function setHaptics(v) { on = v !== false; }
function iosTick() {
  try {
    if (!lbl) {
      const wrap = document.createElement('div');
      wrap.setAttribute('aria-hidden', 'true');
      wrap.style.cssText = 'position:fixed;left:-60px;top:-60px;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
      const inp = document.createElement('input'); inp.type = 'checkbox'; inp.setAttribute('switch', ''); inp.id = 'hpt-sw'; inp.tabIndex = -1;
      lbl = document.createElement('label'); lbl.htmlFor = 'hpt-sw';
      wrap.append(inp, lbl); document.body.append(wrap);
    }
    lbl.click();
  } catch (e) { /* pas de retour haptique disponible */ }
}
// kind : tap (léger), shield (bouclier qui encaisse), hit (coup reçu : triple impulsion bien nette), break (partie de colosse), big (explosion majeure), boss (colosse vaincu)
const PAT = { tap: [10], shield: [20, 40, 20], hit: [45, 35, 45, 35, 80], break: [25, 40, 45], big: [40, 50, 70], boss: [70, 60, 90, 60, 120, 80, 220] };
export function haptic(kind = 'tap') {
  if (!on) return;
  const now = performance.now();
  if (kind === 'tap' && now - lastT < 90) return; // pas de bourdonnement continu
  if (kind === 'tap' && now - lastBig < 400) return; // ne pas couper une grosse vibration
  lastT = now; if (kind !== 'tap') lastBig = now;
  const p = PAT[kind] || PAT.tap;
  if (vibrationNative(kind, p)) return; // app iPhone : vrai moteur haptique
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try { if (navigator.vibrate(p.length === 1 ? p[0] : p)) return; } catch (e) { /* refusé */ }
  }
  // iOS : une série de tics rythmés reproduit le motif (impulsions aux temps de vibration)
  let t = 0;
  for (let i = 0; i < p.length; i += 2) { setTimeout(iosTick, t); t += p[i] + (p[i + 1] || 0); }
}
