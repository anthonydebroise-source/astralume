// Point d'entrée : démarrage, boucle principale, enchaînement menus ⇄ niveaux, récompenses
import { surPause, surLienEntrant, serviceWorkerActif } from './platform.js';
import { setHaptics } from './engine/haptics.js';
import { refreshFx, setFpsMeter, fpsTick } from './engine/quality.js';
import { initRenderer, ctx, view, cam, updateCam, trackFrame, setQuality, drawFlash, applyResize } from './engine/renderer.js';
import { initInput, endFrameInput, resetInput } from './engine/input.js';
import { clearParticles, setParticleCap } from './engine/particles.js';
import { initAudioUnlock, setAudioSettings, ensureAudio } from './audio/audio.js';
import { sfx } from './audio/sfx.js';
import { music } from './audio/music.js';
import { load, S, save, saveSoon, initStorage, saveInfo, kvGet, kvSet } from './economy/save.js';
import { give, grant, addXP, recordLevel, xpNeeded, fleetPower, overpowerMul } from './economy/economy.js';
import { checkDaily, track } from './economy/daily.js';
import { checkAchievements } from './economy/achievements.js';
import { seasonGain } from './economy/season.js';
import { DIFFS, SHIPS } from './economy/data.js';
import { SHARD_COLORS } from './game/art.js';
for (const sh of SHIPS) SHARD_COLORS[sh.id] = sh.color;
import { buildLevel, buildEndless, buildBossRush, buildWeekly, buildDuel, weekIndex, WEEKLY, buildDaily, buildWeeklyBoss, weeklyBossOf } from './levels/generator.js';
import { Versus, encodeDuel, decodeDuel } from './net/ghost.js';
import { dayNumber } from './engine/math.js';
import { Game } from './game/game.js';
import { app } from './app.js';
import { ui, go, show, clearScreens, menuUpdate, menuDraw, initUINotifications, toast } from './ui/ui.js';
import { rdvTriesLeft, rdvUseTry, rdvState, rdvTier, rdvReward, RDV_TIERS, rdvDayName, rdvCountdown } from './economy/rdv.js';
import { pauseMenu, continueMenu, briefingMenu, perkMenu } from './ui/screens-main.js';
import './ui/screens-meta.js';
import './ui/screens-versus.js';
import './ui/screens-quest.js';
import './ui/screens-offers.js';
import { isLit } from './economy/quest.js';
import { addTokens, activeEvent, evState } from './economy/evenements.js';
import { initEnLigne, envoyerScore, codeEnAttente, vider } from './net/online.js';
import './ui/screens-events.js';
import './ui/screens-online.js';
import { logEvent, logFirstOpen, EVENTS, initErreurs, noteErreur } from './stats.js';
initErreurs(); // plantages notés dans les statistiques
import { loadCustomDecor } from './game/customdecor.js';
import { preloadShipImages } from './game/shipimages.js';
import { warmSkins } from './game/hypercar.js';
import { preloadBackdrops } from './ui/backdrops.js';
loadCustomDecor(); preloadShipImages(); preloadBackdrops();
import { addMastery, markPerfect, masteryOf } from './economy/mastery.js';

// ---------- Démarrage ----------
await initStorage(); // stockage prêt (instantané sur le web ; lecture des Preferences dans l'app)
load();
logFirstOpen();
warmSkins(); // peintures équipées calculées à l'avance
initRenderer();
view.quality = S.settings.quality || 'auto';
refreshFx(); setFpsMeter(S.settings.fps);
cam.shakeOn = S.settings.shake !== false;
setHaptics(S.settings.haptics);
initInput();
initAudioUnlock();
setAudioSettings(S.settings);
initUINotifications();
checkDaily();
checkAchievements();
initEnLigne(); // classement, parrainage, statistiques (seulement si CONFIG.online est rempli)
// arrivé par un lien de parrainage ? cadeau de bienvenue (une seule fois), montré sur l'accueil
codeEnAttente().then((r) => { if (r && r.ok) app.welcomeGift = r.cadeau; else if (r && r.msg) app.welcomeMsg = r.msg; }).catch(() => {});

let last = performance.now();
let lastLevel = null;

app.startLevel = (L, diff, boosts = {}) => {
  ensureAudio();
  clearScreens();
  resetInput();
  clearParticles();
  const def = buildLevel(L, diff);
  const over = overpowerMul(L, diff);
  if (over > 1) { def.D.hp *= over; def.D.bossHp *= over; }
  logEvent(EVENTS.LEVEL_START, { niveau: L, difficulte: diff, puissance: fleetPower(), renfort: Math.round(over * 100) / 100 });
  // On décolle toujours avec Étincelle et sans drone : les autres arrivent en capsules
  const g = new Game(def, { ship: 'etincelle', drones: [], boosts, pilotHint: L <= 3 && !kvGet('astuce.pilotage', false), coach: L <= 4 && !kvGet('astuce.esquive', false) });
  g.onPilotLearned = () => kvSet('astuce.pilotage', true);
  g.onCoach = () => kvSet('astuce.esquive', true);
  g.onEnd = (res) => endLevel(res);
  g.onDeath = (game) => continueMenu(game);
  g.onPause = () => pauseMenu(g);
  if (over >= 1.15) g.later(3.2, () => g.msg('TA PUISSANCE LES INQUIÈTE : RENFORTS ALIENS !', '#ff8aa8', 14, 2));
  app.game = g;
  lastLevel = { L, diff };
  if (def.kind === 'challenge') setTimeout(() => { if (app.game === g) briefingMenu(g); }, 350);
};
// Modes spéciaux (survie infinie, ruée des colosses, événement de la semaine)
app.startMode = (mode) => {
  // Rendez-vous : seulement le jour J, et 3 essais
  if (mode === 'weekly' && rdvTriesLeft() <= 0) {
    const cd = rdvCountdown();
    toast('Rendez-vous', cd.today ? 'Plus d’essai aujourd’hui : rendez-vous la semaine prochaine !' : `Le prochain Rendez-vous a lieu ${rdvDayName()} (${cd.text}).`, '📅', '#ffb43a');
    return;
  }
  if (mode === 'weekly') rdvUseTry();
  ensureAudio(); clearScreens(); resetInput(); clearParticles();
  const Lb = Math.min(320, S.maxLevel);
  const def = mode === 'endless' ? buildEndless(Lb) : mode === 'rush' ? buildBossRush(Lb) : mode === 'daily' ? buildDaily(dayNumber()) : mode === 'wboss' ? buildWeeklyBoss(weekIndex(dayNumber())) : buildWeekly(Lb, weekIndex(dayNumber()));
  logEvent(EVENTS.LEVEL_START, { mode, niveau: def.L });
  const g = new Game(def, { ship: 'etincelle', drones: [], boosts: {} });
  g.onEnd = (res) => endLevel(res);
  // défis à score (jour, semaine, survie) : pas de seconde chance, sinon les scores ne sont plus comparables
  g.onDeath = (game) => { if (def.mode === 'endless' || def.fair) setTimeout(() => game.finish(false), 900); else continueMenu(game); };
  g.onPause = () => pauseMenu(g);
  g.onPerkChoice = (opts, title, done) => perkMenu(opts, title, done);
  app.game = g;
  lastLevel = { mode };
};
// Multijoueur : duel fantôme (o.ghost = défi reçu) ou course en direct (o.live = liaison au relais)
app.startDuel = (o = {}) => {
  ensureAudio(); clearScreens(); resetInput(); clearParticles();
  const seed = (o.ghost && o.ghost.seed) || o.seed || ((Math.random() * 2147483646) >>> 0) + 1;
  const def = buildDuel(seed, o.live ? 'race' : 'duel');
  def.ghost = o.ghost || null;
  logEvent(EVENTS.LEVEL_START, { mode: o.live ? 'course' : 'duel', niveau: def.L });
  const g = new Game(def, { ship: 'etincelle', drones: [], boosts: {} });
  g.vs = new Versus({ record: !o.live, ghost: o.ghost, live: o.live });
  g.onEnd = (res) => endLevel(res);
  g.onDeath = (game) => setTimeout(() => game.finish(false), 900); // pas de seconde chance en duel
  g.onPause = () => pauseMenu(g);
  app.game = g;
  lastLevel = o.live ? { race: true } : { duel: { seed, ghost: o.ghost || null } };
};
app.pseudo = () => { if (!S.pseudo) { S.pseudo = 'Pilote' + (100 + Math.floor(Math.random() * 900)); saveSoon(); } return S.pseudo; };
app.restart = () => {
  if (!lastLevel) return;
  const g = app.game; if (g) g.quit();
  if (lastLevel.race) { app.game = null; clearParticles(); if (app.live) app.live.close(); go('versus', {}, false); return; }
  if (lastLevel.duel) app.startDuel(lastLevel.duel);
  else if (lastLevel.mode) app.startMode(lastLevel.mode); else app.startLevel(lastLevel.L, lastLevel.diff, {});
};
app.quitToMenu = () => { if (app.game) app.game.quit(); app.game = null; clearParticles(); go('hub', {}, false); };

function endMode(res) {
  const g = app.game, def = res.def, st = res.stats, victory = res.victory;
  logEvent(victory ? EVENTS.LEVEL_COMPLETE : EVENTS.LEVEL_FAIL, { mode: def.mode, niveau: def.L, score: Math.round(st.score || 0), duree: Math.round(st.time || 0), abandon: g && g.abandon ? true : undefined });
  const got = { coins: Math.round(st.coins), crystals: st.crystals, gems: st.gems, parts: st.parts };
  const bonus = { coins: 0, crystals: 0, gems: 0, parts: 0 };
  let chest = null, shardsN = 0, line = '';
  if (!S.modeBest) S.modeBest = {};
  // Survie v2 (difficulté qui monte bien plus vite) : nouveau record et nouveau classement, l'ancien record est gardé à part
  if (def.mode === 'endless' && S.modeBest.endless && S.modeBest.endless.v !== 2) { S.modeBest.endlessV1 = S.modeBest.endless; delete S.modeBest.endless; }
  const best = S.modeBest[def.mode] || (def.mode === 'endless' ? { score: 0, n: 0, v: 2 } : { score: 0, n: 0 });
  let versus = null;
  if (def.mode === 'duel' || def.mode === 'race') {
    const score = Math.round(st.score || 0), me = { name: app.pseudo(), score, color: '#38f2ff', me: true };
    if (!S.duel) S.duel = { w: 0, l: 0, sent: 0 };
    if (def.mode === 'duel') {
      const gh = def.ghost;
      const rec = g.vs && g.vs.rec;
      const code = rec ? encodeDuel({ seed: def.duelSeed, name: me.name, ship: g.player.id, score, win: victory, xy: rec.xy, sc: rec.sc }) : null;
      if (gh) {
        const win = score > gh.score;
        if (win) { S.duel.w++; bonus.coins = 400; if (score >= 5000) bonus.gems = 2; } else { S.duel.l++; bonus.coins = 120; }
        line = win ? `VICTOIRE contre ${gh.name} !` : `${gh.name} garde l’avantage…`;
        versus = { kind: 'duel', win, rows: [me, { name: gh.name, score: gh.score, color: '#ff4fd8' }].sort((a, b) => b.score - a.score), code, rival: gh.name };
      } else {
        bonus.coins = 150;
        line = 'Ton défi est prêt : envoie-le à un ami !';
        versus = { kind: 'duel', win: null, rows: [me], code, rival: null };
      }
    } else {
      const L = app.live;
      if (L) L.sendEnd(score, victory);
      const rows = [me, ...(L ? [...L.peers.values()].map((p, i) => ({ name: p.name, score: p.score || 0, color: ['#ff4fd8', '#ffd23f', '#7dff9a'][i % 3], live: !p.done })) : [])].sort((a, b) => b.score - a.score);
      const rank = 1 + rows.filter((r) => !r.me && r.score > score).length;
      const tie = rows.some((r) => !r.me && r.score === score);
      const win = rows.length > 1 && rank === 1 && !tie;
      bonus.coins = score < 500 ? 50 : [0, 500, 300, 200, 150][rank] || 100;
      if (win && score >= 5000) bonus.gems = 3;
      line = rows.length > 1 ? `Classement : ${rank}${rank === 1 ? 'er' : 'e'}${tie ? ' ex æquo' : ''} sur ${rows.length}` : 'Course terminée';
      versus = { kind: 'race', win: rows.length > 1 ? win : null, rows, code: null };
    }
  } else if (def.mode === 'endless') {
    const w = g.waveN;
    bonus.coins = w * 40; bonus.crystals = Math.floor(w / 3) * 2; bonus.gems = Math.floor(w / 15); shardsN = Math.floor(w / 5) * 2;
    if (w >= 30) chest = 'prism';
    line = `Vague atteinte : ${w}` + (w > best.n ? ' · NOUVEAU RECORD !' : ` · record ${best.n}`);
    best.n = Math.max(best.n, w);
  } else if (def.mode === 'daily') {
    // médailles du jour : bronze = terminé, argent = 85 % des aliens abattus, or = sans perdre de cœur
    const day = def.daily, D0 = S.dailyCh && S.dailyCh.day === day ? S.dailyCh : { day, best: 0, medals: 0, tries: 0 };
    D0.tries++;
    const ratio = st.spawned ? st.primaryKills / st.spawned : 0;
    const medals = !victory ? 0 : st.hullHits === 0 ? 3 : ratio >= 0.85 ? 2 : 1;
    const MN = ['', 'BRONZE', 'ARGENT', 'OR'];
    for (let m = D0.medals + 1; m <= medals; m++) { if (m === 1) { bonus.coins += 400; chest = 'astral'; } if (m === 2) bonus.gems += 5; if (m === 3) { bonus.gems += 10; bonus.crystals += 20; } }
    const sc = Math.round(st.score || 0);
    line = medals ? `Médaille ${MN[medals]}` + (medals > D0.medals ? ' · nouvelle récompense !' : '') : 'Défi non terminé : retente ta chance !';
    if (sc > D0.best) line += ' · record du jour';
    D0.best = Math.max(D0.best, sc); D0.medals = Math.max(D0.medals, medals);
    S.dailyCh = D0;
    versus = { kind: 'daily', win: null, rows: [{ name: app.pseudo(), score: sc, color: '#38f2ff', me: true }].concat(S.dailyRival && S.dailyRival.day === day ? [{ name: S.dailyRival.name, score: S.dailyRival.score, color: '#ff4fd8' }] : []).sort((a, b) => b.score - a.score), code: null, daily: { day, score: sc } };
  } else if (def.mode === 'wboss') {
    const wk = def.wk, W0 = S.wboss && S.wboss.wk === wk ? S.wboss : { wk, best: 0, done: false, badges: (S.wboss && S.wboss.badges) || 0 };
    const secs = Math.round((g.bossT || 0) * 10) / 10;
    if (victory) {
      if (!W0.done) { W0.done = true; W0.badges = (W0.badges || 0) + 1; chest = 'astral'; bonus.gems = 15; bonus.crystals = 30; line = `${weeklyBossOf(wk).name} terrassé en ${secs} s : insigne gagné !`; }
      else line = `Terrassé en ${secs} s` + (!W0.best || secs < W0.best ? ' · NOUVEAU RECORD !' : ` · record ${W0.best} s`);
      W0.best = W0.best ? Math.min(W0.best, secs) : secs;
      bonus.coins = 600;
    } else line = 'Le colosse tient bon… retente ta chance !';
    S.wboss = W0;
  } else if (def.mode === 'rush') {
    const k = g.rushKills;
    bonus.crystals = 12 * k; bonus.gems = 2 * k; shardsN = 4 * k; bonus.coins = 300 * k;
    if (k >= def.rush.length) chest = 'astral';
    line = `Colosses vaincus : ${k} / ${def.rush.length}`;
    best.n = Math.max(best.n, k);
  } else {
    // Rendez-vous : chaque palier atteint pour la première fois aujourd'hui est payé (on peut en gagner plusieurs d'un coup)
    const R = rdvState(), pct = st.spawned ? st.primaryKills / st.spawned : 0;
    const tier = rdvTier(pct, victory && !!g.bossDead);
    const chests = [];
    for (let i = R.best + 1; i <= tier; i++) {
      const rw = rdvReward(i, def.L);
      for (const k of ['coins', 'crystals', 'gems', 'parts']) if (rw[k]) bonus[k] += rw[k];
      if (rw.chest) chests.push(rw.chest);
      if (rw.shards) shardsN += rw.shards;
    }
    if (chests.length) chest = chests.length === 1 ? chests[0] : chests;
    const left = rdvTriesLeft();
    const tierTxt = tier >= 0 ? `${RDV_TIERS[tier].icon} Palier ${RDV_TIERS[tier].name}` : 'Aucun palier';
    line = (tier > R.best ? tierTxt + ' atteint : récompenses gagnées !' : tier >= 0 ? tierTxt + ' (déjà obtenu aujourd’hui)' : 'Aucun palier atteint… (Bronze : 40 % de la Nuée)') + ` · Nuée abattue : ${Math.round(pct * 100)} % · ` + (left ? `encore ${left} essai${left > 1 ? 's' : ''}` : 'plus d’essai aujourd’hui');
    R.best = Math.max(R.best, tier);
  }
  const shipUsed = (g && g.player && g.player.startId) || 'etincelle';
  const mUp = def.mode === 'duel' || def.mode === 'race' ? null : addMastery(shipUsed, st.primaryKills + (victory ? 40 : 10));
  const mastery = def.mode === 'duel' || def.mode === 'race' ? null : { ship: shipUsed, ...masteryOf(shipUsed), up: !!mUp };
  const score = Math.round(st.score || 0), prevHi = best.score, record = score > prevHi;
  best.score = Math.max(best.score, score);
  S.modeBest[def.mode] = best;
  S.best = Math.max(S.best || 0, score);
  // classement en ligne
  if (def.mode === 'endless') envoyerScore('survie-2', score);
  else if (def.mode === 'rush') envoyerScore('ruee', score);
  else if (def.mode === 'daily') envoyerScore('defi-' + def.daily, score);
  const total = {};
  for (const k of ['coins', 'crystals', 'gems', 'parts']) total[k] = got[k] + bonus[k];
  if (chest) total.chest = chest;
  if (shardsN) total.shards = { [S.ship]: shardsN };
  grant(total);
  track('kills', st.kills); track('coins', got.coins);
  const seasonPts = seasonGain({ kills: st.kills, victory, score: st.score, boss: def.mode === 'rush' && g.rushKills > 0 });
  const xp = Math.round(20 + st.kills * 0.4);
  const lvlFrom = S.pilot.lvl, xpFrom = S.pilot.xp / xpNeeded(S.pilot.lvl);
  const levelUps = addXP(xp);
  const xpTo = S.pilot.lvl > lvlFrom ? 1 : S.pilot.xp / xpNeeded(S.pilot.lvl);
  checkAchievements(); save();
  app.game = null; clearParticles();
  show('results', { victory: def.mode === 'endless' ? true : victory, stars: 0, def, stats: st, got, bonus, first: false, chest, newStarCrystals: 0, shardsN, shardShip: S.ship, score, prevHi, record, rank: null, modeLine: line, versus, seasonPts, xp, lvlFrom, xpFrom, xpTo, levelUps, mastery });
}
function endLevel(res) {
  // événement de saison : les flocons ramassés rejoignent la jauge de l'événement
  if (res.stats.flakes) {
    res.stats.flakesBanked = addTokens(res.stats.flakes);
    const A = activeEvent();
    if (A && !A.preview) envoyerScore(A.E.id, evState(A.E).tok); // classement des flocons
  }
  if (res.def.mode) { endMode(res); return; }
  logEvent(res.victory ? EVENTS.LEVEL_COMPLETE : EVENTS.LEVEL_FAIL, { niveau: res.def.L, difficulte: res.def.diff, etoiles: res.stars || 0, score: Math.round(res.stats.score || 0), duree: Math.round(res.stats.time || 0), abandon: app.game && app.game.abandon ? true : undefined });
  const g = app.game;
  const def = res.def, st = res.stats, d = def.diff, L = def.L;
  const victory = res.victory;
  // 1) Ce qui a été ramassé est toujours conservé
  const got = { coins: Math.round(st.coins), crystals: st.crystals, gems: st.gems, parts: st.parts };
  // 2) Prime de victoire
  const bonus = { coins: 0, crystals: 0, gems: 0, parts: 0 };
  let first = false, chest = null, newStarCrystals = 0, rec = null;
  const qk = def.kind === 'boss' && L % 10 === 0 ? L / 10 : 0, qBefore = qk ? [0, 1, 2].map((c) => isLit(qk, c)) : null;
  if (victory) {
    rec = recordLevel(L, d, res.stars);
    first = rec.first;
    const dm = DIFFS[d].mul;
    bonus.coins = Math.round((40 + 3 * L) * dm * (first ? 2 : 1) * (def.glass ? 1.5 : 1));
    bonus.crystals = Math.round((1 + L / 40) * [1, 2.5, 5][d]) + (first ? [3, 6, 12][d] : 0);
    if (def.kind === 'boss') bonus.gems = first ? [3, 6, 12][d] : [0, 1, 2][d];
    else if (def.kind === 'miniboss') bonus.gems = first ? [1, 3, 6][d] : 0;
    else bonus.gems = first ? [0, 1, 3][d] : d === 2 && Math.random() < 0.25 ? 1 : 0;
    bonus.parts = def.kind === 'boss' ? [3, 6, 10][d] : def.kind === 'miniboss' ? [1, 3, 5][d] : d === 2 ? 2 : d === 1 && Math.random() < 0.5 ? 1 : 0;
    if (def.kind === 'boss' || def.kind === 'miniboss') chest = first ? 'boss' : Math.random() < 0.3 ? 'neon' : null;
    newStarCrystals = rec.newStars * 6;
  }
  // éclats d'étoile du vaisseau utilisé (boss surtout)
  let shardsN = 0;
  if (victory) {
    if (def.kind === 'boss') shardsN = [6, 10, 16][d] * (first ? 2 : 1);
    else if (def.kind === 'miniboss') shardsN = [3, 5, 8][d] * (first ? 2 : 1);
    else if (first) shardsN = 2 + d;
    else if (Math.random() < 0.25 + 0.15 * d) shardsN = 1 + d;
  }
  // Secteur parfait (sans perdre de cœur) et maîtrise du vaisseau
  const perfectNew = victory && st.hullHits === 0 && markPerfect(L);
  if (perfectNew) bonus.gems += 2;
  const mUp = addMastery(S.ship, st.primaryKills + (victory ? 60 : 15) + (victory && st.hullHits === 0 ? 60 : 0) + (def.kind === 'boss' && victory ? 80 : 0));
  const mastery = { ship: S.ship, ...masteryOf(S.ship), up: !!mUp };
  const total = {};
  for (const k of ['coins', 'crystals', 'gems', 'parts']) total[k] = got[k] + bonus[k];
  if (shardsN) total.shards = { [S.ship]: shardsN };
  total.crystals += newStarCrystals;
  if (chest) total.chest = chest;
  grant(total);
  // Salle des trophées : colosses vaincus
  if (victory && (def.kind === 'boss' || def.kind === 'miniboss')) { if (!S.trophyBoss) S.trophyBoss = {}; const a = def.kind === 'boss' ? def.world.boss : def.world.mini; S.trophyBoss[a] = (S.trophyBoss[a] || 0) + 1; }
  // Score arcade : record du secteur, meilleur score, rang
  if (!S.hi) S.hi = {};
  const score = Math.round(st.score || 0), prevHi = S.hi[L] || 0;
  const record = score > prevHi && score > 0;
  if (record) S.hi[L] = score;
  S.best = Math.max(S.best || 0, score);
  const rank = victory ? (res.stars >= 3 && st.hullHits === 0 ? 'S' : res.stars >= 3 ? 'A' : res.stars >= 2 ? 'B' : 'C') : null;
  // 3) Statistiques, missions, succès
  track('kills', st.kills); track('coins', got.coins); track('crystals', got.crystals); track('gems', got.gems); track('parts', got.parts);
  const seasonPts = seasonGain({ kills: st.kills, victory, score: st.score, boss: victory && def.kind === 'boss' });
  track('specials', st.specials); track('perfects', st.perfects); track('constel', st.constellations);
  track('salvage', st.salvage); track('novas', st.novas); track('elites', st.elites);
  S.stats.time += Math.round(st.time);
  if (victory) {
    track('levels', 1);
    if (def.kind === 'boss' || def.kind === 'miniboss') track('bosses', 1);
    if (d >= 1) track('hard', 1);
    if (d === 2) track('night', 1);
    if (st.hullHits === 0) track('nohit', 1);
    if (rec && rec.newStars) track('stars', rec.newStars);
  } else S.stats.deaths++;
  // 4) Expérience du pilote
  const xp = Math.round((25 + 1.5 * L) * DIFFS[d].mul * (victory ? 1 : 0.4));
  const lvlFrom = S.pilot.lvl, xpFrom = S.pilot.xp / xpNeeded(S.pilot.lvl);
  const levelUps = addXP(xp);
  const xpTo = S.pilot.lvl > lvlFrom ? 1 : S.pilot.xp / xpNeeded(S.pilot.lvl);
  checkAchievements();
  save();
  if (victory) envoyerScore('progression', S.maxLevel); // classement en ligne : niveau atteint
  app.game = null;
  clearParticles();
  const questNew = qk && victory ? [0, 1, 2].filter((c) => !qBefore[c] && isLit(qk, c)).length > 0 : false;
  show('results', { victory, stars: res.stars, def, stats: st, got, bonus, first, chest, newStarCrystals, shardsN, shardShip: S.ship, score, prevHi, record, rank, seasonPts, xp, lvlFrom, xpFrom, xpTo, levelUps, questNew, perfectNew, mastery });
}

// ---------- Boucle ----------
function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.1) dt = 0.1;
  const step = Math.min(dt, 1 / 30);
  applyResize();
  try {
    const g = app.game;
    if (g) {
      g.update(step);
      updateCam(dt);
      // la partie a pu se terminer pendant update (retour aux menus) : on ne la dessine plus
      if (app.game === g) g.draw();
    } else {
      menuUpdate(step);
      updateCam(dt);
      menuDraw();
      drawFlash();
    }
  } catch (e) { console.error(e); noteErreur(e, app.game ? 'jeu' : 'menu'); }
  trackFrame(dt);
  fpsTick(now);
  endFrameInput();
  requestAnimationFrame(frame);
}

// Pause automatique quand l'app passe en arrière-plan
surPause(() => {
  const g = app.game;
  // statistiques : l'app passe en arrière-plan en plein niveau (souvent : le joueur ferme le jeu) — une fois par niveau
  if (g && !g.finished && !g.hiddenLogged && g.state !== 'clear') {
    g.hiddenLogged = true;
    logEvent(EVENTS.LEVEL_HIDDEN, { niveau: g.def.L, mode: g.def.mode, temps: Math.round(g.stats.time || 0), vague: g.waveN || undefined, boss: g.boss ? true : undefined });
    vider(true);
  }
  if (g && !g.paused && g.state === 'play') g.pause();
  save();
});

// Service worker (hors ligne)
// Service worker (hors ligne) : seulement sur le web, inutile dans l'app
if (serviceWorkerActif()) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// Lancement
const boot = document.getElementById('boot');
// Lien de défi reçu (…#duel=CODE) : on propose directement le duel
// Score du jour partagé par un ami (…#daily=JOUR.SCORE.NOM) : il devient le score à battre
// (au lancement, puis à chaque lien ouvert pendant que le jeu tourne — dans l'app : liens universels)
function lienRecu(adresse) {
  const i = adresse.indexOf('#'), frag = i >= 0 ? adresse.slice(i) : '';
  if (!frag.startsWith('#daily=') && !frag.startsWith('#duel=')) return;
  if (location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignoré */ } }
  if (frag.startsWith('#daily=')) {
    const [d0, sc, nm] = frag.slice(7).split('.');
    if (+d0 === dayNumber() && +sc > 0) { S.dailyRival = { day: +d0, score: Math.min(99999999, +sc), name: decodeURIComponent(nm || 'Un ami').slice(0, 16) }; saveSoon(); setTimeout(() => go('modes'), 600); }
  } else decodeDuel(frag.slice(6)).then((d) => { if (d) go('duelInvite', { duel: d }, false); });
}
surLienEntrant(lienRecu);
show('title');
// sauvegarde abîmée : on prévient le joueur que la copie de secours a pris le relais
if (saveInfo.source === 'secours') setTimeout(() => toast('Sauvegarde restaurée', 'Un problème a été détecté : ta progression a été reprise depuis la copie de secours.', undefined, '#ffd23f'), 1800);
requestAnimationFrame((t) => { last = t; frame(t); });
setTimeout(() => { if (boot) { boot.classList.add('hide'); setTimeout(() => boot.remove(), 600); } }, 250);
window.__astralume = { app, S, go };
