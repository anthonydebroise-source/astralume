import { creerJuge, REGLAGES } from './danse.js';
import { PoseLandmarker } from './vendor/vision_bundle.mjs';

const $ = (id) => document.getElementById(id);
const son = $('son'), video = $('video'), calque = $('calque'), dessin = calque.getContext('2d');
const DELAI_SECOURS = 3 * 60 * 1000;
const PEREMPTION = 2 * 60 * 60 * 1000; // au-delà, une alarme manquée est oubliée
const TEXTE = "Ce matin je n'ai pas dansé. Je recopie donc ce texte sans me presser, lettre après lettre, pendant que la musique continue. Demain je me lèverai du premier coup, je lèverai les bras bien haut, je tournerai sur moi-même et je finirai mes dix secondes de danse avec le sourire.";

// ---------- Mémoire du téléphone (rien ne sort de l'appareil) ----------
const lire = (c) => { try { return JSON.parse(localStorage.getItem('reveil.' + c)); } catch { return null; } };
const ecrire = (c, v) => { try { v === null ? localStorage.removeItem('reveil.' + c) : localStorage.setItem('reveil.' + c, JSON.stringify(v)); } catch { /* navigation privée */ } };
function base(mode, action) {
  return new Promise((ok, ko) => {
    const o = indexedDB.open('reveil-danse', 1);
    o.onupgradeneeded = () => o.result.createObjectStore('fichiers');
    o.onerror = () => ko(o.error);
    o.onsuccess = () => {
      const tx = o.result.transaction('fichiers', mode), r = action(tx.objectStore('fichiers'));
      tx.oncomplete = () => { o.result.close(); ok(r.result); };
      tx.onabort = tx.onerror = () => { o.result.close(); ko(tx.error); };
    };
  });
}

// ---------- Sons ----------
function wav(secondes, onde) {
  const f = 16000, n = Math.round(f * secondes), v = new DataView(new ArrayBuffer(44 + n * 2));
  const txt = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  txt(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); txt(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, f, true); v.setUint32(28, f * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); txt(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, onde(i / f) * 32767, true);
  return URL.createObjectURL(new Blob([v], { type: 'audio/wav' }));
}
const SILENCE = wav(2, () => 0);
const NOTES = [523, 659, 784, 1047, 784, 659];
const SONNERIE = wav(3, (t) => { const u = t % 0.25; return 0.8 * Math.sin(2 * Math.PI * NOTES[Math.floor(t / 0.25) % 6] * u) * Math.min(1, u * 100) * Math.exp(-u * 6); });
let musique = SONNERIE;

// Un seul lecteur : iOS n'autorise le son sans appui que sur un lecteur déjà lancé par un appui.
async function jouer(url) {
  if (son.src !== url) son.src = url;
  try { await son.play(); return true; } catch (e) { return e.name === 'AbortError'; }
}
son.addEventListener('error', () => { if (son.src === musique && musique !== SONNERIE) { musique = SONNERIE; if (mode === 'danse') jouer(musique); } });

function estLisible(url) {
  return new Promise((ok) => {
    const a = new Audio(); const fin = (r) => { clearTimeout(m); a.removeAttribute('src'); ok(r); };
    const m = setTimeout(() => fin(false), 8000);
    a.onloadedmetadata = () => fin(true); a.onerror = () => fin(false);
    a.preload = 'metadata'; a.src = url; a.load();
  });
}
const musiquePrete = (async () => {
  try {
    const m = await base('readonly', (s) => s.get('musique'));
    if (m) { musique = URL.createObjectURL(new Blob([m.octets], { type: m.type })); $('nom-musique').textContent = m.nom; }
  } catch { /* on garde la sonnerie intégrée */ }
})();
$('fichier').addEventListener('change', async (ev) => {
  const f = ev.target.files[0]; ev.target.value = '';
  if (!f) return;
  avis('');
  const url = URL.createObjectURL(f);
  if (!await estLisible(url)) { URL.revokeObjectURL(url); return avis('Ce fichier ne peut pas être lu. Choisis un MP3, M4A ou WAV non protégé.'); }
  try {
    const m = { nom: f.name, type: f.type || 'audio/mpeg', octets: await f.arrayBuffer() };
    await base('readwrite', (s) => s.put(m, 'musique'));
    navigator.storage?.persist?.().catch(() => {});
  } catch { avis('Musique prête pour ce soir, mais le téléphone n’a pas pu la garder en mémoire.'); }
  musique = url; $('nom-musique').textContent = f.name;
});

// ---------- Écrans ----------
let mode = 'reglages'; // reglages | nuit | danse | reprise | fini
function montrer(id) { document.querySelectorAll('.ecran').forEach((e) => { e.hidden = e.id !== 'ecran-' + id; }); }
function avis(texte, id = 'avis') { $(id).textContent = texte; $(id).hidden = !texte; }
const hhmm = (d) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

let verrou = null;
async function garderAllume() {
  if (mode !== 'nuit' && mode !== 'danse') return;
  if (verrou && !verrou.released) return;
  try { verrou = await navigator.wakeLock.request('screen'); } catch { verrou = null; }
}

// ---------- Caméra et détection ----------
let detecteur = null, flux = null, demandeCamera = 0;
function chargerDetecteur() {
  const url = (f) => new URL('vendor/' + f, import.meta.url).href;
  const creer = (delegate) => PoseLandmarker.createFromOptions(
    { wasmLoaderPath: url('vision_wasm_internal.js'), wasmBinaryPath: url('vision_wasm_internal.wasm') },
    { baseOptions: { modelAssetPath: url('pose_landmarker_lite.task'), delegate }, runningMode: 'VIDEO', numPoses: 1 });
  detecteur ??= creer(new URLSearchParams(location.search).has('gpu') ? 'GPU' : 'CPU').catch((e) => { detecteur = null; throw e; });
  return detecteur;
}
function fermerCamera() {
  demandeCamera++;
  flux?.getTracks().forEach((t) => t.stop()); flux = null; video.srcObject = null;
}
async function ouvrirCamera() {
  fermerCamera();
  const moi = demandeCamera;
  const f = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
  if (moi !== demandeCamera) { f.getTracks().forEach((t) => t.stop()); return false; }
  flux = f; video.srcObject = f; await video.play();
  return true;
}

// ---------- Activation ----------
const occupe = (oui) => ['activer', 'essai-danse', 'essai-reveil'].forEach((id) => { $(id).disabled = oui; });
// Appelée depuis un appui : débloque le son, puis vérifie caméra et détecteur AVANT la nuit.
async function preparer() {
  const sonOk = jouer(SILENCE);
  occupe(true); avis('');
  const texte = $('activer').textContent; $('activer').textContent = 'Vérification…';
  try {
    if (!await sonOk) throw new Error('Le son est bloqué. Réessaie.');
    if (!navigator.mediaDevices) throw new Error('Pas d’accès à la caméra ici. Ouvre la page dans Safari, en https.');
    try { await ouvrirCamera(); } catch { throw new Error('Caméra refusée. Autorise-la dans les réglages du site, puis réessaie.'); }
    try { (await chargerDetecteur()).detectForVideo(video, performance.now()); }
    catch (e) { console.error(e); throw new Error('L’analyse de la danse n’a pas pu démarrer. Vérifie la connexion, et que l’iPhone est à jour (iOS 16.4 ou plus).'); }
    await musiquePrete;
    return true;
  } catch (e) { son.pause(); avis(e.message); return false; }
  finally { fermerCamera(); occupe(false); $('activer').textContent = texte; }
}

let cible = 0;
function prochaine(valeur) {
  const [h, m] = valeur.split(':').map(Number), d = new Date();
  d.setHours(h, m, 0, 0);
  if (d <= Date.now()) { d.setDate(d.getDate() + 1); d.setHours(h, m, 0, 0); }
  return d.getTime();
}
function passerEnNuit(t) {
  cible = t; mode = 'nuit'; ecrire('etat', { cible });
  $('info-nuit').textContent = 'Réveil à ' + hhmm(new Date(cible));
  montrer('nuit'); battre(); garderAllume();
}
$('heure').value = lire('heure') || '07:00';
$('heure').addEventListener('change', () => { if ($('heure').value) ecrire('heure', $('heure').value); });
$('activer').addEventListener('click', async () => {
  const h = $('heure').value;
  if (!h) return avis('Choisis une heure.');
  ecrire('heure', h);
  if (await preparer()) passerEnNuit(prochaine(h));
});
$('essai-reveil').addEventListener('click', async () => { if (await preparer()) passerEnNuit(Date.now() + 10000); });
$('essai-danse').addEventListener('click', async () => { if (await preparer()) demarrerDanse(true); });
$('desactiver').addEventListener('click', accueil);
$('fermer').addEventListener('click', accueil);
$('quitter').addEventListener('click', accueil);
function accueil() {
  mode = 'reglages'; ecrire('etat', null); fermerCamera(); son.pause();
  verrou?.release().catch(() => {}); verrou = null; montrer('reglages');
}

// Battement : heure affichée, déclenchement, surveillance du son
async function battre() {
  if (mode === 'nuit') {
    const d = new Date();
    if (d >= cible) return demarrerDanse(false);
    $('horloge').textContent = hhmm(d);
    $('horloge').style.transform = `translateY(${(d.getMinutes() % 10 - 5) * 4}px)`; // évite de marquer l'écran
    garderAllume();
    if (son.paused) {
      const ok = await jouer(SILENCE);
      if (mode === 'nuit') avis(ok ? '' : 'Le son a été coupé par le téléphone. Touche l’écran pour le réactiver.', 'avis-nuit');
    }
  } else if (mode === 'danse') {
    if (son.paused) jouer(musique);
    garderAllume(); majSecours();
  }
}
setInterval(battre, 500);
document.addEventListener('pointerup', () => { if (mode === 'nuit' && son.paused) battre(); if (mode === 'danse' && son.paused) jouer(musique); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  battre();
  if (mode === 'danse' && (!flux || flux.getTracks().some((t) => t.readyState === 'ended' || t.muted))) lancerCamera();
});

// ---------- Danse ----------
let essai = false, debut = 0, juge = null, boucle = 0;
function demarrerDanse(estEssai, depuis = Date.now()) {
  mode = 'danse'; essai = estEssai; debut = depuis; juge = creerJuge();
  if (!essai) ecrire('etat', { sonne: debut });
  son.pause(); jouer(musique);
  $('quitter').hidden = !essai; $('secours').hidden = essai;
  afficher({ chrono: 0 }); majSecours(); montrer('danse'); garderAllume(); lancerCamera();
}
async function lancerCamera() {
  const tour = ++boucle;
  $('relancer').hidden = true; $('consigne').textContent = 'Ouverture de la caméra…';
  try {
    const d = await chargerDetecteur();
    if (!await ouvrirCamera()) return;
    analyser(d, tour);
  } catch (e) {
    console.error(e);
    if (mode !== 'danse' || tour !== boucle) return;
    $('consigne').textContent = 'La caméra ne s’ouvre pas. Autorise-la, puis relance.'; $('relancer').hidden = false;
  }
}
$('relancer').addEventListener('click', lancerCamera);

function analyser(d, tour) {
  let derniere = -1, erreurs = 0, vuA = performance.now();
  const image = () => {
    if (mode !== 'danse' || tour !== boucle || !flux) return;
    requestAnimationFrame(image);
    if (video.readyState < 2 || video.currentTime === derniere) return;
    derniere = video.currentTime;
    const t = performance.now(), l = video.videoWidth, h = video.videoHeight;
    let points = null;
    try { points = d.detectForVideo(video, t).landmarks[0] || null; erreurs = 0; }
    catch (e) {
      console.error(e);
      if (++erreurs > 10) { boucle++; fermerCamera(); $('consigne').textContent = 'L’analyse s’est arrêtée.'; $('relancer').hidden = false; }
      return;
    }
    const r = juge.image(t, points, l / h);
    if (r.corps) vuA = t;
    squelette(points, l, h, r.danse); afficher(r, t - vuA > 5000);
    if (r.fini) finir('Bonne journée.');
  };
  image();
}
function afficher(r, perdu = false) {
  $('chrono').textContent = (Math.floor(r.chrono / 100) / 10).toFixed(1).replace('.', ',');
  $('progres').style.transform = `scaleX(${r.chrono / REGLAGES.duree})`;
  document.querySelectorAll('#criteres li').forEach((li) => li.classList.toggle('ok', !!r[li.dataset.c]));
  const texte = !r.corps ? (perdu ? 'Je ne te vois pas : allume la lumière et recule' : 'Recule : je dois te voir des mains aux pieds')
    : !r.bras ? 'Lève les bras au-dessus des épaules'
    : !r.mains ? 'Fais bouger tes mains'
    : !r.jambes ? 'Lève les jambes, l’une après l’autre'
    : r.tour ? 'Continue, tu danses !'
    : r.chrono >= REGLAGES.duree ? 'Il manque ton tour complet' : 'Continue, et fais un tour complet';
  if ($('consigne').textContent !== texte) $('consigne').textContent = texte;
}
const OS = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
function squelette(p, l, h, danse) {
  if (calque.width !== l || calque.height !== h) { calque.width = l; calque.height = h; }
  dessin.clearRect(0, 0, l, h);
  if (!p) return;
  dessin.lineWidth = Math.max(4, h / 110); dessin.lineCap = 'round'; dessin.strokeStyle = danse ? '#6fe3a5' : '#ff9d5c';
  dessin.beginPath();
  for (const [a, b] of OS) if (p[a].visibility > 0.4 && p[b].visibility > 0.4) { dessin.moveTo(p[a].x * l, p[a].y * h); dessin.lineTo(p[b].x * l, p[b].y * h); }
  dessin.stroke();
}
function finir(texte) {
  mode = 'fini'; ecrire('etat', null); fermerCamera(); son.pause();
  verrou?.release().catch(() => {}); verrou = null;
  $('info-fini').textContent = texte; montrer('fini');
}

// ---------- Secours ----------
const nettoyer = (s) => s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const MODELE = nettoyer(TEXTE);
$('texte-secours').textContent = TEXTE;
function majSecours() {
  const reste = debut + DELAI_SECOURS - Date.now();
  $('secours').disabled = reste > 0;
  const s = Math.ceil(reste / 1000);
  $('secours').textContent = reste > 0 ? `Secours dans ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Je ne peux pas danser';
}
$('secours').addEventListener('click', () => { boucle++; fermerCamera(); $('copie').value = ''; $('etat-copie').textContent = ''; montrer('secours'); });
$('retour-danse').addEventListener('click', () => { montrer('danse'); lancerCamera(); });
for (const e of ['paste', 'drop']) $('copie').addEventListener(e, (ev) => ev.preventDefault());
$('copie').addEventListener('input', () => {
  const c = nettoyer($('copie').value);
  if (c === MODELE) { $('copie').blur(); return finir('Réveil arrêté. Demain, on danse.'); }
  $('etat-copie').textContent = MODELE.startsWith(c) ? `${Math.floor(100 * c.length / MODELE.length)} %` : 'Il y a une faute de frappe.';
});

// ---------- Reprise après rechargement ----------
const etat = lire('etat');
if (etat) {
  const sonne = etat.sonne || (etat.cible <= Date.now() ? etat.cible : 0);
  if (sonne && Date.now() - sonne > PEREMPTION) ecrire('etat', null);
  else {
    mode = 'reprise'; montrer('reprise');
    $('info-reprise').textContent = sonne ? 'Ton réveil sonne toujours. Touche pour reprendre la danse.' : `Touche pour réactiver le réveil de ${hhmm(new Date(etat.cible))}.`;
    $('reprendre').addEventListener('click', async () => {
      const s = sonne || (etat.cible <= Date.now() ? etat.cible : 0);
      const pret = jouer(s ? musique : SILENCE);
      await musiquePrete; await pret;
      if (s) demarrerDanse(false, s); else passerEnNuit(etat.cible);
    }, { once: true });
  }
}
if (navigator.standalone && !navigator.wakeLock) avis('Ouvre plutôt cette page dans Safari.');
else if (navigator.standalone) avis('Depuis l’écran d’accueil, l’iPhone peut s’éteindre la nuit. Ouvre plutôt cette page dans Safari.');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
