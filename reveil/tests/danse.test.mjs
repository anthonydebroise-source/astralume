// node --test tests/danse.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerJuge } from '../danse.js';

// Danseur de synthèse, filmé en portrait (ratio 0,75), 12 images par seconde
function corps(t, { bras = true, mains = true, jambes = true, tour = true, bruit = 0 } = {}) {
  const p = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.9 }));
  const a = tour ? (t / 5000) * 2 * Math.PI : 0, l = 0.09 * Math.cos(a) / 0.75;
  const b = () => (Math.random() - 0.5) * bruit;
  const pose = (g, d, y, k = 1) => { p[g] = { x: 0.5 + l * k + b(), y: y + b(), visibility: 0.9 }; p[d] = { x: 0.5 - l * k + b(), y: y + b(), visibility: 0.9 }; };
  pose(11, 12, 0.35); pose(23, 24, 0.55, 0.6); pose(25, 26, 0.72, 0.6); pose(27, 28, 0.9, 0.6);
  pose(15, 16, bras ? 0.18 : 0.55, 1.2);
  if (mains) for (const i of [15, 16]) { p[i].x += 0.05 * Math.cos(t / 120); p[i].y += 0.04 * Math.sin(t / 120); }
  if (jambes) { const s = Math.sin(t / 300), i = s > 0 ? 0 : 1; p[25 + i].y -= 0.1 * Math.abs(s); p[27 + i].y -= 0.1 * Math.abs(s); }
  return p;
}
function danser(juge, de, a, options) {
  let r; for (let t = de; t <= a; t += 83) r = juge.image(t, options === null ? null : corps(t, options), 0.75); return r;
}

test('une danse complète arrête le réveil, mais pas avant 10 s', () => {
  const j = creerJuge();
  assert.equal(danser(j, 0, 9900).fini, false);
  assert.equal(danser(j, 9960, 12000).fini, true);
});
for (const manque of ['bras', 'mains', 'jambes']) test(`sans ${manque}, le chrono n'avance pas`, () => {
  assert.equal(danser(creerJuge(), 0, 30000, { [manque]: false, bruit: 0.01 }).chrono, 0);
});
test('sans tour complet : 10 s atteintes mais le réveil continue', () => {
  const r = danser(creerJuge(), 0, 30000, { tour: false });
  assert.equal(r.chrono, 10000); assert.equal(r.fini, false);
});
test('le chrono se met en pause puis reprend', () => {
  const j = creerJuge(); const avant = danser(j, 0, 5000).chrono;
  const pause = danser(j, 5083, 15000, { bras: false }).chrono;
  assert.ok(avant > 4000 && pause - avant < 500);
  assert.equal(danser(j, 15083, 22500).fini, true);
});
test('personne devant la caméra : rien ne compte', () => {
  const r = danser(creerJuge(), 0, 30000, null); assert.equal(r.corps, false); assert.equal(r.chrono, 0);
});
test('bras à l\'horizontale : pas assez haut', () => {
  const j = creerJuge(); let r;
  for (let t = 0; t < 10000; t += 83) { const p = corps(t); p[15].y = p[16].y = 0.33; r = j.image(t, p, 0.75); }
  assert.equal(r.bras, false); assert.equal(r.chrono, 0);
});
