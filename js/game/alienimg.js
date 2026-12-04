// =====================================================================
//  ALIENS PEINTS — les aliens fournis en images remplacent le rendu sculpté.
//  • taille calée sur le cercle de tir de l'alien (w = largeur du dessin, en rayons) ;
//  • teinte du monde : les néons prennent la couleur du monde (mode « teinte » : le métal gris reste gris) ;
//  • ailes découpées qui battent, rotation lente, apparition hors du trou (Fouisseur) ;
//  • flash blanc à l'impact, lueur qui respire, élites en doré.
//  Coordonnées : pixels du dessin d'origine (1024 × 1024).
// =====================================================================
import { ctx, view, setRTS } from '../engine/renderer.js';
import { TAU, rgba } from '../engine/math.js';

const M = (pts, cx) => pts.map(([x, y]) => [2 * cx - x, y]);
// Rampeur : 4 pattes à gauche (découpées), copiées en miroir à droite ; une patte sur deux en avance (marche alternée)
function legs() {
  const L = [
    [[[150, 215], [345, 215], [365, 250], [358, 300], [360, 345], [365, 380], [300, 382], [150, 372]], [356, 360]],
    [[[140, 378], [365, 378], [352, 400], [350, 470], [372, 505], [368, 528], [300, 530], [240, 538], [200, 548], [140, 556]], [362, 490]],
    [[[140, 556], [200, 548], [240, 538], [300, 530], [368, 528], [372, 560], [378, 600], [385, 650], [390, 665], [330, 672], [265, 680], [215, 720], [140, 735]], [375, 610]],
    [[[140, 735], [215, 720], [265, 680], [330, 672], [390, 665], [432, 684], [440, 722], [400, 760], [350, 800], [345, 900], [140, 900]], [430, 705]],
  ];
  return L.flatMap(([poly, [px, py]], i) => {
    const o = { side: 1, base: 0, amp: 0.12, sp: 12, ph: i % 2 ? Math.PI : 0 };
    return [{ ...o, poly, pivot: [px, py] }, { ...o, poly: M(poly, 512), pivot: [1024 - px, py] }];
  });
}
// Lanceur : pince du coin haut-gauche (lame du haut + lame de gauche), recopiée en miroir sur les 4 coins
function pincers() {
  const UB = [[205, 185], [300, 192], [400, 238], [400, 262], [372, 278], [340, 270], [300, 252], [262, 238], [232, 222], [210, 205]];
  const VB = [[188, 212], [218, 212], [240, 255], [258, 285], [266, 320], [290, 345], [302, 372], [292, 396], [255, 396], [225, 360], [200, 300], [186, 250]];
  const out = [];
  for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const tp = ([x, y]) => [fx ? 1024 - x : x, fy ? 1014 - y : y], s = fx ^ fy ? -1 : 1;
    const o = { base: 0, amp: 0.05, sp: 3, open: 0.38 };
    out.push({ ...o, poly: UB.map(tp), pivot: tp([362, 266]), side: s }, { ...o, poly: VB.map(tp), pivot: tp([272, 360]), side: -s });
  }
  return out;
}
// ouverture des pinces : pendant la charge (1 s), tenue pendant le tir du laser, puis refermeture
function lanceurOpen(e) {
  const c = e.data.charge;
  if (c === undefined) return 0;
  return c > 0 ? Math.min(1, (1 - c) * 4) : Math.max(0, Math.min(1, (c + 0.85) / 0.3));
}
export const ALIEN_IMG = {
  // Bulle à pièces : boule dorée bourrée de pièces (pas de teinte : l'or reste or)
  bulle: { src: 'assets/aliens/bulle.png', glow: 'assets/aliens/bulle-glow.png', c: [512, 509], span: [44, 980], w: 2.4, tint: false, spin: 0.5, pulse: true },
  // Mante : insecte de face, 4 ailes qui battent
  mante: {
    src: 'assets/aliens/mante.png', glow: 'assets/aliens/mante-glow.png', c: [470, 520], span: [146, 908], w: 3.2, tint: true,
    wings: [
      { poly: [[140, 70], [215, 85], [300, 160], [380, 260], [428, 345], [405, 398], [372, 430], [300, 425], [200, 378], [150, 332], [150, 300], [172, 290], [160, 200]], pivot: [415, 380], side: -1 },
      { poly: [[906, 92], [880, 150], [800, 250], [890, 338], [896, 356], [860, 382], [760, 420], [622, 446], [598, 420], [578, 398], [592, 360], [650, 290], [760, 190], [852, 118]], pivot: [592, 398], side: 1 },
    ],
  },
  // Tourelle-bulbe : tourne pour viser le joueur (canon dessiné vers le bas), posée sur un socle
  tourelle: { src: 'assets/aliens/tourelle.png', glow: 'assets/aliens/tourelle-glow.png', c: [512, 470], span: [163, 861], w: 2.6, tint: true, aim: true, socket: true },
  // Globule : l'œil hérissé de pointes, l'alien de base
  globule: { src: 'assets/aliens/globule.png', glow: 'assets/aliens/globule-glow.png', c: [512, 482], span: [31, 993], w: 3.1, tint: true, pulse: true },
  // Scindeur : deux carapaces qui s'écartent et se referment (il se divise en mourant)
  scindeur: {
    src: 'assets/aliens/scindeur.png', glow: 'assets/aliens/scindeur-glow.png', c: [512, 512], span: [68, 955], w: 2.4, tint: true,
    wings: [
      { poly: [[80, 330], [150, 170], [260, 95], [402, 78], [398, 180], [330, 282], [290, 380], [276, 500], [290, 640], [330, 762], [402, 882], [384, 962], [250, 902], [130, 772], [75, 602], [66, 452]], slide: 9, side: -1, sp: 3 },
      { poly: M([[80, 330], [150, 170], [260, 95], [402, 78], [398, 180], [330, 282], [290, 380], [276, 500], [290, 640], [330, 762], [402, 882], [384, 962], [250, 902], [130, 772], [75, 602], [66, 452]], 512), slide: 9, side: 1, sp: 3 },
    ],
  },
  // Dardeur : flèche blindée qui s'oriente dans le sens de son piqué
  dardeur: { src: 'assets/aliens/dardeur.png', glow: 'assets/aliens/dardeur-glow.png', c: [512, 505], span: [113, 909], w: 3.3, tint: true },
  // Pollinisateur : abeille qui soigne, 4 ailes qui battent
  pollen: {
    src: 'assets/aliens/pollen.png', glow: 'assets/aliens/pollen-glow.png', c: [512, 500], span: [91, 938], w: 4.2, tint: true,
    wings: [
      { poly: [[92, 102], [180, 98], [300, 178], [398, 300], [428, 400], [424, 470], [392, 492], [300, 482], [200, 472], [138, 432], [150, 380], [228, 352]], pivot: [420, 445], side: -1 },
      { poly: M([[92, 102], [180, 98], [300, 178], [398, 300], [428, 400], [424, 470], [392, 492], [300, 482], [200, 472], [138, 432], [150, 380], [228, 352]], 512), pivot: [604, 445], side: 1 },
    ],
  },
  // Glouton : boule gloutonne dans son armure, gueule grande ouverte (il gobe tes pièces) ; mâchoire qui claque
  glouton: { src: 'assets/aliens/glouton.png', glow: 'assets/aliens/glouton-glow.png', c: [512, 512], span: [147, 876], w: 2.7, tint: true, chomp: true },
  // Tournoyeur : shuriken à 5 lames et œil central ; il tourne sur lui-même (rotation donnée par le jeu)
  tournoyeur: { src: 'assets/aliens/tournoyeur.png', glow: 'assets/aliens/tournoyeur-glow.png', c: [512, 512], span: [96, 960], w: 3.2, tint: true },
  // Fouisseur : boule blindée à griffes qui sort de son trou (au sol)
  fouisseur: { src: 'assets/aliens/fouisseur.png', glow: 'assets/aliens/fouisseur-glow.png', c: [512, 512], span: [78, 944], w: 2.6, tint: true, burrow: true, wobble: 0.08 },
  // Raie : raie manta blindée (tête vers le bas, sens de la nage) ; les ailes battent lentement, la queue ondule
  raie: {
    src: 'assets/aliens/raie.png', glow: 'assets/aliens/raie-glow.png', c: [512, 590], span: [57, 966], w: 3.4, tint: true,
    wings: [
      { poly: [[440, 20], [570, 20], [570, 398], [440, 398]], pivot: [512, 400], side: 1, base: 0, amp: 0.12, sp: 2.6 },
      { poly: [[0, 290], [432, 290], [432, 980], [0, 980]], pivot: [432, 600], flap: 0.24, sp: 3.6 },
      { poly: [[1024, 290], [592, 290], [592, 980], [1024, 980]], pivot: [592, 600], flap: 0.24, sp: 3.6 },
    ],
  },
  // Géode : géode de cristal posée au sol (lâche des cristaux) ; garde son bleu cristal
  geode: { src: 'assets/aliens/geode.png', glow: 'assets/aliens/geode-glow.png', c: [512, 520], span: [143, 879], w: 2.5, tint: false, socket: true, pulse: true },
  // Cuirassé : colosse blindé ; tant que son armure tient, un bouclier l'entoure, puis ses néons grésillent
  cuirasse: { src: 'assets/aliens/cuirasse.png', glow: 'assets/aliens/cuirasse-glow.png', c: [512, 480], span: [48, 976], w: 3.3, tint: true, armor: true, wobble: 0.05 },
  // Spectre : casque fantôme au cœur lumineux ; ses voiles ondoient (il apparaît et disparaît, géré par le jeu)
  spectre: { src: 'assets/aliens/spectre.png', glow: 'assets/aliens/spectre-glow.png', c: [512, 420], span: [302, 721], w: 2.2, tint: true, wave: [540, 34, 4.2, 875] },
  // Spore : bulle de spores dans son anneau ; elle éclate en orbes si on la frôle
  spore: { src: 'assets/aliens/spore.png', glow: 'assets/aliens/spore-glow.png', c: [508, 502], span: [68, 949], w: 2.6, tint: true, pulse: true, spin: 0.35 },
  // Nautile : coquille blindée qui tourne sur sa spirale en crachant ses orbes (rotation donnée par le jeu)
  nautile: { src: 'assets/aliens/nautile.png', glow: 'assets/aliens/nautile-glow.png', c: [450, 500], span: [76, 965], w: 3.0, tint: true },
  // Méduse : cloche qui palpite, tentacules qui ondoient
  meduse: { src: 'assets/aliens/meduse.png', glow: 'assets/aliens/meduse-glow.png', c: [512, 330], span: [200, 838], w: 2.6, tint: true, pulse: true, wave: [420, 30, 3.2, 900] },
  // Cristallier : raie de cristal ; reste droite (pas de toupie) et bat lentement des ailes
  cristallier: {
    src: 'assets/aliens/cristallier.png', glow: 'assets/aliens/cristallier-glow.png', c: [512, 440], span: [39, 984], w: 3.9, tint: true, upright: true,
    wings: [
      { poly: [[0, 120], [345, 120], [345, 660], [0, 660]], pivot: [345, 420], flap: 0.16, sp: 2.4 },
      { poly: M([[0, 120], [345, 120], [345, 660], [0, 660]], 512), pivot: [679, 420], flap: 0.16, sp: 2.4 },
    ],
  },
  // Canon lourd : tourelle au sol qui vise le joueur (canon dessiné vers le bas) et recule à chaque tir
  canon: { src: 'assets/aliens/canon.png', glow: 'assets/aliens/canon-glow.png', c: [512, 420], span: [200, 821], w: 2.7, tint: true, aim: true, socket: true, recoil: 40 },
  // Phasme : insecte qui se téléporte ; pattes qui s'agitent, image qui « glitche » pendant le saut
  phasme: {
    src: 'assets/aliens/phasme.png', glow: 'assets/aliens/phasme-glow.png', c: [512, 420], span: [161, 862], w: 3.5, tint: true, glitch: true,
    wings: [
      { poly: [[40, 40], [345, 40], [345, 600], [400, 700], [470, 760], [470, 990], [40, 990]], pivot: [350, 420], side: -1, base: 0, amp: 0.07, sp: 7 },
      { poly: M([[40, 40], [345, 40], [345, 600], [400, 700], [470, 760], [470, 990], [40, 990]], 512), pivot: [674, 420], side: 1, base: 0, amp: 0.07, sp: 7 },
    ],
  },
  // Ver serpent : tête (dessinée de trois quarts, retournée pour rester à l'endroit), anneaux et queue orientés selon le trajet
  serpent: { src: 'assets/aliens/serpent.png', glow: 'assets/aliens/serpent-glow.png', c: [190, 505], span: [46, 321], w: 2.5, tint: true, rot0: -0.79, flipSide: true },
  serpentSeg: { src: 'assets/aliens/serpent-seg.png', glow: 'assets/aliens/serpent-seg-glow.png', c: [512, 512], span: [394, 629], w: 2.5, tint: true, headTint: true, alt: (e) => (e.data.last ? 'serpentQueue' : null) },
  serpentQueue: { src: 'assets/aliens/serpent-queue.png', glow: 'assets/aliens/serpent-queue-glow.png', c: [905, 425], span: [692, 982], w: 2.7, tint: true, headTint: true, rot0: 2.42 },
  // Faux-Trésor : coffre qui tombe comme un butin, tremble, puis s'ouvre sur le monstre qui claque des mâchoires
  mimique: { src: 'assets/aliens/mimique.png', glow: 'assets/aliens/mimique-glow.png', c: [512, 440], span: [279, 743], w: 2.6, tint: true, chomp: true, alt: (e) => (e.data.st === 'hide' || (e.data.st === 'reveal' && e.data.rt < 0.2) ? 'mimiqueCoffre' : null) },
  // Mortier : plate-forme d'artillerie ; elle s'écrase et son canon flamboie à chaque obus lancé
  mortier: { src: 'assets/aliens/mortier.png', glow: 'assets/aliens/mortier-glow.png', c: [510, 520], span: [266, 755], w: 2.8, tint: true, squash: (e) => e.data.rec || 0 },
  // Pondeuse : scarabée aux sacs d'œufs ; 4 ailes qui vrombissent, elle se contracte quand elle pond une larve
  pondeuse: {
    src: 'assets/aliens/pondeuse.png', glow: 'assets/aliens/pondeuse-glow.png', c: [512, 470], span: [33, 990], w: 3.6, tint: true, keepHue: [28, 72], pulse: true,
    squash: (e) => Math.max(0, ((e.data.cd ?? 0) - 2.1) / 0.3),
    wings: [
      { poly: [[20, 140], [120, 150], [230, 205], [300, 262], [335, 300], [318, 350], [290, 400], [268, 440], [256, 500], [258, 570], [200, 578], [110, 525], [100, 470], [60, 300]], pivot: [310, 380], side: -1, amp: 0.1, sp: 30 },
      { poly: M([[20, 140], [120, 150], [230, 205], [300, 262], [335, 300], [318, 350], [290, 400], [268, 440], [256, 500], [258, 570], [200, 578], [110, 525], [100, 470], [60, 300]], 512), pivot: [714, 380], side: 1, amp: 0.1, sp: 30 },
    ],
  },
  // Astéroïde : roche qui tourne (rotation donnée par le jeu) ; version riche couverte de cristaux cyan ; pas de teinte (vraie roche)
  asteroide: { src: 'assets/aliens/asteroide.png', glow: 'assets/aliens/asteroide-glow.png', c: [512, 512], span: [198, 826], w: 2.1, tint: false, alt: (e) => (e.data.rich ? 'asteroideRiche' : null) },
  asteroideRiche: { src: 'assets/aliens/asteroide-riche.png', glow: 'assets/aliens/asteroide-riche-glow.png', c: [512, 512], span: [198, 826], w: 2.1, tint: false },
  // Fleur-canon : bouton blindé fermé, qui s'ouvre en étoile (fondu + pétales qui s'écartent) pour tirer sa couronne de pétales
  fleurcanon: { src: 'assets/aliens/fleurcanon.png', glow: 'assets/aliens/fleurcanon-glow.png', c: [512, 512], span: [244, 780], w: 2.4, tint: true, socket: true, spin: 0.15, blend: { to: 'fleurcanonOuverte', k: (e) => e.data.open || 0 } },
  fleurcanonOuverte: { src: 'assets/aliens/fleurcanon-ouverte.png', glow: 'assets/aliens/fleurcanon-ouverte-glow.png', c: [512, 512], span: [244, 780], w: 2.4, tint: true, spin: 0.15 },
  // Nid : ruche au sol qui fait éclore des larves ; elle se contracte à chaque éclosion, rebords dorés conservés
  nid: { src: 'assets/aliens/nid.png', glow: 'assets/aliens/nid-glow.png', c: [512, 507], span: [102, 922], w: 2.3, tint: true, keepHue: [28, 72], socket: true, pulse: true, squash: (e) => Math.max(0, ((e.data.cd ?? 0) - 2.3) / 0.3) },
  // Canonnier : deux nacelles lance-missiles ; il se tasse et son cœur flamboie à chaque salve
  canonnier: { src: 'assets/aliens/canonnier.png', glow: 'assets/aliens/canonnier-glow.png', c: [512, 480], span: [118, 905], w: 2.8, tint: true, squash: (e) => e.data.rec || 0 },
  // Larve : bébé de la Pondeuse et du Nid ; tête vers le bas, la queue ondule pendant qu'elle fonce sur le joueur
  larve: { src: 'assets/aliens/larve.png', glow: 'assets/aliens/larve-glow.png', c: [512, 600], span: [329, 694], w: 1.9, tint: true, keepHue: [28, 72], wave: [140, 30, 11, 880, true] },
  mimiqueCoffre: { src: 'assets/aliens/mimique-coffre.png', glow: 'assets/aliens/mimique-coffre-glow.png', c: [512, 440], span: [279, 743], w: 2.6, tint: true, wobble: 0.1, shake: (e) => (e.data.st === 'reveal' ? 0.22 : 0) },
  // Émetteur IEM : la couronne à pointes et ses éclairs tournent avec ses salves, l'œil rouge reste fixe au centre
  emetteur: { src: 'assets/aliens/emetteur.png', glow: 'assets/aliens/emetteur-glow.png', c: [512, 511], span: [94, 929], w: 3.4, tint: true, keepIn: [512, 512, 95], upright: true, core: [512, 512, 242], turn: (e) => (e.data.a || 0) * 0.6, crackle: true },
  // Rampeur : araignée blindée au sol, tête dans le sens de la marche, 8 pattes qui avancent en alternance
  rampeur: { src: 'assets/aliens/rampeur.png', glow: 'assets/aliens/rampeur-glow.png', c: [512, 510], span: [153, 869], w: 3.0, tint: true, keepHue: [28, 72], wings: legs() },
  // Lanceur : sphère à cœur d'énergie ; les 4 pinces s'ouvrent et le cœur blanchit pendant qu'il charge son laser
  lanceur: { src: 'assets/aliens/lanceur.png', glow: 'assets/aliens/lanceur-glow.png', c: [512, 507], span: [198, 825], w: 2.9, tint: true, keepHue: [28, 72], upright: true, wings: pincers(), open: lanceurOpen, hot: lanceurOpen, spark: [512, 507, 115] },
};
export const hasAlienImage = (type) => !!ALIEN_IMG[type];

// ---------- Chargement ----------
const imgs = {};
function load(src) {
  let im = imgs[src];
  if (!im) { im = imgs[src] = new Image(); im.decoding = 'async'; im.src = src; }
  return im.complete && im.naturalWidth ? im : null;
}
export function preloadAlienImages(types) { for (const t of types || Object.keys(ALIEN_IMG)) { const D = ALIEN_IMG[t]; if (D) { load(D.src); load(D.glow); } } }

// ---------- Préparation (teinte + réduction à la taille d'affichage, en cache) ----------
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
// réduit une toile par étapes de moitié (réduction propre, sans scintillement)
function shrink(src, w, h) {
  let s = src;
  while (s.width / 2 > w * 1.1) { const c = cvs(s.width / 2, s.height / 2), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, c.width, c.height); s = c; }
  const c = cvs(w, h), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, c.width, c.height);
  return c;
}
function tinted(im, col, keep, keepIn) {
  const c = cvs(im.naturalWidth || im.width, im.naturalHeight || im.height), g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  if (!col) return c;
  const src = keep ? g.getImageData(0, 0, c.width, c.height).data : null;
  g.globalCompositeOperation = 'hue'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'source-over';
  // zone protégée (œil rouge de l'Émetteur) : disque recopié tel quel
  if (keepIn) { const s = c.width / 1024; g.save(); g.beginPath(); g.arc(keepIn[0] * s, keepIn[1] * s, keepIn[2] * s, 0, TAU); g.clip(); g.clearRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0); g.restore(); }
  // couleurs protégées (œil jaune, circuits dorés de la Pondeuse) : on reprend le pixel d'origine
  if (keep) {
    const out = g.getImageData(0, 0, c.width, c.height), d = out.data, [lo, hi] = keep;
    for (let i = 0; i < d.length; i += 4) {
      if (src[i + 3] < 8) continue;
      const r = src[i], gg = src[i + 1], b = src[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), ch = mx - mn;
      if (ch < 40) continue;
      let h = mx === r ? ((gg - b) / ch) % 6 : mx === gg ? (b - r) / ch + 2 : (r - gg) / ch + 4;
      h = (h * 60 + 360) % 360;
      if (h >= lo && h <= hi) { d[i] = r; d[i + 1] = gg; d[i + 2] = b; }
    }
    g.putImageData(out, 0, 0);
  }
  return c;
}
function polyPath(g, pts, k) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k))); g.closePath(); }
const cache = new Map();
function art(type, col, pxW) {
  const D = ALIEN_IMG[type], key = type + '|' + (col || '') + '|' + pxW;
  let A = cache.get(key);
  if (A) return A;
  const im = load(D.src), gl = load(D.glow);
  if (!im || !gl) return null;
  const k = im.naturalWidth / 1024;                         // le dessin peut être fourni réduit
  const full = tinted(im, D.tint ? col : null, D.keepHue, D.keepIn), glowT = tinted(gl, D.tint ? col : null, D.keepHue, D.keepIn);
  const out = pxW / ((D.span[1] - D.span[0]) * k);          // pixels affichés par pixel source
  const W = Math.round(full.width * out), H = Math.round(full.height * out);
  // ailes : découpées et retirées du corps
  const wings = (D.wings || []).map((w) => {
    const c = cvs(full.width, full.height), g = c.getContext('2d');
    polyPath(g, w.poly, k); g.clip(); g.drawImage(full, 0, 0);
    return { c: shrink(c, W, H), w };
  });
  let body = full;
  if (D.wings) { body = cvs(full.width, full.height); const g = body.getContext('2d'); g.drawImage(full, 0, 0); g.globalCompositeOperation = 'destination-out'; for (const w of D.wings) { polyPath(g, w.poly, k); g.fill(); } }
  const flash = cvs(full.width, full.height), fg = flash.getContext('2d');
  fg.drawImage(im, 0, 0); fg.globalCompositeOperation = 'source-in'; fg.fillStyle = '#ffffff'; fg.fillRect(0, 0, flash.width, flash.height);
  // cœur fixe (Émetteur) : disque central qui ne tourne pas avec le reste
  let core = null;
  if (D.core) { const cc = cvs(full.width, full.height), g = cc.getContext('2d'); g.beginPath(); g.arc(D.core[0] * k, D.core[1] * k, D.core[2] * k, 0, TAU); g.clip(); g.drawImage(full, 0, 0); core = shrink(cc, W, H); }
  A = { D, k, out, body: shrink(body, W, H), glow: shrink(glowT, W, H), flash: shrink(flash, W, H), wings, core, W, H };
  if (cache.size > 120) cache.clear();
  cache.set(key, A);
  return A;
}

// ---------- Dessin en jeu ----------
// renvoie false si l'alien n'a pas de dessin (ou s'il n'est pas encore chargé) : le jeu garde alors l'ancien rendu
export function drawAlienImage(e, g) {
  let type = e.type, D = ALIEN_IMG[type];
  if (!D) return false;
  if (D.alt) { const a = D.alt(e); if (a && ALIEN_IMG[a]) { type = a; D = ALIEN_IMG[a]; } }
  // deux dessins fondus l'un dans l'autre (Fleur-canon qui s'ouvre) : l'ouvert grandit pendant que le fermé s'efface
  if (D.blend) {
    const k = Math.max(0, Math.min(1, D.blend.k(e))), a0 = e.alpha, D2 = ALIEN_IMG[D.blend.to];
    if (![D.src, D.glow, D2.src, D2.glow].every((src) => load(src))) return false;
    if (k < 1) { e.alpha = a0 * (1 - k); drawOne(e, type, D, 1 - 0.12 * k); }
    if (k > 0) { e.alpha = a0 * k; drawOne(e, D.blend.to, D2, 0.7 + 0.3 * k); }
    e.alpha = a0;
    return true;
  }
  return drawOne(e, type, D, 1);
}

function drawOne(e, type, D, zoom) {
  const k = (e.r / e.T.r) * e.scale, Wu = D.w * e.T.r * k;            // largeur du dessin, en unités du jeu
  const pxW = Math.max(16, Math.ceil((Wu * view.rs) / 8) * 8);         // taille affichée réelle (arrondie : cache)
  const col = e.elite ? '#ffd23f' : D.headTint && e.data.head ? e.data.head.cg : e.cg; // anneaux : couleur de la tête
  const A = art(type, col, pxW);
  if (!A) { load(D.src); return false; }
  const t = e.t, u = Wu / pxW;                                        // unités par pixel de la toile réduite
  const sk = A.k * A.out;                                             // pixels réduits par pixel du dessin (1024)
  const ox = D.c[0] * sk, oy = D.c[1] * sk;                           // centre de l'alien dans la toile réduite
  const spinA = (D.spin ? t * D.spin : 0) + (D.turn ? D.turn(e) : 0);   // rotation propre (le cœur fixe tourne à l'envers pour rester droit)
  let rot = (D.aim ? (e.data.aim ?? Math.PI / 2) - Math.PI / 2 : D.upright ? 0 : e.face || 0) + spinA + (D.wobble ? Math.sin(t * 2.3 + e.seed) * D.wobble : 0);
  if (D.shake) rot += D.shake(e) * Math.sin(t * 70);
  // dessin de profil (tête du Ver) : retourné quand il change de sens, pour garder le crâne vers le haut de l'écran
  if (D.flipSide) { const s = Math.sin(e.face || 0); if (s < -0.25) e.data.flip = true; else if (s > 0.25) e.data.flip = false; }
  const c = ctx;
  // Fouisseur : le trou, puis l'alien qui en sort
  let pop = 1;
  if (D.burrow) {
    pop = e.data.pop || 0;
    setRTS(e.x, e.y, 0, e.scale, e.scale);
    const r = e.r;
    c.globalAlpha = 1;
    c.fillStyle = '#05020c'; c.beginPath(); c.ellipse(0, 2, r * 1.1, r * 0.75, 0, 0, TAU); c.fill();
    c.strokeStyle = rgba(e.cg, 0.6); c.lineWidth = 2; c.stroke();
    if (pop <= 0.02) return true;
  }
  if (D.socket) {
    setRTS(e.x, e.y, 0, e.scale, e.scale);
    c.globalAlpha = e.alpha; c.fillStyle = 'rgba(0,0,0,0.5)'; c.beginPath(); c.ellipse(0, 4, e.r * 1.3, e.r * 1.1, 0, 0, TAU); c.fill();
    c.strokeStyle = rgba(e.cg, 0.45); c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, 3, e.r * 1.22, e.r * 1.02, 0, 0, TAU); c.stroke();
  }
  const br = D.pulse ? 1 + 0.04 * Math.sin(t * 5 + e.seed) : 1;
  const ch = D.chomp ? Math.pow(Math.abs(Math.sin(t * 4 + e.seed)), 6) * 0.08 : 0; // « gloups »
  const sq = D.squash ? Math.min(1, D.squash(e)) : 0;                 // contraction au tir / à la ponte
  const su = u * pop * br * zoom * (1 + ch + 0.05 * sq), sv = u * pop * br * zoom * (1 - ch - 0.09 * sq);
  if (D.rot0 || e.data.flip) { setRTS(e.x, e.y, rot, 1, 1); if (D.flipSide && e.data.flip) c.scale(-1, 1); c.rotate(D.rot0 || 0); c.scale(su, sv); }
  else setRTS(e.x, e.y, rot, su, sv);
  // recul au tir (Canon lourd) : toute la tourelle repart en arrière, à l'opposé du canon
  if (D.recoil && e.data.kick !== undefined) { const kt = (t - e.data.kick) / 0.16; if (kt >= 0 && kt < 1) c.translate(0, -D.recoil * sk * (1 - kt) * (1 - kt)); }
  c.globalAlpha = e.alpha;
  // ailes derrière le corps : battement autour de l'attache (insectes), repli vers le corps (raie), glissement (carapaces)
  // ph = décalage de phase (pattes du Rampeur), open = ouverture commandée par l'alien (pinces du Lanceur)
  const op = D.open ? Math.max(0, Math.min(1, D.open(e))) : 0;
  for (const W of A.wings) {
    const w = W.w;
    if (w.slide) { const dx = w.side * w.slide * sk * (0.5 + 0.5 * Math.sin(t * (w.sp || 3) + e.seed)); c.drawImage(W.c, -ox + dx, -oy); continue; }
    const px = w.pivot[0] * sk - ox, py = w.pivot[1] * sk - oy;
    c.save(); c.translate(px, py);
    if (w.flap) c.scale(1 - w.flap * (0.5 - 0.5 * Math.cos(t * w.sp + e.seed)), 1);
    else c.rotate(w.side * ((w.base ?? 0.1) + (w.amp ?? 0.13) * Math.sin(t * (w.sp ?? 38) + e.seed * 3 + (w.ph || 0)) + (w.open || 0) * op));
    c.translate(-px, -py); c.drawImage(W.c, -ox, -oy); c.restore();
  }
  const wv = D.wave && [D.wave[0] * sk, D.wave[1] * sk, D.wave[2], D.wave[3] * sk, D.wave[4]];
  const put = (im) => (wv ? waved(c, im, ox, oy, wv, t + e.seed) : c.drawImage(im, -ox, -oy));
  put(A.body);
  if (A.core) { const px = D.core[0] * sk - ox, py = D.core[1] * sk - oy; c.save(); c.translate(px, py); c.rotate(-spinA); c.translate(-px, -py); c.drawImage(A.core, -ox, -oy); c.restore(); }
  // néons qui respirent (Cuirassé : ils grésillent une fois l'armure brisée)
  let ga = 0.45 + 0.3 * Math.sin(t * 4 + e.seed) + (e.elite ? 0.25 : 0) + 0.6 * sq;
  if (D.armor && e.armorMax && e.armor <= 0) ga *= Math.sin(t * 31 + e.seed) > -0.2 ? 0.75 : 0.15;
  const hot = D.hot ? Math.max(0, Math.min(1, D.hot(e))) : 0;          // charge (Lanceur) : néons à fond
  ga += 0.9 * hot;
  if (D.crackle) ga += 0.7 * Math.max(0, Math.sin(t * 7.3 + e.seed) * Math.sin(t * 31)); // éclairs qui crépitent
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = e.alpha * ga;
  put(A.glow);
  // cœur qui blanchit pendant la charge
  if (hot > 0 && D.spark) {
    const X = D.spark[0] * sk - ox, Y = D.spark[1] * sk - oy, R = D.spark[2] * sk * (0.8 + 0.5 * hot);
    const gr = c.createRadialGradient(X, Y, 0, X, Y, R);
    gr.addColorStop(0, rgba('#ffffff', 0.95 * hot)); gr.addColorStop(0.35, rgba(col, 0.6 * hot)); gr.addColorStop(1, rgba(col, 0));
    c.globalAlpha = e.alpha; c.fillStyle = gr; c.beginPath(); c.arc(X, Y, R, 0, TAU); c.fill();
  }
  if (e.flash > 0) { c.globalAlpha = Math.min(0.8, e.flash * 8) * e.alpha; c.drawImage(A.flash, -ox, -oy); }
  // téléportation (Phasme) : images décalées qui tremblent pendant qu'il disparaît et réapparaît
  if (D.glitch && e.alpha < 0.98) {
    const q = 1 - e.alpha, j = Math.sin(t * 57 + e.seed) * 0.5 + 0.5;
    c.globalAlpha = 0.5 * q; c.drawImage(A.body, -ox + (10 + 18 * j) * q * sk * 4, -oy);
    c.globalAlpha = 0.35 * q; c.drawImage(A.glow, -ox - (10 + 18 * (1 - j)) * q * sk * 4, -oy);
  }
  c.globalCompositeOperation = 'source-over';
  if (D.armor && e.armor > 0 && e.armorMax) shield(c, e, Wu / e.scale, t);
  c.globalAlpha = 1;
  return true;
}

// voiles qui ondoient : le bas du dessin est tracé en fines bandes décalées (wv = [début, amplitude, vitesse, fin] en pixels réduits)
function waved(c, im, ox, oy, wv, t) {
  const [y0, amp, sp, y1, rev] = wv, H = im.height, n = Math.max(4, Math.min(16, Math.round((y1 - y0) / 3))), h = (y1 - y0) / n;
  c.drawImage(im, 0, 0, im.width, y0, -ox, -oy, im.width, y0);
  for (let i = 0; i < n; i++) {
    const ys = y0 + i * h, f = rev ? 1 - (i + 0.5) / n : (i + 0.5) / n, hh = i === n - 1 ? H - ys : h + 0.6;
    if (hh <= 0) break;
    c.drawImage(im, 0, ys, im.width, hh, -ox + amp * f * Math.sin(t * sp - f * 3.4), -oy + ys, im.width, hh);
  }
}

// bouclier d'armure (Cuirassé) : coque d'énergie qui faiblit avec l'armure, reflet qui tourne
function shield(c, e, wu, t) {
  const k = Math.max(0, Math.min(1, e.armor / e.armorMax)), rx = wu * 0.52, ry = wu * 0.47, col = e.elite ? '#ffd23f' : e.cg;
  setRTS(e.x, e.y, 0, e.scale, e.scale);
  c.globalAlpha = e.alpha;
  const gr = c.createRadialGradient(0, 0, ry * 0.6, 0, 0, rx);
  gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.85, rgba(col, 0.04 + 0.08 * k)); gr.addColorStop(1, rgba(col, 0.12 + 0.18 * k));
  c.fillStyle = gr; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.fill();
  c.strokeStyle = rgba(col, 0.2 + 0.35 * k); c.lineWidth = 0.8 + 0.8 * k; c.stroke();
  const a = t * 1.7 + e.seed;
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = rgba('#ffffff', 0.2 + 0.4 * k); c.lineWidth = 1.4;
  c.beginPath(); c.ellipse(0, 0, rx, ry, 0, a, a + 0.8); c.stroke();
  c.globalCompositeOperation = 'source-over';
}
