// Musique composée : mélodies écrites à la main, arrangement en sections, mixage « pro »
// (réverbération à convolution, écho stéréo, compression, pompe sur la grosse caisse).
import { A } from './audio.js';

// ---------- Notation : "pas.longueur:demi-tons" (16 pas par mesure) ----------
function mel(bars) {
  const out = [];
  bars.forEach((b, bi) => {
    if (!b) return;
    for (const tok of b.trim().split(/\s+/)) {
      const [sl, semi] = tok.split(':');
      const [st, len] = sl.split('.').map(Number);
      out.push([bi * 16 + st, len, Number(semi)]);
    }
  });
  return out;
}

// ---------- Compositions ----------
const SONGS = {
  hero: { bpm: 128, root: 57, drums: 'four', bass: 'pump', arp: 'up16', lead: 'saw',
    chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5], [0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2]],
    melody: mel(['0.3:7 3.1:5 4.4:7 8.2:12 10.2:10 12.4:7', '0.4:8 4.2:7 6.2:5 8.6:3 14.2:5', '0.3:7 3.1:5 4.4:3 8.2:-2 10.2:3 12.4:7', '0.6:5 6.2:2 8.8:-2',
      '0.3:7 3.1:5 4.4:7 8.2:12 10.2:14 12.4:15', '0.4:15 4.2:14 6.2:12 8.6:8 14.2:10', '0.4:10 4.4:8 8.4:5 12.4:2', '0.8:11 8.4:7 12.4:2']) },
  groove: { bpm: 118, root: 52, drums: 'break', bass: 'groove', arp: 'gate16', lead: 'square',
    chords: [[0, 3, 7, 10], [5, 9, 12], [0, 3, 7, 10], [-2, 2, 5], [-4, 0, 3, 7], [-2, 2, 5], [0, 3, 7, 10], [-5, -1, 2, 5]],
    melody: mel(['0.2:7 2.2:10 4.1:12 6.2:10 8.2:7 11.1:5 12.4:7', '0.3:9 3.3:7 6.2:5 8.6:2 14.2:5', '0.2:7 2.2:10 4.1:12 6.2:14 8.2:12 11.1:10 12.4:7', '0.3:5 3.3:2 6.2:5 8.8:-2',
      '0.2:7 2.2:7 4.2:12 6.2:14 8.6:15 14.2:14', '0.4:14 4.2:12 6.2:10 8.8:9', '0.2:7 2.2:10 4.4:12 8.2:15 10.2:14 12.4:12', '0.4:11 4.4:14 8.8:7']) },
  dark: { bpm: 134, root: 48, drums: 'four', bass: 'drive', arp: 'up16', lead: 'saw',
    chords: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-2, 2, 5], [-4, 0, 3], [1, 5, 8], [0, 3, 7], [-5, -1, 2]],
    melody: mel(['0.2:12 2.2:12 4.2:15 6.2:12 8.4:19 12.2:17 14.2:15', '0.4:13 4.2:12 6.2:10 8.8:8', '0.2:12 2.2:12 4.2:15 6.2:12 8.2:20 10.2:19 12.4:15', '0.4:14 4.2:10 6.2:14 8.8:10',
      '0.4:15 4.2:12 6.2:8 8.4:12 12.4:15', '0.4:17 4.2:13 6.2:17 8.8:20', '0.2:19 2.2:17 4.2:15 6.2:14 8.8:12', '0.4:11 4.4:14 8.8:7']) },
  bright: { bpm: 126, root: 50, drums: 'four', bass: 'pump', arp: 'updown8', lead: 'square',
    chords: [[0, 4, 7], [7, 11, 14], [-3, 0, 4], [5, 9, 12], [0, 4, 7], [7, 11, 14], [5, 9, 12], [7, 11, 14]],
    melody: mel(['0.3:12 3.1:14 4.4:16 8.2:19 10.2:16 12.4:14', '0.4:9 4.2:11 6.2:12 8.8:14', '0.3:14 3.1:12 4.4:11 8.2:9 10.2:11 12.4:14', '0.6:12 6.2:9 8.8:7',
      '0.3:12 3.1:14 4.4:16 8.2:19 10.2:21 12.4:24', '0.4:23 4.2:21 6.2:19 8.8:16', '0.4:17 4.4:16 8.4:14 12.4:11', '0.8:14 8.8:11']) },
  boss: { bpm: 148, root: 40, drums: 'boss', bass: 'drive', arp: 'gate16', lead: 'saw', hard: true, bassOct: 0,
    chords: [[0, 7, 12], [1, 8, 13], [0, 7, 12], [-2, 5, 10], [0, 7, 12], [1, 8, 13], [3, 10, 15], [1, 8, 13]],
    melody: mel(['0.1:12 2.1:12 3.1:13 4.2:12 6.1:10 7.1:12 8.4:15 12.2:13 14.2:12', '0.4:13 4.2:17 6.2:13 8.8:12', '0.1:12 2.1:12 3.1:13 4.2:15 6.1:13 7.1:12 8.4:19 12.4:17', '0.4:15 4.4:14 8.8:10',
      '0.1:12 2.1:12 3.1:13 4.2:12 6.1:10 7.1:12 8.4:15 12.2:13 14.2:12', '0.4:13 4.2:17 6.2:13 8.8:12', '0.2:15 2.2:13 4.2:12 6.2:10 8.4:8 12.4:7', '0.8:5 8.8:1']) },
  anthem: { bpm: 104, root: 50, drums: 'half', bass: 'long', arp: 'updown8', lead: 'saw',
    chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5], [0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2]],
    melody: mel(['0.6:7 6.2:5 8.8:12', '0.6:10 6.2:8 8.8:3', '0.6:5 6.2:7 8.4:10 12.4:12', '0.12:14 12.4:12',
      '0.6:15 6.2:14 8.8:12', '0.6:10 6.2:12 8.8:15', '0.6:14 6.2:12 8.8:10', '0.16:13']) },
  // Thème des menus : épique et entraînant (la mineur, i–VI–III–VII puis iv–VI–VII–V), refrain dès l'arrivée,
  // grosse caisse qui pompe, arpège en doubles croches, accords plaqués en contretemps et contre-chant au refrain
  astral: { bpm: 116, root: 57, drums: 'four', bass: 'pump', arp: 'up16', lead: 'saw', intro: 1, form: [3, 1, 3, 2], stabs: true,
    chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5], [5, 8, 12], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2]],
    melody: mel(['0.3:12 3.1:14 4.4:15 8.2:19 10.2:17 12.4:15', '0.4:12 4.2:15 6.2:17 8.6:20 14.2:19', '0.3:19 3.1:17 4.4:15 8.2:14 10.2:15 12.4:19', '0.6:22 6.2:19 8.8:14',
      '0.3:17 3.1:19 4.4:20 8.2:24 10.2:22 12.4:20', '0.4:20 4.2:19 6.2:17 8.6:15 14.2:17', '0.4:19 4.4:22 8.4:26 12.4:24', '0.8:23 8.4:20 12.4:16']),
    counter: mel(['0.8:7 8.8:3', '0.8:3 8.8:0', '0.8:7 8.8:10', '0.8:10 8.8:5', '0.8:8 8.8:12', '0.8:12 8.8:7', '0.8:5 8.8:10', '0.8:11 8.8:8']) },
  chill: { bpm: 94, root: 50, drums: 'half', bass: 'long', arp: 'chill8', lead: 'bell',
    chords: [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5], [0, 3, 7, 10], [-4, 0, 3, 7], [5, 8, 12, 15], [7, 10, 14]],
    melody: mel(['0.6:12 6.2:10 8.8:7', '0.4:5 4.4:7 8.6:8 14.2:7', '0.6:3 6.2:5 8.4:7 12.4:10', '0.12:12 12.4:10',
      '0.6:15 6.2:14 8.8:12', '0.4:10 4.4:12 8.8:8', '0.6:7 6.2:5 8.8:3', '0.8:2 8.8:5']) },
  // ===== Un morceau par monde (chaque monde a désormais sa propre musique) =====
  // Marais : ré dorien, shuffle lent, walking bass, mélodie « blues » avec la note bleue
  swamp: { bpm: 96, root: 50, drums: 'shuffle', bass: 'walk', arp: 'chill8', lead: 'square',
    chords: [[0, 3, 7, 10], [5, 9, 12, 15], [0, 3, 7, 10], [7, 10, 14], [-4, 0, 3, 7], [-2, 2, 5], [0, 3, 7, 10], [-5, -1, 2, 5]],
    melody: mel(['0.3:12 3.1:10 4.2:12 6.2:15 8.6:12 14.2:10', '0.2:9 2.2:10 4.4:12 8.4:14 12.4:12', '0.3:15 3.1:14 4.2:12 6.2:10 8.2:12 10.2:6 12.4:7', '0.8:5 8.2:7 10.2:10 12.4:12',
      '0.3:15 3.1:17 4.4:19 8.2:17 10.2:15 12.4:12', '0.4:14 4.2:12 6.2:10 8.8:9', '0.3:12 3.1:10 4.2:7 6.2:6 8.4:5 12.4:3', '0.8:4 8.8:7']) },
  // Récif : fa lydien, rêveur, flûte et basse ronde
  reef: { bpm: 102, root: 53, drums: 'half', bass: 'sub', arp: 'chill8', lead: 'flute', intro: 1,
    chords: [[0, 4, 7, 11], [2, 6, 9], [-1, 2, 6, 9], [4, 7, 11, 14], [-3, 0, 4, 7], [2, 6, 9], [-5, -1, 2, 6], [-5, -1, 2]],
    melody: mel(['0.6:12 6.2:11 8.8:16', '0.4:14 4.4:18 8.8:14', '0.6:11 6.2:9 8.4:7 12.4:11', '0.12:12 12.4:14',
      '0.4:16 4.4:19 8.6:18 14.2:16', '0.4:14 4.4:18 8.8:21', '0.6:19 6.2:18 8.4:14 12.4:11', '0.16:12']),
    counter: mel(['0.16:4', '0.16:6', '0.16:2', '0.16:7', '0.16:4', '0.16:6', '0.16:2', '0.16:-1']) },
  // Volcan : la phrygien, lourd, tambours tribaux et basse en octaves
  volcano: { bpm: 138, root: 45, drums: 'tribal', bass: 'octave', arp: 'gate16', lead: 'saw',
    chords: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-2, 2, 5], [-4, 0, 3], [1, 5, 8], [0, 3, 7], [-5, -1, 2]],
    melody: mel(['0.2:12 2.2:13 4.4:12 8.2:15 10.2:13 12.4:12', '0.4:10 4.4:8 8.8:7', '0.2:12 2.2:13 4.4:15 8.2:17 10.2:15 12.4:13', '0.6:12 6.2:10 8.8:13',
      '0.2:19 2.2:20 4.4:19 8.2:17 10.2:15 12.4:13', '0.4:15 4.4:17 8.8:13', '0.2:12 2.2:13 4.2:15 6.2:13 8.4:12 12.4:10', '0.8:11 8.8:7']) },
  // Ruche : do# mineur, bourdonnements chromatiques, arpège en 3 contre 4 (polyrythmie d'insecte)
  hive: { bpm: 124, root: 49, drums: 'four', bass: 'groove', arp: 'tri3', lead: 'square',
    chords: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-1, 3, 6], [-4, 0, 3], [-3, 1, 4], [0, 3, 7], [-1, 2, 6]],
    melody: mel(['0.1:12 1.1:13 2.1:12 3.1:11 4.4:12 8.2:15 10.2:14 12.4:12', '0.1:13 1.1:14 2.1:13 3.1:12 4.4:13 8.8:8', '0.1:12 1.1:13 2.1:12 3.1:11 4.4:12 8.2:16 10.2:15 12.4:19', '0.4:18 4.4:15 8.8:11',
      '0.2:15 2.2:16 4.2:15 6.2:12 8.4:19 12.4:16', '0.2:15 2.2:13 4.4:12 8.8:9', '0.1:12 1.1:13 2.1:15 3.1:16 4.4:19 8.2:18 10.2:16 12.4:15', '0.8:14 8.8:11']) },
  // Dunes : ré « hijaz » (phrygien dominant), oud pincé, tambours du désert
  dunes: { bpm: 112, root: 50, drums: 'tribal', bass: 'groove', arp: 'updown8', lead: 'oud',
    chords: [[0, 4, 7], [1, 5, 8], [0, 4, 7], [-2, 1, 5], [-7, -4, 0], [1, 5, 8], [0, 4, 7], [0, 4, 7, 10]],
    melody: mel(['0.2:12 2.1:13 3.1:16 4.4:17 8.2:16 10.2:13 12.4:12', '0.3:13 3.1:12 4.4:10 8.8:12', '0.2:19 2.1:20 3.1:19 4.4:17 8.2:16 10.2:17 12.4:19', '0.6:20 6.2:19 8.8:16',
      '0.2:24 2.1:25 3.1:24 4.4:22 8.2:20 10.2:19 12.4:17', '0.4:16 4.2:17 6.2:16 8.8:13', '0.2:12 2.2:13 4.2:16 6.2:17 8.4:19 12.4:16', '0.8:13 8.8:12']) },
  // Abysse quantique : si mineur, rythmique « glitch », cloches FM et arpège imprévisible
  quantum: { bpm: 132, root: 47, drums: 'glitch', bass: 'drive', arp: 'random', lead: 'fm',
    chords: [[0, 3, 7], [-4, 0, 3], [-7, -4, 0], [-5, -1, 2], [0, 3, 7], [3, 7, 10], [1, 5, 8], [-5, -1, 3]],
    melody: mel(['0.2:12 2.2:14 4.2:16 6.2:18 8.4:19 12.4:15', '0.3:12 3.1:14 4.4:15 8.8:11', '0.2:12 2.2:14 4.2:16 6.2:18 8.2:20 10.2:18 12.4:22', '0.6:20 6.2:18 8.8:14',
      '0.2:24 2.2:22 4.2:20 6.2:18 8.4:19 12.4:15', '0.4:16 4.4:12 8.8:15', '0.2:13 2.2:17 4.2:20 6.2:17 8.4:13 12.4:10', '0.8:11 8.8:15']) },
  // Champignons : sol majeur, fantaisie, cloches et arpège qui éclot
  spores: { bpm: 100, root: 55, drums: 'half', bass: 'long', arp: 'bloom', lead: 'bell', intro: 1,
    chords: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [-5, -1, 2], [0, 4, 7], [4, 7, 11], [2, 5, 9], [-5, -1, 2, 5]],
    melody: mel(['0.2:12 2.2:16 4.2:19 6.2:16 8.4:21 12.4:19', '0.4:16 4.2:15 6.2:16 8.8:12', '0.2:17 2.2:21 4.2:24 6.2:21 8.4:19 12.4:17', '0.6:14 6.2:12 8.8:11',
      '0.2:12 2.2:16 4.2:19 6.2:24 8.4:23 12.4:21', '0.4:19 4.2:18 6.2:19 8.8:23', '0.2:21 2.2:19 4.2:17 6.2:14 8.4:12 12.4:11', '0.8:12 8.8:7']) },
  // Cœur de la Nuée : do mineur harmonique, marche épique avec contre-chant
  heart: { bpm: 120, root: 48, drums: 'march', bass: 'pump', arp: 'up16', lead: 'saw', form: [3, 1, 3, 2],
    chords: [[0, 3, 7], [-4, 0, 3], [5, 8, 12], [-5, -1, 2], [0, 3, 7], [3, 7, 10], [-4, 0, 3], [-5, -1, 2, 5]],
    melody: mel(['0.6:12 6.2:11 8.4:12 12.4:15', '0.6:12 6.2:8 8.8:7', '0.6:17 6.2:15 8.4:17 12.4:20', '0.12:19 12.4:23',
      '0.6:24 6.2:23 8.4:24 12.4:27', '0.6:26 6.2:22 8.8:19', '0.4:20 4.4:24 8.4:23 12.4:20', '0.16:19']),
    counter: mel(['0.8:3 8.8:7', '0.8:0 8.8:3', '0.8:5 8.8:8', '0.8:2 8.8:-1', '0.8:3 8.8:7', '0.8:7 8.8:10', '0.8:3 8.8:0', '0.8:-1 8.8:2']) },
};
// Morceau par nom de piste (monde) avec transposition et tempo propres
const TRACKS = {
  title: ['astral', 0, 0], menu: ['astral', 0, 0],
  nebula: ['hero', 0, 0], coral: ['groove', 0, 0], amber: ['dark', 2, 0], swamp: ['swamp', 0, 0], glacier: ['bright', 0, 0],
  reef: ['reef', 0, 0], volcano: ['volcano', 0, 0], hive: ['hive', 0, 0], dunes: ['dunes', 0, 0], quantum: ['quantum', 0, 0],
  spores: ['spores', 0, 0], heart: ['heart', 0, 0], boss: ['boss', 0, 0], boss2: ['boss', 3, -6], bonus: ['bright', 5, 6], challenge: ['dark', 3, 6],
};

const N = (m) => 440 * Math.pow(2, (m - 69) / 12);

// ---------- Chaîne de mixage ----------
let bus = null;
function makeBus() {
  const c = A.ctx;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -18; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
  const master = c.createGain(); master.gain.value = 0.9;
  const tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 8500; tone.Q.value = 0.4;
  const shelf = c.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 3800; shelf.gain.value = -5;
  const warm = c.createBiquadFilter(); warm.type = 'lowshelf'; warm.frequency.value = 160; warm.gain.value = 2.5;
  master.connect(tone); tone.connect(shelf); shelf.connect(warm); warm.connect(comp); comp.connect(A.music);
  // Réverbération (réponse impulsionnelle générée)
  const len = Math.floor(c.sampleRate * 1.8);
  const ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  const verb = c.createConvolver(); verb.buffer = ir;
  const verbIn = c.createGain(); verbIn.gain.value = 0.38;
  verbIn.connect(verb); verb.connect(master);
  // Écho stéréo (ping-pong)
  const dIn = c.createGain(); dIn.gain.value = 0.2;
  const dl = c.createDelay(1.5), dr = c.createDelay(1.5), fb = c.createGain(); fb.gain.value = 0.3;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
  const merger = c.createChannelMerger(2);
  dIn.connect(dl); dl.connect(lp); lp.connect(dr); dr.connect(fb); fb.connect(dl);
  lp.connect(merger, 0, 0); dr.connect(merger, 0, 1); merger.connect(master);
  bus = { master, tone, verbIn, dIn, dl, dr };
}

function layersFor(c) {
  const L = {};
  for (const k of ['pad', 'bass', 'drums', 'arp', 'lead']) { L[k] = c.createGain(); L[k].gain.value = 0; }
  L.duck = c.createGain(); L.duck.gain.value = 1;
  L.pad.connect(L.duck); L.bass.connect(L.duck); L.arp.connect(L.duck);
  L.duck.connect(bus.master); L.drums.connect(bus.master); L.lead.connect(bus.master);
  L.pad.connect(bus.verbIn); L.lead.connect(bus.verbIn); L.arp.connect(bus.dIn); L.lead.connect(bus.dIn); L.drums.connect(bus.verbIn);
  return L;
}

export const music = {
  name: null, s: null, bpm: 120, sd: 0.125, step: 0, nextTime: 0, t0: 0, p0: 0, tr: 0,
  timer: null, layers: null, intensity: 0.6,

  play(name, force = false) {
    // menus : toujours à pleine énergie (sinon on héritait de l'intensité basse d'une fin de partie)
    if (name === 'menu' || name === 'title') this.setIntensity(0.85);
    if (this.name === name && !force && this.s) return;
    const T = TRACKS[name] || TRACKS.nebula;
    // même morceau (ex. titre -> accueil) : on continue sans couper
    if (!force && this.s && this.s === SONGS[T[0]] && this.tr === T[1] && this.bpm === this.s.bpm + T[2]) { this.name = name; return; }
    this.stopLayers();
    this.name = name;
    this.s = SONGS[T[0]];
    this.tr = T[1];
    this.bpm = this.s.bpm + T[2];
    this.sd = 60 / this.bpm / 4;
    this.step = 0;
    if (name === 'menu' || name === 'title') this.intensity = 0.85;
    this.p0 = performance.now() / 1000 + 0.1;
    if (A.ctx) this.begin();
    if (!this.timer) this.timer = setInterval(() => this.tick(), 25);
  },
  begin() {
    const c = A.ctx;
    if (!bus) makeBus();
    this.layers = layersFor(c);
    this.nextTime = c.currentTime + 0.1;
    this.t0 = this.nextTime - this.step * this.sd;
    // ouverture progressive du filtre (intro « produite »)
    const t = c.currentTime;
    bus.tone.frequency.cancelScheduledValues(t);
    bus.tone.frequency.setValueAtTime(500, t);
    bus.tone.frequency.exponentialRampToValueAtTime(8500, t + this.sd * 16 * 2);
    bus.dl.delayTime.setValueAtTime(this.sd * 3, t);
    bus.dr.delayTime.setValueAtTime(this.sd * 3, t);
    this.applyIntensity(true);
  },
  stopLayers() {
    if (this.layers && A.ctx) {
      const L = this.layers, t = A.ctx.currentTime;
      for (const k in L) L[k].gain.setTargetAtTime(0, t, 0.12);
      setTimeout(() => { for (const k in L) { try { L[k].disconnect(); } catch (_) { /* */ } } }, 1500);
    }
    this.layers = null;
  },
  stop() { this.stopLayers(); this.name = null; this.s = null; },
  setIntensity(v) { if (Math.abs(v - this.intensity) > 0.02) { this.intensity = v; this.applyIntensity(); } },
  applyIntensity(now) {
    if (!this.layers || !A.ctx) return;
    const i = this.intensity, t = A.ctx.currentTime, tc = now ? 0.01 : 0.5, hard = this.s && this.s.hard;
    const L = this.layers;
    L.pad.gain.setTargetAtTime(1, t, tc);
    L.arp.gain.setTargetAtTime(1, t, tc);
    L.bass.gain.setTargetAtTime(i > 0.1 || hard ? 1 : 0.4, t, tc);
    L.drums.gain.setTargetAtTime(i > 0.25 || hard ? 1 : 0.35, t, tc);
    L.lead.gain.setTargetAtTime(i > 0.3 || hard ? 1 : 0.5, t, tc);
  },
  beatPos() {
    const c = A.ctx;
    if (c && c.state === 'running' && this.layers) {
      const lat = (c.outputLatency || 0) + (c.baseLatency || 0);
      return (c.currentTime - lat - this.t0) / (this.sd * 4);
    }
    return (performance.now() / 1000 - this.p0) / (60 / (this.bpm || 120));
  },
  tick() {
    const c = A.ctx;
    if (!c || !this.s) return;
    if (!this.layers) this.begin();
    if (c.state !== 'running') return;
    if (this.nextTime < c.currentTime - 0.2) { this.nextTime = c.currentTime + 0.05; this.t0 = this.nextTime - this.step * this.sd; }
    const on = A.settings && A.settings.music.on && A.settings.master.on;
    while (this.nextTime < c.currentTime + 0.14) {
      if (on) this.playStep(this.step, this.nextTime);
      this.nextTime += this.sd;
      this.step++;
    }
  },
  playStep(step, t) {
    const S = this.s, L = this.layers, sd = this.sd, tr = this.tr;
    const st = step % 16, bar = Math.floor(step / 16), b8 = bar % 8, sec = Math.floor(bar / 8);
    const intro = bar < (S.intro ?? 2);
    const root = S.root + tr;
    const chord = S.chords[b8].map((x) => root + x);
    // Nappe : un accord par mesure
    if (st === 0) { pad(t, chord.map((m) => m + 12), sd * 16, L.pad, S.lead === 'bell' ? 0.05 : 0.04); if (b8 === 0 && sec > 0 && sec % 2 === 0) crash(t, L.drums); }
    // Pont : toutes les 4 sections, 4 mesures sans grosse caisse ni basse, avec montée
    const phase = S.form ? S.form[sec % S.form.length] : sec % 4;
    const brk = phase === 2 && b8 < 4 && !S.hard;
    if (brk && b8 === 3 && st === 0) riser(t, sd * 16, L.drums);
    // Basse
    if (!intro && !brk) bassLine(S.bass, st, t, chord[0] + (S.bassOct ?? -12), chord, sd, L.bass, b8);
    // Batterie (+ pompe sur la grosse caisse)
    if (brk) { if (st % 2 === 0) hat(t, L.drums, 0.03); if (b8 === 3 && st >= 8) snare(t, L.drums, 0.05 + (st - 8) * 0.025); }
    else if (!intro || S.drums === 'half') drums(S.drums, st, t, L, b8, this.intensity, sd);
    // Forme en 4 sections (32 mesures) : 0 = groove sans thème, 1 = thème doux,
    // 2 = pont (écho du thème, notes longues seulement), 3 = refrain. Le thème ne tourne donc pas en boucle.
    // refrain : accords plaqués sur les contretemps + contre-chant grave (plus de corps, plus d'élan)
    if (S.stabs && phase === 3 && !brk && !intro && st % 4 === 2) for (const m of chord) lead('pluck', t, m + 12, sd * 0.9, L.arp, 0.32);
    if (S.counter && phase === 3 && bar >= 1) { const ms = b8 * 16 + st; for (const [s0, len, semi] of S.counter) if (s0 === ms) lead(S.lead === 'flute' ? 'flute' : 'square', t, root + semi, len * sd * 0.92, L.lead, 0.42); }
    // Arpège : présent surtout quand le thème se tait, motif qui change d'une section à l'autre
    const arpStyle = phase === 2 ? (S.arp === 'gate16' ? 'gate16' : 'chill8') : S.arp;
    if (phase === 0 || phase === 2 || st % 2 === 0) arp(arpStyle, st, t, chord, sd, L.arp, step, phase === 1 || phase === 3 ? 0.55 : 1);
    // Mélodie (une octave plus bas qu'avant : plus chaude, moins perçante)
    if (bar >= (S.intro ?? 2)) {
      const ms = b8 * 16 + st, lo = S.hard ? 12 : 0;
      for (const [s0, len, semi] of S.melody) {
        if (s0 !== ms) continue;
        if (phase === 3) lead(S.lead, t, root + lo + semi, len * sd * 0.95, L.lead, 1);
        else if (phase === 1) lead(SOFT.has(S.lead) ? S.lead : 'pluck', t, root + lo + semi, len * sd * 0.9, L.lead, 0.75);
        else if (phase === 2 && len >= 4 && !S.hard) lead('bell', t, root + semi, len * sd, L.lead, 0.55);
      }
    }
  },
};

// ---------- Instruments ----------
const SOFT = new Set(['bell', 'flute', 'oud', 'fm']);
function env(g, t, a, peak, hold, rel) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  if (hold > a) g.gain.setValueAtTime(peak, t + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(hold, a) + rel);
}
function osc(type, f, t, dur, dest, det = 0) { const o = A.ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(dest); o.start(t); o.stop(t + dur + 0.05); return o; }
function noiseSrc(t, dur, dest) { const n = A.ctx.createBufferSource(); n.buffer = A.noise; n.loop = true; n.connect(dest); n.start(t, Math.random() * 0.8); n.stop(t + dur + 0.05); return n; }

function pad(t, notes, dur, dest, v) {
  const c = A.ctx;
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.6;
  f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2000, t + dur * 0.5); f.frequency.linearRampToValueAtTime(1100, t + dur);
  const g = c.createGain(); env(g, t, Math.min(0.5, dur * 0.25), v, dur * 0.8, dur * 0.45);
  f.connect(g); g.connect(dest);
  for (const m of notes) for (const d of [-10, 10]) osc('sawtooth', N(m), t, dur * 1.25, f, d);
}
function bassNote(t, m, dur, dest, soft) {
  const c = A.ctx;
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = soft ? 1 : 6;
  f.frequency.setValueAtTime(soft ? 700 : 1400, t); f.frequency.exponentialRampToValueAtTime(soft ? 300 : 190, t + Math.min(dur, 0.3));
  const g = c.createGain(); env(g, t, 0.006, soft ? 0.2 : 0.22, dur * 0.7, 0.08);
  osc(soft ? 'triangle' : 'sawtooth', N(m), t, dur + 0.1, f);
  const sub = c.createGain(); sub.gain.value = 0.7; osc('sine', N(m - 12 + 12), t, dur + 0.1, sub); sub.connect(f);
  f.connect(g); g.connect(dest);
}
function bassLine(style, st, t, r, chord, sd, dest, b8) {
  if (style === 'pump') { if (st % 2 === 0) bassNote(t, r + (st % 4 === 2 ? 12 : 0), sd * 1.6, dest); }
  else if (style === 'groove') { const pat = { 0: 0, 3: 0, 6: 12, 8: 7, 10: 0, 11: 10, 14: 12 }; if (pat[st] !== undefined) bassNote(t, r + pat[st], sd * (st === 0 ? 2.5 : 1.4), dest); }
  else if (style === 'drive') { bassNote(t, r + (st === 14 && b8 % 2 ? 12 : 0), sd * 0.9, dest); }
  else if (style === 'long') { if (st === 0) bassNote(t, r, sd * 12, dest, true); if (st === 12) bassNote(t, r + 7, sd * 4, dest, true); }
  else if (style === 'walk') { if (st % 4 === 0) bassNote(t, r + [0, 7, 12, b8 % 2 ? 10 : 9][st / 4], sd * 3.4, dest, true); }
  else if (style === 'octave') { bassNote(t, r + (st % 2 ? 12 : 0), sd * 0.8, dest); }
  else if (style === 'sub') { if (st === 0) bassNote(t, r, sd * 7.5, dest, true); if (st === 8) bassNote(t, r + (b8 % 2 ? 5 : 7), sd * 7.5, dest, true); }
}
function arp(style, st, t, chord, sd, dest, step, vel = 1) {
  const tones = [chord[0], chord[1], chord[2], chord[0] + 12, chord[1] + 12, chord[2] + 12, chord[0] + 24];
  let m = null;
  if (style === 'up16') m = tones[step % 6];
  else if (style === 'updown8') { if (st % 2 === 0) m = tones[[0, 1, 2, 3, 4, 3, 2, 1][(st / 2) % 8]]; }
  else if (style === 'gate16') m = (st % 4 === 3 ? chord[1] : chord[0]) + 12 + (st % 8 === 6 ? 7 : 0);
  else if (style === 'chill8') { if (st % 2 === 0) m = tones[[0, 2, 4, 1, 3, 5, 2, 4][(st / 2) % 8]] + 12; }
  else if (style === 'tri3') m = tones[step % 3] + 12 + (step % 12 === 9 ? 12 : 0); // 3 contre 4
  else if (style === 'random') { const hh = Math.imul(step + 7, 2654435761) >>> 0; if (hh % 3) m = tones[hh % 7] + (hh % 5 === 0 ? 12 : 0); }
  else if (style === 'bloom') { if (st % 4 === 0) m = tones[[0, 3, 1, 4][st / 4]] + 12; }
  if (m === null) return;
  const c = A.ctx;
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2;
  f.frequency.setValueAtTime(style === 'chill8' ? 1800 : 2000, t); f.frequency.exponentialRampToValueAtTime(380, t + sd * 1.4);
  const soft = style === 'chill8' || style === 'bloom', long = style === 'bloom' ? 3 : 1;
  const g = c.createGain(); env(g, t, 0.005, (style === 'gate16' || style === 'tri3' ? 0.042 : style === 'random' ? 0.038 : 0.05) * vel * (0.85 + Math.random() * 0.25), 0.01, sd * 1.3 * long);
  osc(soft ? 'triangle' : style === 'random' ? 'square' : 'sawtooth', N(m), t, sd * 1.5 * long, f);
  f.connect(g); g.connect(dest);
}
function lead(kind, t, m, dur, dest, vel) {
  const c = A.ctx;
  const g = c.createGain();
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.2;
  f.connect(g); g.connect(dest);
  if (kind === 'bell') {
    env(g, t, 0.005, 0.11 * vel, 0.02, Math.max(0.6, dur));
    f.frequency.value = 6000;
    osc('sine', N(m), t, dur + 1, f); const h = c.createGain(); h.gain.value = 0.35; h.connect(f); osc('sine', N(m) * 3.01, t, 0.6, h);
    return;
  }
  if (kind === 'flute') {
    // flûte : attaque douce, souffle, vibrato
    env(g, t, 0.06, 0.1 * vel, Math.max(0.08, dur - 0.08), 0.25);
    f.frequency.value = 3200;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(dur > 0.3 ? 12 : 0, t + Math.min(0.5, dur));
    lfo.connect(lg); lfo.start(t); lfo.stop(t + dur + 0.4);
    const o = osc('sine', N(m), t, dur + 0.3, f); lg.connect(o.detune);
    const h2 = c.createGain(); h2.gain.value = 0.18; h2.connect(f); osc('triangle', N(m) * 2, t, dur + 0.3, h2);
    const bf = c.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = N(m) * 2; bf.Q.value = 3;
    const bg = c.createGain(); env(bg, t, 0.02, 0.05 * vel, 0.03, 0.12); bf.connect(bg); bg.connect(dest); noiseSrc(t, 0.2, bf);
    return;
  }
  if (kind === 'oud') {
    // oud : corde pincée, légère glissade vers la note
    env(g, t, 0.003, 0.09 * vel, 0.01, Math.min(0.45, dur * 0.8 + 0.1));
    f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 1.1;
    for (const d of [-5, 5]) { const o = osc(d < 0 ? 'square' : 'sawtooth', N(m), t, dur + 0.4, f, d); o.detune.setValueAtTime(d - 40, t); o.detune.linearRampToValueAtTime(d, t + 0.04); }
    return;
  }
  if (kind === 'fm') {
    // cloche FM métallique (l'indice de modulation retombe)
    env(g, t, 0.004, 0.085 * vel, 0.02, Math.max(0.35, Math.min(1.2, dur)));
    f.frequency.value = 7000;
    const car = osc('sine', N(m), t, dur + 1, f), mo = c.createOscillator(), mg = c.createGain();
    mo.frequency.value = N(m) * 2.005; mg.gain.setValueAtTime(N(m) * 3.2, t); mg.gain.exponentialRampToValueAtTime(N(m) * 0.25, t + 0.5);
    mo.connect(mg); mg.connect(car.frequency); mo.start(t); mo.stop(t + dur + 1);
    return;
  }
  if (kind === 'pluck') {
    env(g, t, 0.004, 0.075 * vel, 0.02, Math.min(0.5, dur));
    f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(450, t + 0.3);
    osc('sawtooth', N(m), t, dur + 0.5, f); osc('sawtooth', N(m), t, dur + 0.5, f, 9);
    return;
  }
  const v = (kind === 'square' ? 0.06 : 0.058) * vel;
  env(g, t, 0.018, v, Math.max(0.04, dur - 0.05), 0.2);
  f.frequency.setValueAtTime(kind === 'square' ? 2000 : 2600, t); f.frequency.linearRampToValueAtTime(kind === 'square' ? 1500 : 1900, t + Math.max(0.05, dur));
  // vibrato qui arrive après l'attaque
  const lfo = c.createOscillator(), lg = c.createGain();
  lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(dur > 0.3 ? 9 : 0, t + Math.min(0.4, dur));
  lfo.connect(lg); lfo.start(t); lfo.stop(t + dur + 0.3);
  const dets = kind === 'square' ? [-6, 6] : [-9, 9];
  for (const d of dets) { const o = osc(kind === 'square' ? 'square' : 'sawtooth', N(m), t, dur + 0.25, f, d); lg.connect(o.detune); }
  if (kind === 'saw') { const s2 = c.createGain(); s2.gain.value = 0.45; s2.connect(f); osc('triangle', N(m - 12), t, dur + 0.2, s2); }
}
function kick(t, L) {
  const c = A.ctx;
  const g = c.createGain(); env(g, t, 0.003, 0.9, 0.02, 0.32);
  const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.11);
  o.connect(g); g.connect(L.drums); o.start(t); o.stop(t + 0.42);
  const ck = c.createBiquadFilter(); ck.type = 'highpass'; ck.frequency.value = 3000;
  const cg = c.createGain(); env(cg, t, 0.001, 0.25, 0.002, 0.015); ck.connect(cg); cg.connect(L.drums); noiseSrc(t, 0.03, ck);
  // pompe (sidechain)
  L.duck.gain.cancelScheduledValues(t); L.duck.gain.setValueAtTime(0.35, t); L.duck.gain.linearRampToValueAtTime(1, t + 0.22);
}
function snare(t, dest, v) {
  const c = A.ctx;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.7;
  const g = c.createGain(); env(g, t, 0.002, v, 0.01, 0.17); f.connect(g); g.connect(dest); noiseSrc(t, 0.25, f);
  const g2 = c.createGain(); env(g2, t, 0.002, v * 0.55, 0.01, 0.08); g2.connect(dest);
  const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(205, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.07); o.connect(g2); o.start(t); o.stop(t + 0.12);
}
function clap(t, dest) {
  const c = A.ctx;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 1.2; f.connect(dest);
  const g = c.createGain(); g.connect(f);
  g.gain.setValueAtTime(0.0001, t);
  for (let i = 0; i < 3; i++) { const u = t + i * 0.011; g.gain.setValueAtTime(0.17, u); g.gain.exponentialRampToValueAtTime(0.02, u + 0.009); }
  g.gain.setValueAtTime(0.16, t + 0.033); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  noiseSrc(t, 0.2, g);
}
function hat(t, dest, v, open) {
  const c = A.ctx;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 7200; f.Q.value = 0.9;
  const g = c.createGain(); env(g, t, 0.001, v * 0.75 * (0.8 + Math.random() * 0.3), 0.002, open ? 0.2 : 0.03); f.connect(g); g.connect(dest); noiseSrc(t, open ? 0.3 : 0.06, f);
}
function crash(t, dest) {
  const c = A.ctx;
  const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 4500;
  const g = c.createGain(); env(g, t, 0.003, 0.045, 0.01, 1.4); f.connect(g); g.connect(dest); noiseSrc(t, 1.5, f);
}
function riser(t, dur, dest) {
  const c = A.ctx;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
  f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(9000, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.02);
  f.connect(g); g.connect(dest); noiseSrc(t, dur, f);
}
function tom(t, dest, f0, v) {
  const c = A.ctx, g = c.createGain(); env(g, t, 0.003, v, 0.02, 0.28);
  const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.6, t + 0.22);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.35);
}
function blip(t, dest, f0) {
  const c = A.ctx, g = c.createGain(); env(g, t, 0.001, 0.035, 0.01, 0.03);
  const o = c.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.5, t + 0.04);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.06);
}
function drums(style, st, t, L, b8, inten, sd) {
  const D = L.drums;
  const fill = b8 === 7 && st >= 12;
  if (style === 'four') {
    if (st % 4 === 0) kick(t, L);
    if (st === 4 || st === 12) { snare(t, D, 0.24); clap(t, D); }
    if (st % 4 === 2) hat(t, D, 0.07, st === 14 && b8 % 2 === 1);
    else if (inten > 0.75 && st % 2 === 1) hat(t, D, 0.018);
    if (fill && st % 1 === 0 && st !== 12) snare(t, D, 0.1 + (st - 12) * 0.04);
  } else if (style === 'break') {
    if (st === 0 || st === 7 || st === 10) kick(t, L);
    if (st === 4 || st === 12) snare(t, D, 0.26);
    hat(t, D, st % 2 ? 0.022 : 0.05, st === 6);
    if (fill && st > 12) snare(t, D, 0.12);
  } else if (style === 'half') {
    if (st === 0 || st === 10) kick(t, L);
    if (st === 8) { snare(t, D, 0.16); clap(t, D); }
    if (st % 2 === 0) hat(t, D, 0.035);
  } else if (style === 'tribal') {
    if (st === 0 || st === 10) kick(t, L);
    if (st === 3 || st === 11) tom(t, D, 105, 0.42);
    if (st === 6 || st === 14 || (fill && st === 15)) tom(t, D, 165, 0.34);
    if (st === 12) snare(t, D, 0.13);
    if (st % 2 === 0) hat(t, D, st % 4 === 2 ? 0.05 : 0.025);
  } else if (style === 'shuffle') {
    if (st === 0 || st === 10) kick(t, L);
    if (st === 4 || st === 12) snare(t, D, 0.2);
    if (st % 4 === 0) hat(t, D, 0.045); else if (st % 4 === 3) hat(t, D, 0.032); // croches ternaires
    if (fill && st === 15) snare(t, D, 0.12);
  } else if (style === 'glitch') {
    if (st === 0 || st === 5 || st === 10 || (st === 13 && b8 % 2 === 0)) kick(t, L);
    if (st === 4 || st === 12) { snare(t, D, 0.22); clap(t, D); }
    hat(t, D, st % 3 === 0 ? 0.045 : 0.018);
    if (st === 15 && b8 % 2) for (let i = 1; i < 3; i++) hat(t + i * sd / 3, D, 0.04);
    if (st === 6 || st === 14) blip(t, D, b8 % 2 ? 2600 : 1800);
  } else if (style === 'march') {
    if (st === 0 || st === 8) kick(t, L);
    if (st === 4 || st === 12) { snare(t, D, 0.24); clap(t, D); }
    if (st === 10 || st === 11 || (b8 % 2 && (st === 14 || st === 15))) snare(t, D, 0.06);
    if (st === 2 || st === 6) tom(t, D, 90, 0.3);
    if (st % 2 === 0) hat(t, D, 0.03);
  } else if (style === 'boss') {
    if ([0, 3, 6, 8, 11, 14].includes(st)) kick(t, L);
    if (st === 4 || st === 12) { snare(t, D, 0.28); clap(t, D); }
    hat(t, D, st % 2 ? 0.024 : 0.055);
    if (fill) snare(t, D, 0.14);
  }
}

export const TRACK_NAMES = Object.keys(TRACKS);
