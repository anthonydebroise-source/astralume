// Générateur de niveaux : 320 niveaux uniques (vagues, formations, événements, traits, boss)
import { WORLDS, worldOf } from './worlds.js';
import { RNG, hash32 } from '../engine/math.js';
import { hpCurve, fairHp } from './curve.js';

export const CLS = {
  globule: 's', dardeur: 's', tournoyeur: 's', larve: 'xs', scindeur: 'm', nautile: 'm', spectre: 'm', glouton: 'm',
  meduse: 'm', mante: 'm', pondeuse: 'l', mimique: 's', pollen: 's', serpent: 'snake', spore: 's', cuirasse: 'm',
  raie: 'm', phasme: 'm', asteroide: 'm', cristallier: 'm', bulle: 's',
  canonnier: 's', mortier: 's', lanceur: 'm', emissile: 'xs', obus: 'xs',
};
const FORMS = {
  s: ['line', 'column', 'vee', 'pincer', 'circle', 'rain', 'grid', 'sides', 'zig', 'arc', 'column', 'loop'],
  m: ['line', 'column', 'pair', 'arc', 'sides', 'rain', 'single', 'pincer'],
  l: ['single', 'pair'],
  snake: ['snake'],
};
const COUNT = {
  line: [8, 12], column: [8, 12], vee: [9, 13], pincer: [12, 16], circle: [10, 14], rain: [12, 18], grid: [12, 18], sides: [7, 10], zig: [6, 9],
  arc: [8, 12], loop: [8, 12], pair: [2, 2], single: [1, 1], snake: [1, 1],
};
const M_COUNT = { line: [3, 5], column: [3, 5], pair: [2, 2], arc: [3, 5], sides: [3, 5], rain: [4, 6], single: [1, 1], pincer: [4, 6] };

export const TRAITS = {
  essaim: { name: 'Essaim', desc: 'Plus d’ennemis, mais plus fragiles' },
  blindes: { name: 'Blindés', desc: 'Ennemis coriaces, butin +25 %' },
  ruee: { name: 'Ruée', desc: 'Les vagues s’enchaînent sans répit' },
  vent: { name: 'Vent solaire', desc: 'Les tirs ennemis dérivent' },
  nuit: { name: 'Nuit noire', desc: 'Visibilité réduite, pièces +30 %' },
  elites: { name: 'Élites', desc: 'Deux élites dorées rôdent' },
  tresor: { name: 'Trésor', desc: 'Pièces abondantes… et des imposteurs' },
  siege: { name: 'Siège', desc: 'Des forteresses d’aliens entrent en figure et tiennent la position' },
};
export const KIND_NAMES = {
  normal: 'Mission', coins: 'Pluie de pièces', bonus: 'Mine de cristaux', challenge: 'Défi', miniboss: 'Gardien', boss: 'Colosse',
};
export const CHALLENGES = {
  glass: { name: 'Coque de verre', desc: 'Un seul cœur, aucun bouclier. Récompenses ×1,5.', short: 'Un seul cœur · récompenses ×1,5' },
  survive: { name: 'Tempête IEM', desc: 'Niveau spécial : tes armes sont HORS SERVICE. Tu ne peux pas tirer : esquive tout pendant 30 secondes !', short: 'Armes hors service : esquive 30 s !' },
  hunt: { name: 'Chasse à l’or', desc: 'Abattez les élites dorées avant qu’elles ne fuient.', short: 'Abats les élites dorées' },
  time: { name: 'Contre-la-montre', desc: 'Détruisez 40 aliens le plus vite possible.', short: '40 aliens le plus vite possible' },
};
const ARCH_NAMES = {
  jelly: 'Méduse Matriarche', flower: 'Fleur Dévorante', crab: 'Crabe-Citadelle', eye: 'Œil de la Nuée',
  mantis: 'Mante Prismatique', worm: 'Grand Ver Astral', heart: 'Cœur de la Nuée',
  dread: 'Cuirassé Vortex', ring: 'Forteresse Halo', seraph: 'Séraphin d’Ivoire', hydra: 'Hydre Abyssale', hive: 'Ruche-Mère',
};
const MINI_NAMES = {
  jelly: 'Méduse sentinelle', flower: 'Bourgeon carnivore', crab: 'Crabe gardien', eye: 'Œil veilleur',
  mantis: 'Mante éclaireuse', worm: 'Ver gardien', heart: 'Cœur gardien',
  dread: 'Frégate gardienne', ring: 'Anneau sentinelle', seraph: 'Chérubin gardien', hydra: 'Hydre juvénile', hive: 'Ruche ouvrière',
};
const EPITHETS = ['d’Opale', 'Aux Mille Lueurs', 'l’Insatiable', 'du Vide', 'la Dévoreuse', 'Écarlate', 'des Abysses', 'l’Ancienne', 'Prismatique', 'du Crépuscule', 'Sans Repos', 'la Vorace'];

export const DIFF_P = [
  { hp: 1, fire: 0.55, bspd: 0.85, dens: 1, loot: 1 },
  { hp: 1.45, fire: 0.95, bspd: 1.02, dens: 1.15, loot: 1.4 },
  { hp: 2.1, fire: 1.4, bspd: 1.18, dens: 1.3, loot: 1.9 },
];

export function levelKind(L) {
  const i = (L - 1) % 10;
  if (i === 9) return 'boss';
  if (i === 4) return 'miniboss';
  if (i === 2) return Math.floor((L - 1) / 10) % 2 === 0 ? 'coins' : 'bonus';
  if (i === 7) return 'challenge';
  return 'normal';
}
export function challengeOf(L) { return ['glass', 'hunt', 'time', 'survive'][Math.floor((L - 1) / 10) % 4]; }
export function traitOf(L) {
  if (L < 6 || levelKind(L) !== 'normal') return null;
  // Siège : deux niveaux sur dix (secteurs en …4 et …7), pour retrouver régulièrement les grandes formations
  if (L >= 7 && (L % 10 === 4 || L % 10 === 7)) return 'siege';
  const r = new RNG(hash32(L, 31337));
  if (!r.chance(0.5)) return null;
  return r.pick(Object.keys(TRAITS).filter((k) => k !== 'siege'));
}
export function isPlanetLevel(L) {
  const W = worldOf(L), i = (L - 1) % 10;
  if (W.type === 'planet') return !(i === 0 || i === 6);   // approche orbitale
  return i === 5 || i === 8;                               // survol d'un astéroïde-planète
}
export function bossName(L) {
  const W = worldOf(L), k = levelKind(L);
  if (k === 'boss') return W.w === 31 ? ARCH_NAMES.heart : `${ARCH_NAMES[W.boss]} ${EPITHETS[W.w % EPITHETS.length]}`;
  if (k === 'miniboss') return MINI_NAMES[W.mini];
  return null;
}

export function levelInfo(L) {
  const W = worldOf(L), i = (L - 1) % 10;
  const kind = levelKind(L);
  const info = {
    L, w: W.w, i, world: W, kind, planet: isPlanetLevel(L), trait: traitOf(L),
    code: `${W.w + 1}-${i + 1}`, name: W.name, kindName: KIND_NAMES[kind],
  };
  if (kind === 'challenge') info.challenge = challengeOf(L);
  if (kind === 'boss' || kind === 'miniboss') info.boss = bossName(L);
  if (kind === 'coins' || kind === 'bonus') info.planet = false;
  return info;
}

export function buildLevel(L, diff) {
  const info = levelInfo(L);
  const rng = new RNG(hash32(L, 9137));
  const P = DIFF_P[diff];
  const prog = L - 1;
  const W = info.world;
  // au-delà du secteur 30 (pilotes aguerris) : aliens un peu plus solides, tirs plus nourris et plus rapides, vagues plus fournies
  const vet = Math.max(0, prog - 29);
  // tout début de campagne (retours des testeurs : « rien à faire, même pas besoin de bouger ») : les aliens tirent dès le
  // secteur 1-1 (tirs lents et lisibles) et encaissent un peu plus, le temps de devoir se placer sous eux ; l'écart s'efface vers le secteur 16
  const early = Math.max(0, 15 - prog) / 15;
  const def = {
    ...info, diff, pal: W.pal, seed: hash32(L, 7),
    D: {
      // résistance : suit la puissance d'un pilote qui s'améliore régulièrement (voir curve.js)
      hp: hpCurve(prog) * P.hp * (info.trait === 'blindes' ? 1.35 : 1) * (info.trait === 'essaim' ? 0.7 : 1) * (1 + Math.min(0.3, vet * 0.004)) * (1 + 0.25 * early),
      // colosses : montée plus douce, sinon les combats durent trop longtemps
      bossHp: Math.pow(hpCurve(prog), 0.8) * P.hp * (info.trait === 'blindes' ? 1.2 : 1) * (1 + Math.min(0.5, vet * 0.007)),
      fire: P.fire * Math.max(0.45 + 0.55 * Math.min(1, prog / 45), Math.min(0.66, 0.42 + 0.03 * prog)) * (1 + Math.min(0.6, vet * 0.006)),
      bspd: P.bspd * (1 + Math.min(0.3, prog * 0.0012)) * (1 - 0.08 * early) * (1 + Math.min(0.12, vet * 0.0015)),
      dens: P.dens * (info.trait === 'essaim' ? 1.45 : 1) * (1 + Math.min(0.25, vet * 0.003)),
      loot: P.loot * (0.6 + 0.018 * prog) * (info.trait === 'blindes' ? 1.25 : 1) * (info.trait === 'tresor' ? 1.5 : 1) * (info.trait === 'nuit' ? 1.3 : 1),
      fcd0: 1 - 0.65 * early, // premier tir plus tôt au tout début : les aliens ont le temps de tirer avant d'être abattus
      calm0: L === 1 ? 8 : L === 2 ? 4 : 0, // aucun tir pendant les toutes premières secondes : le temps d'apprendre à piloter
      prog,
    },
    timeline: [],
    music: W.music,
  };
  const tl = def.timeline;
  switch (info.kind) {
    case 'coins': buildCoins(def, rng); def.music = 'bonus'; break;
    case 'bonus': buildBonus(def, rng); def.music = 'bonus'; break;
    case 'challenge': buildChallenge(def, rng); def.music = 'challenge'; break;
    case 'miniboss': buildWaves(def, rng, 3, false); addBoss(def, rng, true); break;
    case 'boss': buildWaves(def, rng, 3 + (prog > 100 ? 1 : 0), false); addBoss(def, rng, false); def.bossMusic = W.w % 2 ? 'boss2' : 'boss'; break;
    default: buildWaves(def, rng, 0, true);
  }
  tl.sort((a, b) => a.t - b.t);
  def.duration = tl.length ? tl[tl.length - 1].t + 6 : 30;
  return def;
}

// ---------- Vagues ----------
function pickType(pool, last, rng, small) {
  let cands = pool.filter((t) => !last.includes(t));
  if (small) cands = cands.filter((t) => CLS[t] === 's') ;
  if (!cands.length) cands = pool;
  return rng.pick(cands);
}
function pickForm(cls, last, rng) {
  let c = FORMS[cls].filter((f) => !last.includes(f));
  if (!c.length) c = FORMS[cls];
  return rng.pick(c);
}
function countFor(type, form, rng, D, intensity) {
  const cls = CLS[type];
  if (cls === 'm') { const r = M_COUNT[form] || [2, 3]; return rng.int(r[0], r[1]) + (D.dens > 1.2 && rng.chance(0.4) ? 1 : 0); }
  if (cls === 'l' || cls === 'snake') return 1;
  const r = COUNT[form] || [5, 7];
  return Math.round(rng.int(r[0], r[1]) * D.dens * (0.85 + intensity * 0.3));
}

// Ballet : grande vague de 16 à 34 aliens (entrée en figures, formes successives, salves synchronisées)
const SHAPES1 = ['ring', 'grid', 'wave', 'chevron', 'rings', 'diamond'];
const SHAPES2 = ['star', 'galaxy', 'arms', 'cross', 'ring', 'rings', 'diamond', 'heart', 'crown', 'grid', 'chevron', 'wave'];
export const BALLET_ENTRIES = ['streams', 'helix', 'vortex', 'burst', 'sides', 'rain'];
function balletEv(def, rng, t, danger, pool, smalls, entry, big = 1) {
  const D = def.D, prog = D.prog;
  const n = Math.min(34, Math.round((def.L <= 2 ? 16 : def.L <= 6 ? 22 : prog > 100 ? 31 : prog > 40 ? 27 : 24) * Math.min(1.15, D.dens || 1) * big));
  const plan = [rng.pick(SHAPES1)], np = def.L <= 2 ? 2 : rng.int(3, 4);
  for (let k = 0; plan.length < np && k < 40; k++) { const sh = rng.pick(SHAPES2); if (!plan.includes(sh)) plan.push(sh); }
  const sm = smalls.length ? smalls : ['globule'];
  const A = rng.pick(sm), B = sm.length > 1 ? rng.pick(sm.filter((x) => x !== A)) : A;
  const types = rng.chance(0.5) ? [A, B] : [A, B, A];
  const leads = pool.filter((x) => ['meduse', 'nautile', 'glouton', 'cuirasse'].includes(x));
  const leader = def.L >= 4 && rng.chance(0.55) ? (leads.length ? rng.pick(leads) : 'nautile') : null;
  const attacks = danger ? rng.shuffle(['ripple', 'burst', 'dive', 'curtain']) : [rng.pick(['ripple', 'curtain'])];
  const stay = 12 + plan.length * 2.5;
  return { t, kind: 'wave', form: 'ballet', type: types[0], types, n, plan, entry: entry || rng.pick(BALLET_ENTRIES), attacks, danger, stay, stepDur: (stay - 1) / plan.length, leader,
    shooter: danger && prog > 12 ? rng.pick(['canonnier', 'mortier']) : null, shooterN: danger ? rng.int(3, 6) : 0, seed: rng.int(1, 1e9), carrier: true, big: n >= 24 };
}

function buildWaves(def, rng, forced, full) {
  const tl = def.timeline, D = def.D, W = def.world;
  const prog = D.prog;
  let pool = W.enemies.slice();
  if (def.L <= 2) pool = ['globule', 'dardeur', 'tournoyeur'];
  else if (def.L <= 6) pool = pool.filter((t) => !['pondeuse', 'serpent', 'phasme', 'cuirasse'].includes(t)).concat(['globule']);
  if (def.trait === 'tresor') pool.push('mimique');
  // secteur 1 : plus court et plus nerveux (premières secondes du jeu : de l'action tout de suite)
  const nW = forced || (def.L === 1 ? 10 : 12 + Math.min(5, Math.floor(prog / 40)) + rng.int(0, 2) + (def.trait === 'ruee' ? 2 : 0));
  const gap = def.trait === 'ruee' ? 0.7 : 1;
  let t = def.L <= 2 && full ? 1.7 : 2.6;
  const lastT = [], lastF = [];
  const eventAt = full ? rng.int(2, Math.max(3, nW - 3)) : -1;
  const event2At = full && prog > 60 && rng.chance(0.35) ? Math.min(nW - 2, eventAt + 3) : -1;
  const novaAt = full ? rng.int(2, nW - 2) : 1;
  const eliteWaves = [];
  // élites : une dès le secteur 5, deux à partir du 16, trois après le 50 (chacune avec son trait)
  if (full && prog >= 4) { const k = prog < 15 ? 1 : prog < 50 ? 2 : 3; for (let i = 0; i < k; i++) if (rng.chance(0.8)) eliteWaves.push(rng.int(2, nW - 2)); }
  if (def.trait === 'elites') eliteWaves.push(rng.int(1, 3), nW - 2);
  const carriers = new Set([0, 2, 4, 6, 8, 10].filter((x) => x < nW));
  const events = W.theme.events;
  tl.push({ t: 0.3, kind: 'banner' });
  tl.push({ t: 1.4, kind: 'radio', key: def.trait ? 'trait' : 'start' });
  const armadas = [], swarms = [], walls = [];
  // Bastions / armadas : grands blocs d'aliens statiques (plus nombreux qu'avant : 1 dès le secteur 2, jusqu'à 4 par niveau)
  if (full && def.L >= 2) armadas.push(Math.floor(nW * 0.42));
  if (full && def.L >= 6) armadas.push(Math.floor(nW * 0.8));
  if (full && def.L >= 14) armadas.push(Math.floor(nW * 0.2));
  if (full && prog > 60 && rng.chance(0.6)) armadas.push(Math.floor(nW * 0.62));
  const siege = def.trait === 'siege' || def.siege;
  if (full && siege) { armadas.length = 0; for (const f of [0.1, 0.28, 0.46, 0.64, 0.82]) armadas.push(Math.floor(nW * f)); }
  if (full && def.L >= 5) swarms.push(Math.floor(nW * 0.62));
  if (full && prog > 50 && rng.chance(0.5)) swarms.push(Math.floor(nW * 0.3));
  if (full && def.L >= 8 && rng.chance(0.55)) walls.push(Math.floor(nW * 0.55) === swarms[0] ? Math.floor(nW * 0.7) : Math.floor(nW * 0.55));
  const smalls = pool.filter((x) => CLS[x] === 's' && x !== 'mimique');
  // Chorégraphies (parades) : les aliens entrent en figures puis se rangent en formation
  const parades = [];
  if (full) { parades.push(def.L <= 2 ? 5 : 1); if (def.L >= 4) parades.push(Math.floor(nW * 0.5)); if (def.L >= 10) parades.push(nW - 2); }
  else parades.push(0);
  let paradeN = 0;
  // Ballets : grandes vagues de 16 à 34 aliens (entrées en figures, formes qui se transforment, salves synchronisées)
  const ballets = [];
  if (full) { ballets.push(def.L <= 2 ? 3 : 1); if (def.L >= 3) ballets.push(Math.floor(nW * 0.48)); if (def.L >= 6) ballets.push(Math.floor(nW * 0.78)); }
  const ENTRIES = rng.shuffle(['streams', 'helix', 'vortex', 'burst', 'sides', 'rain']);
  let balletN = 0;
  for (let w = 0; w < nW; w++) {
    const intensity = nW > 1 ? w / (nW - 1) : 1;
    if (ballets.includes(w) && !armadas.includes(w) && !swarms.includes(w)) {
      const danger = def.L > 2 && (balletN > 0 || def.L > 6) && rng.chance(0.5 + Math.min(0.3, prog / 300));
      const ev = balletEv(def, rng, t, danger, pool, smalls, ENTRIES[balletN % ENTRIES.length]);
      tl.push(ev);
      tl.push({ t: t + 0.3, kind: 'radio', key: danger ? 'balletD' : 'ballet' });
      const stay = ev.stay;
      balletN++;
      t += stay * 0.75 + 5;
      continue;
    }
    if (parades.includes(w) && !armadas.includes(w) && !swarms.includes(w)) {
      const danger = def.L > 3 && (paradeN > 0 || rng.chance(0.3)) && rng.chance(0.45 + Math.min(0.35, prog / 300));
      const rows = def.L < 6 ? 3 : prog > 80 ? 4 : rng.int(3, 4), cols = prog > 60 ? 7 : 6;
      const calmTypes = ['globule', 'tournoyeur'];
      const types = [];
      for (let r = 0; r < rows; r++) types.push(danger && r >= rows - 2 && prog > 10 ? rng.pick(['canonnier', 'mortier', 'globule']) : calmTypes[(r + paradeN) % 2]);
      const kinds = rng.shuffle(['loop', 'spiral', 'eight', 'snake', 'cascade', 'cross']);
      tl.push({ t, kind: 'wave', form: 'parade', type: types[0], types, rows, cols, n: rows * cols - Math.floor(rows / 2), danger, choreo: kinds, prog, stay: 11 + rows, seed: rng.int(1, 1e9), carrier: true });
      tl.push({ t: t + 0.3, kind: 'radio', key: danger ? 'paradeD' : 'parade' });
      paradeN++;
      t += 12 + rows * 2;
      if (!full) continue;
    }
    if (armadas.includes(w)) {
      const front = smalls.length ? rng.pick(smalls) : 'globule';
      const front2 = smalls.length > 1 ? rng.pick(smalls.filter((x) => x !== front)) : front;
      const rows = def.L < 6 ? 3 : def.L < 14 ? rng.int(3, 4) : prog > 100 ? 5 : rng.int(4, 5);
      const cols = def.L < 4 ? 6 : 7;
      const types = [front, front2, rng.pick(['canonnier', 'mortier']), rng.pick(['lanceur', 'canonnier']), rng.pick(['mortier', 'lanceur'])].slice(0, rows);
      if (def.L < 6) types[rows - 1] = def.L < 4 ? front : 'canonnier'; // débuts : un seul rang d'artillerie, et pas avant le secteur 4
      // 3 fois sur 4 : bastion (entrée chorégraphiée rang par rang), sinon l'armada qui descend en bloc
      const form = siege || rng.chance(0.75) ? 'bastion' : 'armada';
      const kinds = rng.shuffle(['loop', 'spiral', 'eight', 'snake', 'cascade', 'cross', 'zigzag', 'orbit', 'pincer']);
      tl.push({ t, kind: 'wave', form, type: front, types, rows, cols, n: rows * cols - Math.floor(rows / 2), stay: 15 + rows, choreo: kinds, seed: rng.int(1, 1e9), carrier: true, elite: eliteWaves.includes(w) });
      tl.push({ t: t + 0.2, kind: 'radio', key: 'armada' });
      t += siege ? 10 + rows * 2 : form === 'bastion' ? 8 + rows * 1.35 : 9.5;
      continue;
    }
    if (swarms.includes(w) || walls.includes(w)) {
      const sw = swarms.includes(w);
      const type = rng.pick(['globule', 'globule', 'tournoyeur']);
      const n = sw ? Math.round(rng.int(19, 25) * D.dens + Math.min(10, prog / 25)) : 0;
      if (sw) tl.push({ t, kind: 'wave', type, form: 'swarm', n, seed: rng.int(1, 1e9), carrier: true });
      else {
        const rows = prog > 60 ? 3 : 2, types = rng.chance(0.5) ? ['globule', 'tournoyeur', 'globule'] : ['tournoyeur', 'globule', 'tournoyeur'];
        tl.push({ t, kind: 'wave', type: types[0], types, form: 'wall', rows, cols: 7, n: rows * 7, seed: rng.int(1, 1e9), carrier: true });
      }
      tl.push({ t: t + 0.2, kind: 'radio', key: sw ? 'swarm' : 'armada' });
      t += sw ? 10 : 8;
      continue;
    }
    // de temps en temps, un petit bastion (2 rangées d'aliens qui entrent en figure puis tiennent la position)
    if (full && w > 0 && def.L >= 3 && smalls.length && rng.chance(0.22)) {
      const a = rng.pick(smalls), b = smalls.length > 1 ? rng.pick(smalls.filter((x) => x !== a)) : a;
      tl.push({ t, kind: 'wave', form: 'bastion', type: a, types: [a, b], rows: 2, cols: rng.int(6, 7), n: 12, stay: 12, choreo: rng.shuffle(['loop', 'spiral', 'eight', 'snake', 'cascade', 'cross', 'zigzag', 'orbit', 'pincer']), seed: rng.int(1, 1e9), carrier: carriers.has(w) });
      t += (rng.range(5.4, 7) - intensity * 0.9) * gap;
      continue;
    }
    const type = pickType(pool, lastT, rng, w === 0 && full);
    const cls = CLS[type];
    const form = pickForm(cls === 'xs' ? 's' : cls, lastF, rng);
    const n = countFor(type, form, rng, D, intensity);
    tl.push({ t, kind: 'wave', type, form, n, seed: rng.int(1, 1e9), elite: eliteWaves.includes(w), carrier: carriers.has(w), nova: w === novaAt });
    lastT.push(type); if (lastT.length > 2) lastT.shift();
    lastF.push(form); if (lastF.length > 2) lastF.shift();
    // Vague d'appui (montée en tension)
    if (full && (w === nW - 1 || (intensity > 0.5 && rng.chance(0.3 + prog / 600)))) {
      const t2 = pickType(pool, [type], rng, false);
      const c2 = CLS[t2];
      const f2 = pickForm(c2 === 'xs' ? 's' : c2, [form], rng);
      tl.push({ t: t + rng.range(1.2, 2.4), kind: 'wave', type: t2, form: f2, n: countFor(t2, f2, rng, D, intensity), seed: rng.int(1, 1e9) });
    }
    if (w === eventAt || w === event2At) tl.push({ t: t + 2.2, kind: 'event', id: rng.pick(events) });
    if (def.planet) {
      const gn = rng.int(1, 2) + (intensity > 0.5 ? 1 : 0);
      for (let k = 0; k < gn; k++) {
        tl.push({ t: t + 1 + k * rng.range(1.5, 2.8), kind: 'ground', type: rng.pick(W.groundE), form: rng.pick(['gline', 'gpair', 'gcluster', 'gsingle', 'gpair']), seed: rng.int(1, 1e9) });
      }
    } else if (W.theme.deco === 'asteroids' && rng.chance(0.4)) {
      tl.push({ t: t + 2, kind: 'wave', type: 'asteroide', form: 'rain', n: rng.int(2, 4), seed: rng.int(1, 1e9) });
    }
    if (rng.chance(0.28) && w > 0 && w < nW - 1) tl.push({ t: t + 2.5, kind: 'radio', key: 'chatter' });
    t += (rng.range(4.4, 6.4) - intensity * 0.9) * gap;
  }
  if (full) tl.push({ t: t + 0.5, kind: 'end' });
}

function addBoss(def, rng, mini) {
  const tl = def.timeline;
  const t = tl.reduce((m, e) => Math.max(m, e.t), 0) + 5;
  const W = def.world;
  const arch = mini ? W.mini : W.boss;
  tl.push({ t: t - 1.5, kind: 'radio', key: 'boss' });
  tl.push({ t, kind: 'boss', arch, mini, tier: Math.min(3, W.cyc + (W.w % 11 >= 6 ? 1 : 0)), name: def.boss });
}

// ---------- Niveaux spéciaux ----------
function buildCoins(def, rng) {
  const tl = def.timeline;
  tl.push({ t: 0.3, kind: 'banner' });
  tl.push({ t: 1.2, kind: 'radio', key: 'coins' });
  const pats = ['line', 'sine', 'spiral', 'heart', 'diamond', 'zigzag', 'star', 'wave2'];
  let t = 2.5;
  for (let k = 0; k < 12; k++) {
    tl.push({ t, kind: 'coinpat', pat: pats[(k + rng.int(0, 7)) % pats.length], seed: rng.int(1, 1e9) });
    if (k % 3 === 1) tl.push({ t: t + 1, kind: 'wave', type: 'bulle', form: rng.pick(['rain', 'line', 'arc']), n: rng.int(4, 7), seed: rng.int(1, 1e9) });
    if (k === 4 || k === 9) tl.push({ t: t + 0.5, kind: 'event', id: 'goldcomet' });
    if (k === 6) tl.push({ t: t + 1.2, kind: 'wave', type: 'mimique', form: 'line', n: 3, seed: rng.int(1, 1e9) });
    t += 2.6;
  }
  tl.push({ t: t + 1, kind: 'end' });
  def.noFire = true;
}
function buildBonus(def, rng) {
  const tl = def.timeline;
  tl.push({ t: 0.3, kind: 'banner' });
  tl.push({ t: 1.2, kind: 'radio', key: 'bonus' });
  let t = 2.4;
  for (let k = 0; k < 9; k++) {
    tl.push({ t, kind: 'wave', type: 'asteroide', form: rng.pick(['rain', 'line', 'sides']), n: rng.int(4, 7), seed: rng.int(1, 1e9), rich: true });
    if (k % 3 === 2) tl.push({ t: t + 1.5, kind: 'event', id: 'crystalbubble' });
    if (k === 4) tl.push({ t: t + 1, kind: 'wave', type: 'globule', form: 'vee', n: 6, seed: rng.int(1, 1e9) });
    t += 3.4;
  }
  tl.push({ t: t + 1, kind: 'wave', type: 'asteroide', form: 'single', n: 1, seed: 1, giant: true });
  tl.push({ t: t + 6, kind: 'end' });
  def.D.fire *= 0.35;
}
function buildChallenge(def, rng) {
  const c = def.challenge;
  const tl = def.timeline;
  if (c === 'glass') { buildWaves(def, rng, 0, true); def.glass = true; return; }
  tl.push({ t: 0.3, kind: 'banner' });
  tl.push({ t: 1.2, kind: 'radio', key: 'challenge' });
  const pool = def.world.enemies.filter((x) => CLS[x] === 's' || CLS[x] === 'm');
  if (c === 'hunt') {
    let t = 3;
    for (let k = 0; k < 5; k++) {
      tl.push({ t, kind: 'wave', type: rng.pick(pool), form: 'single', n: 1, seed: rng.int(1, 1e9), elite: true, flee: true });
      tl.push({ t: t + 1.5, kind: 'wave', type: rng.pick(pool), form: rng.pick(['vee', 'line', 'rain', 'column']), n: 6, seed: rng.int(1, 1e9) });
      t += 8.5;
    }
    tl.push({ t: t + 1, kind: 'end' });
    def.goal = { kind: 'hunt', n: 5 };
  } else if (c === 'time') {
    let t = 2.2;
    for (let k = 0; k < 14; k++) { tl.push({ t, kind: 'wave', type: rng.pick(pool.filter((x) => CLS[x] === 's').concat(['globule'])), form: rng.pick(['rain', 'line', 'vee', 'grid', 'column']), n: 6, seed: rng.int(1, 1e9) }); t += 2.6; }
    tl.push({ t: t + 1, kind: 'end' });
    def.goal = { kind: 'time', n: 40, limit: 45 };
  } else {
    let t = 2.5;
    for (let k = 0; k < 9; k++) { tl.push({ t, kind: 'storm', seed: rng.int(1, 1e9), k }); t += 3.4; }
    tl.push({ t: 32.5, kind: 'end' });
    def.goal = { kind: 'survive', limit: 32 };
    def.noWeapons = true;
  }
}

// ================= MODES SPÉCIAUX =================
const BOSS_POOL = ['jelly', 'crab', 'flower', 'eye', 'mantis', 'worm', 'dread', 'ring', 'seraph', 'hydra', 'hive', 'heart'];
function modeDef(L, mode, name, code) {
  const def = buildLevel(L, 0);
  def.timeline = [{ t: 0.3, kind: 'banner' }];
  def.mode = mode; def.kind = 'normal'; def.kindName = name; def.code = code; def.trait = null; def.planet = false;
  return def;
}
// Survie infinie : vagues sans fin, de plus en plus coriaces (morceaux de 12 vagues ajoutés au fil du jeu)
export function buildEndless(Lbase, seed = Date.now()) {
  const def = modeDef(Math.max(5, Lbase), 'endless', 'Survie infinie', 'V1');
  def.endlessSeed = seed >>> 0; def.endlessK = 0; def.perks = true;
  def.timeline.push(...endlessChunk(def, 2.5, 0));
  def.duration = 9999;
  return def;
}
export function endlessChunk(def, t0, k) {
  const sv = def.mode === 'endless'; // Survie : vagues plus denses palier après palier
  const tmp = { ...def, timeline: [], D: { ...def.D, prog: def.D.prog + k * (sv ? 24 : 18), dens: def.D.dens * (sv ? Math.min(3, 1 + k * 0.2) : 1 + k * 0.08) }, L: def.L + k * (sv ? 8 : 6), trait: null };
  buildWaves(tmp, new RNG(hash32(def.endlessSeed, k)), 12, true);
  return tmp.timeline.filter((e) => e.kind === 'wave' || e.kind === 'event' || (e.kind === 'radio' && e.key !== 'start' && e.key !== 'trait')).map((e) => ({ ...e, t: e.t + t0, chunk: k }));
}
// Ruée des colosses : cinq colosses à la suite
export function buildBossRush(Lbase, seed = Date.now()) {
  const def = modeDef(Math.max(10, Lbase), 'rush', 'Ruée des colosses', 'RUSH');
  const rng = new RNG(seed >>> 0);
  const pool = rng.shuffle(BOSS_POOL.filter((a) => a !== 'heart'));
  def.rush = pool.slice(0, 5).map((arch, i) => ({ kind: 'boss', arch, mini: false, tier: Math.min(3, i), name: `${ARCH_NAMES[arch]} ${EPITHETS[(i * 5 + 3) % EPITHETS.length]}` }));
  def.bossMusic = 'boss';
  def.timeline.push({ t: 1.4, kind: 'radio', key: 'boss' });
  def.duration = 9999;
  return def;
}
// Duel / course : un secteur identique pour tous les pilotes (même graine) — 12 vagues puis un colosse
export function buildDuel(seed, mode = 'duel') {
  seed = seed >>> 0 || 1;
  const rng = new RNG(hash32(seed, 77));
  const L = 12 + (seed % 48);
  const def = modeDef(L, mode, mode === 'race' ? 'Course en direct' : 'Duel fantôme', mode === 'race' ? 'LIVE' : 'DUEL');
  def.endlessSeed = seed; def.duelSeed = seed;
  def.timeline.push(...endlessChunk(def, 2.5, 0));
  const t = def.timeline.reduce((m, e) => Math.max(m, e.t), 0) + 5;
  const arch = rng.pick(BOSS_POOL.filter((a) => a !== 'heart'));
  def.timeline.push({ t: t - 1.5, kind: 'radio', key: 'boss' });
  def.timeline.push({ t, kind: 'boss', arch, mini: false, tier: 1, name: ARCH_NAMES[arch] });
  def.bossMusic = 'boss';
  def.duration = 9999;
  return def;
}
// Défi du jour : le même secteur pour TOUS les pilotes (graine = date), un modificateur du jour,
// vaisseau et réglages identiques pour tous (score comparable), améliorations « 1 parmi 3 ».
export const DAILY_MODS = [
  { id: 'bal', name: 'Grand bal', desc: 'Des ballets géants de la Nuée à chaque vague.', icon: '💃' },
  { id: 'vitesse', name: 'Hypervitesse', desc: 'Les tirs ennemis vont 25 % plus vite.', icon: '⚡' },
  { id: 'elites', name: 'Nuit des élites', desc: 'Des élites dorées dans presque chaque vague.', icon: '👑' },
  { id: 'verre', name: 'Coque de verre', desc: 'Un seul cœur… mais butin doublé.', icon: '💎' },
  { id: 'armada', name: 'Armada', desc: 'Des vagues 50 % plus nombreuses.', icon: '🛸' },
  { id: 'vent', name: 'Vent solaire', desc: 'Les tirs ennemis dérivent avec le vent.', icon: '🌬️' },
  { id: 'nuit', name: 'Nuit noire', desc: 'Visibilité réduite, pièces +30 %.', icon: '🌑' },
];
export function dailyMod(day) { return DAILY_MODS[hash32(day, 99) % DAILY_MODS.length]; }
export function buildDaily(day) {
  const mod = dailyMod(day), rng = new RNG(hash32(day, 2024));
  const L = 10 + (hash32(day, 7) % 50);
  const def = modeDef(L, 'daily', 'Défi du jour · ' + mod.name, 'JOUR');
  def.daily = day; def.dailyMod = mod.id; def.fair = true; def.perks = true; def.endlessSeed = hash32(day, 31);
  def.D.hp = def.D.bossHp = fairHp(def.D.prog);
  if (mod.id === 'vent' || mod.id === 'nuit') def.trait = mod.id;
  if (mod.id === 'vitesse') def.D.bspd *= 1.25;
  if (mod.id === 'verre') { def.glass = true; def.D.loot *= 2; }
  if (mod.id === 'armada') def.D.dens *= 1.5;
  const waves = [...endlessChunk(def, 2.5, 0)];
  const t1 = waves.reduce((m, e) => Math.max(m, e.t), 0) + 4;
  waves.push(...endlessChunk(def, t1, 1));
  const pool = def.world.enemies.slice(), smalls = pool.filter((x) => CLS[x] === 's' && x !== 'mimique');
  waves.forEach((e, i) => {
    if (e.kind !== 'wave') return;
    if (mod.id === 'elites' && rng.chance(0.6)) e.elite = true;
    if (mod.id === 'bal' && e.form !== 'ballet' && i % 3 === 0) Object.assign(e, balletEv(def, rng, e.t, rng.chance(0.6), pool, smalls, null), { t: e.t });
  });
  def.timeline.push(...waves);
  const end = def.timeline.reduce((m, e) => Math.max(m, e.t), 0);
  def.timeline.push({ t: 3, kind: 'perk', title: 'AMÉLIORATION DE DÉPART' }, { t: end * 0.36, kind: 'perk', title: 'AMÉLIORATION' }, { t: end * 0.7, kind: 'perk', title: 'AMÉLIORATION' });
  const arch = rng.pick(BOSS_POOL.filter((a) => a !== 'heart'));
  def.timeline.push({ t: end + 4, kind: 'radio', key: 'boss' }, { t: end + 5.5, kind: 'boss', arch, mini: false, tier: 2, name: ARCH_NAMES[arch] + ' du Jour' });
  def.timeline.sort((a, b) => a.t - b.t);
  def.bossMusic = 'boss'; def.duration = 9999;
  return def;
}
// Boss de la semaine : un colosse surpuissant, le même pour tous, à abattre le plus vite possible
export function weeklyBossOf(wk) { const arch = BOSS_POOL[hash32(wk, 555) % BOSS_POOL.length]; return { arch, name: `${ARCH_NAMES[arch]} ${EPITHETS[hash32(wk, 9) % EPITHETS.length]}` }; }
export function buildWeeklyBoss(wk) {
  const B = weeklyBossOf(wk);
  const def = modeDef(40 + (wk % 40), 'wboss', 'Boss de la semaine', 'BOSS');
  def.fair = true; def.perks = true; def.wk = wk;
  def.D.hp = def.D.bossHp = fairHp(def.D.prog);
  def.timeline.push({ t: 1.2, kind: 'radio', key: 'boss' }, { t: 1.6, kind: 'perk', title: 'PRÉPARE-TOI' }, { t: 1.8, kind: 'perk', title: 'ENCORE UNE' });
  def.timeline.push({ t: 3.5, kind: 'boss', arch: B.arch, mini: false, tier: 3, name: B.name });
  def.bossMusic = 'boss2'; def.kind = 'boss'; def.duration = 9999;
  return def;
}
// Rendez-vous de la semaine (un seul jour par semaine, voir economy/rdv.js) : le thème change chaque semaine,
// le butin est doublé et un gardien du trésor attend à la fin (paliers Bronze → Diamant)
export const WEEKLY = [
  { id: 'or', name: 'Pluie d’or', desc: 'Butin ×3 et comètes dorées à volonté.', icon: '🪙' },
  { id: 'nuee', name: 'Nuée géante', desc: 'Des parades et des nuées deux fois plus denses.', icon: '👾' },
  { id: 'elites', name: 'Élites en folie', desc: 'Les élites pullulent : cristaux et gemmes à la pelle.', icon: '👑' },
  { id: 'siege', name: 'Grand siège', desc: 'Des forteresses d’aliens entrent en figure et pilonnent sans relâche.', icon: '🏰' },
  { id: 'colosse', name: 'Colosse doré', desc: 'Un colosse surpuissant garde le trésor.', icon: '🐉' },
];
export function weekIndex(day) { return Math.floor((day + 3) / 7); }
export function buildWeekly(Lbase, wk) {
  const ev = WEEKLY[wk % WEEKLY.length];
  const L = Math.max(6, Math.min(320, Lbase));
  const def = buildLevel(L, 0);
  def.mode = 'weekly'; def.weekly = ev.id; def.code = 'RDV'; def.kindName = 'Rendez-vous : ' + ev.name; def.trait = null;
  def.goal = { kind: 'rdv' }; def.siege = ev.id === 'siege';
  const rng = new RNG(hash32(wk, 4242));
  def.timeline = [];
  if (ev.id === 'nuee') { def.D.dens *= 1.6; }
  def.D.loot *= ev.id === 'or' ? 3 : 2;
  buildWaves(def, rng, 0, true);
  if (ev.id === 'or') for (let i = 0; i < 3; i++) def.timeline.push({ t: 12 + i * 30, kind: 'event', id: 'goldcomet' });
  if (ev.id === 'elites') def.timeline.forEach((e) => { if (e.kind === 'wave' && rng.chance(0.45)) e.elite = true; });
  def.timeline = def.timeline.filter((e) => e.kind !== 'end');
  if (ev.id === 'colosse') {
    def.timeline.splice(Math.floor(def.timeline.length * 0.5)); addBoss(def, rng, false);
    Object.assign(def.timeline[def.timeline.length - 1], { tier: 3, name: 'Colosse doré' }); def.bossMusic = 'boss2'; def.kind = 'boss';
  } else {
    addBoss(def, rng, true);
    Object.assign(def.timeline[def.timeline.length - 1], { tier: 2, name: 'Gardien du trésor' }); def.bossMusic = 'boss';
  }
  def.timeline.sort((a, b) => a.t - b.t);
  def.duration = def.timeline.length ? def.timeline[def.timeline.length - 1].t + 6 : 60;
  return def;
}

export { WORLDS };
