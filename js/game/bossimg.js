// =====================================================================
//  BOSS DESSINÉS — les boss fournis en images remplacent le rendu sculpté.
//  Le dessin est découpé au chargement :
//   • le corps (ce qui ne se détache jamais) ;
//   • chaque pièce destructible (canon, bras, carapace…) avec sa zone de tir alignée sur le dessin ;
//     - « detach » : la pièce se balance (bras, pinces, ailes) et tombe en débris quand on la détruit ;
//     - « wreck »  : la pièce est collée au corps ; détruite, elle devient une épave noircie qui fume ;
//   • des décors flottants qui tournent (orbes de l'Œil).
//  Coordonnées : pixels de l'image d'origine (1024 × 1024) ; l'origine du boss est le centre du noyau.
// =====================================================================
import { rand, TAU } from '../engine/math.js';
import { sprite } from '../engine/sprites.js';
import { fx } from '../engine/particles.js';
import { woundArt, chunkArt, bossPalette, glowAt } from './bossart.js';
import { limbPose, drawLimbTube, diveMove } from './bosslimb.js';

const M = (pts, cx) => pts.map(([x, y]) => [2 * cx - x, y]);              // symétrique d'un contour
const ME = (e, cx) => [2 * cx - e[0], e[1], e[2], e[3], -(e[4] || 0)];     // symétrique d'une ellipse [x, y, rx, ry, rot]
const MH = (h, cx) => [2 * cx - h[0], h[1], h[2]];                        // symétrique d'une zone de tir [x, y, r]

// ---------- Définitions des 5 premiers boss dessinés ----------
const JELLY_A = [[440, 590], [445, 640], [400, 665], [330, 690], [290, 710], [270, 740], [275, 800], [240, 850], [150, 880], [60, 870], [35, 790], [60, 740], [120, 710], [170, 680], [230, 650], [310, 620], [380, 590]];
const JELLY_B = [[415, 690], [420, 740], [380, 780], [355, 830], [385, 870], [392, 950], [330, 988], [268, 952], [258, 880], [290, 840], [310, 780], [350, 730], [390, 700]];
const JELLY_D = [[560, 590], [650, 600], [655, 700], [700, 780], [737, 880], [722, 962], [680, 992], [600, 997], [538, 990], [532, 900], [562, 840], [558, 700]];
const JELLY_E = [[655, 640], [700, 648], [760, 668], [830, 678], [882, 720], [908, 800], [932, 880], [902, 952], [800, 958], [768, 880], [788, 800], [778, 770], [720, 752], [680, 732], [650, 700]];
const JELLY_CAN = [[52, 520], [60, 478], [110, 455], [170, 430], [232, 395], [310, 370], [345, 395], [350, 452], [340, 520], [310, 572], [230, 562], [150, 572], [90, 588], [54, 562]];
const FLOWER_ARM = [[300, 742], [348, 760], [322, 822], [302, 872], [312, 922], [262, 962], [180, 988], [108, 978], [58, 922], [52, 850], [90, 808], [150, 790], [210, 770], [250, 745]];
const EYE_TL = [[322, 368], [300, 402], [262, 398], [240, 382], [210, 332], [165, 322], [120, 346], [80, 352], [42, 322], [52, 212], [150, 208], [172, 248], [222, 258], [256, 288], [282, 338], [310, 352]];
const EYE_BL = [[312, 608], [302, 652], [262, 667], [236, 702], [216, 742], [202, 792], [162, 813], [108, 808], [56, 762], [66, 698], [130, 688], [180, 698], [210, 658], [240, 633], [280, 613]];
const EYE_GUN = [[150, 418], [262, 408], [312, 440], [312, 602], [262, 617], [150, 602], [138, 520]];
const MANTIS_WING = [[442, 186], [447, 258], [422, 302], [392, 332], [330, 322], [270, 302], [218, 272], [178, 200], [183, 58], [220, 32], [266, 38], [332, 88], [402, 138]];
const MANTIS_SCY = [[300, 628], [332, 648], [342, 700], [362, 760], [392, 830], [422, 890], [474, 1002], [430, 1002], [368, 932], [318, 862], [288, 800], [263, 740], [253, 680], [268, 640]];
const CRAB_GUN = [[85, 640], [60, 600], [75, 540], [110, 460], [150, 430], [220, 430], [262, 470], [252, 560], [200, 612], [140, 642]];
const CRAB_CLAW = [[245, 620], [320, 600], [390, 630], [450, 680], [492, 745], [487, 800], [470, 832], [400, 827], [340, 800], [290, 760], [250, 710], [225, 660]];
const HIVE_WING = [[58, 100], [150, 45], [255, 52], [300, 110], [330, 150], [395, 250], [385, 322], [330, 332], [270, 302], [200, 252], [120, 192], [70, 150]];
const HIVE_LEG = [[300, 640], [360, 610], [405, 650], [412, 720], [397, 790], [402, 882], [330, 862], [285, 802], [262, 740], [270, 680]];
const HIVE_STING = [[478, 700], [548, 700], [545, 800], [528, 880], [516, 978], [506, 978], [494, 880], [478, 800]];
const WORM_TAIL = [[815, 90], [862, 116], [904, 185], [937, 262], [940, 332], [906, 394], [860, 428], [818, 402], [838, 330], [862, 265], [858, 195], [838, 140]];
const HYD_L = [[455, 598], [470, 650], [440, 700], [402, 742], [374, 792], [354, 862], [300, 890], [254, 852], [260, 800], [300, 768], [350, 735], [393, 690], [425, 640]];
const HYD_C = [[476, 808], [548, 808], [580, 860], [567, 932], [530, 978], [494, 978], [456, 932], [444, 860]];
const HYD_TOP = [[383, 86], [442, 86], [474, 140], [472, 205], [440, 222], [400, 192], [381, 140]];
const SER_UW = [[146, 16], [210, 43], [300, 140], [385, 205], [440, 262], [449, 336], [405, 352], [330, 317], [250, 264], [180, 212], [158, 130]];
const SER_LW = [[166, 670], [235, 602], [312, 530], [354, 548], [357, 602], [305, 642], [232, 674]];
const HEART_SHIP = [[90, 70], [160, 55], [230, 75], [300, 110], [306, 150], [272, 178], [242, 232], [202, 282], [150, 278], [118, 232], [108, 170]];
const HEART_CLAW_U = [[25, 300], [60, 266], [120, 273], [152, 300], [202, 350], [217, 395], [186, 417], [150, 392], [120, 367], [90, 372], [50, 362], [28, 335]];
const HEART_CLAW_D = [[200, 523], [232, 560], [182, 577], [152, 602], [141, 650], [151, 700], [136, 752], [90, 767], [38, 722], [36, 680], [68, 650], [98, 620], [113, 575], [150, 538]];
const HEART_GUNSHIP = [[92, 862], [128, 790], [190, 718], [252, 698], [322, 758], [332, 822], [292, 862], [232, 902], [160, 922], [108, 907]];

export const BOSS_IMG = {
  // Méduse Matriarche : noyau-spirale, 2 épaulières, 2 gatlings, 4 tentacules à pinces
  jelly: {
    top: 31, src: 'assets/bosses/jelly.png', glow: 'assets/bosses/jelly-glow.png', core: [512, 425, 92], span: [54, 963], units: 290,
    pal: { c1: '#5a3f8f', c2: '#3a2a5a', cg: '#d06bff', dk: '#140a22' }, coreCol: '#e9a8ff',
    parts: [
      { kind: 'shell', mode: 'wreck', hit: [255, 282, 78], ell: [258, 290, 140, 105, 0.2] },
      { kind: 'shell', mode: 'wreck', hit: MH([255, 282, 78], 512), ell: ME([258, 290, 140, 105, 0.2], 512) },
      { kind: 'cannon', mode: 'detach', hit: [190, 490, 60], poly: JELLY_CAN, pivot: [335, 470], sway: 0 },
      { kind: 'cannon', mode: 'detach', hit: MH([190, 490, 60], 512), poly: M(JELLY_CAN, 512), pivot: [689, 470], sway: 0 },
      { kind: 'arm', mode: 'detach', hit: [125, 790, 56], poly: JELLY_A, pivot: [420, 612], sway: 0.06, sp: 1.3, behind: true },
      { kind: 'arm', mode: 'detach', hit: [322, 905, 50], poly: JELLY_B, pivot: [405, 705], sway: 0.07, sp: 1.6, behind: true },
      { kind: 'arm', mode: 'detach', hit: [632, 930, 52], poly: JELLY_D, pivot: [602, 612], sway: 0.05, sp: 1.5, behind: true },
      { kind: 'arm', mode: 'detach', hit: [856, 880, 56], poly: JELLY_E, pivot: [668, 662], sway: 0.06, sp: 1.2, behind: true },
    ],
  },
  // Fleur Dévorante : noyau-spirale, 6 pétales blindés, 4 canons, 2 pinces
  flower: {
    top: 43, src: 'assets/bosses/flower.png', glow: 'assets/bosses/flower-glow.png', core: [512, 505, 96], span: [68, 955], units: 285,
    pal: { c1: '#9a2340', c2: '#4a1a2a', cg: '#ff4fb0', dk: '#1a0610' }, coreCol: '#ffc0f0',
    parts: [
      { kind: 'shell', mode: 'wreck', hit: [512, 150, 70], ell: [512, 170, 95, 125, 0], deco: true },
      { kind: 'shell', mode: 'wreck', hit: [215, 335, 72], ell: [218, 335, 125, 85, 0.55] },
      { kind: 'shell', mode: 'wreck', hit: [808, 335, 72], ell: ME([218, 335, 125, 85, 0.55], 511) },
      { kind: 'shell', mode: 'wreck', hit: [190, 640, 70], ell: [195, 640, 115, 85, -0.45] },
      { kind: 'shell', mode: 'wreck', hit: [832, 640, 70], ell: ME([195, 640, 115, 85, -0.45], 511) },
      { kind: 'shell', mode: 'wreck', hit: [512, 850, 70], ell: [512, 840, 90, 120, 0] },
      { kind: 'cannon', mode: 'wreck', hit: [512, 230, 45], ell: [512, 225, 48, 110, 0], deco: true },
      { kind: 'cannon', mode: 'wreck', hit: [285, 355, 45], ell: [285, 352, 115, 45, 0.52] },
      { kind: 'cannon', mode: 'wreck', hit: [738, 355, 45], ell: ME([285, 352, 115, 45, 0.52], 511) },
      { kind: 'cannon', mode: 'wreck', hit: [512, 790, 45], ell: [512, 790, 46, 100, 0] },
      { kind: 'arm', mode: 'detach', hit: [170, 880, 60], poly: FLOWER_ARM, pivot: [288, 758], sway: 0.07, sp: 1.4, root: [315, 688, 95, 42, 2.27] },
      { kind: 'arm', mode: 'detach', hit: MH([170, 880, 60], 511), poly: M(FLOWER_ARM, 511), pivot: [734, 758], sway: 0.07, sp: 1.7, root: ME([315, 688, 95, 42, 2.27], 511) },
    ],
  },
  // Cuirassé Vortex : réacteur hexagonal, 2 hangars, 4 tourelles, 2 lance-missiles, 2 coques-batteries
  dread: {
    top: 54, src: 'assets/bosses/dread.png', glow: 'assets/bosses/dread-glow.png', core: [512, 510, 70], span: [42, 981], units: 300,
    pal: { c1: '#3a4470', c2: '#262c4a', cg: '#59d8ff', dk: '#0a0c1a' }, coreCol: '#9fd8ff',
    parts: [
      { kind: 'shell', mode: 'wreck', hit: [330, 820, 70], ell: [332, 815, 78, 115, 0] },
      { kind: 'shell', mode: 'wreck', hit: [692, 820, 70], ell: [690, 815, 78, 115, 0] },
      { kind: 'cannon', mode: 'wreck', hit: [366, 358, 52], ell: [366, 355, 62, 58, 0] },
      { kind: 'cannon', mode: 'wreck', hit: [656, 358, 52], ell: [656, 355, 62, 58, 0] },
      { kind: 'cannon', mode: 'wreck', hit: [352, 648, 52], ell: [352, 650, 52, 105, 0] },
      { kind: 'cannon', mode: 'wreck', hit: [670, 648, 52], ell: [670, 650, 52, 105, 0] },
      { kind: 'arm', mode: 'wreck', hit: [198, 448, 48], ell: [198, 445, 48, 62, -0.5] },
      { kind: 'arm', mode: 'wreck', hit: [824, 448, 48], ell: [824, 445, 48, 62, 0.5] },
      { kind: 'pod', mode: 'wreck', hit: [355, 180, 62], ell: [356, 178, 70, 122, 0] },
      { kind: 'pod', mode: 'wreck', hit: [667, 180, 62], ell: [666, 178, 70, 122, 0] },
    ],
  },
  // Œil de la Nuée : l'œil est le noyau, 2 blocs-canons, 4 bras-pinces, 2 plaques de couronne, orbes flottants
  eye: {
    top: 173, src: 'assets/bosses/eye.png', glow: 'assets/bosses/eye-glow.png', core: [510, 505, 92], span: [55, 968], units: 300,
    pal: { c1: '#4a3a60', c2: '#2a2238', cg: '#5dff7a', dk: '#0c0a14' }, coreCol: '#9dff8a',
    parts: [
      { kind: 'shell', mode: 'wreck', hit: [420, 300, 62], ell: [420, 300, 78, 72, -0.4], deco: true },
      { kind: 'shell', mode: 'wreck', hit: [600, 300, 62], ell: [600, 300, 78, 72, 0.4], deco: true },
      { kind: 'cannon', mode: 'detach', hit: [215, 515, 62], poly: EYE_GUN, pivot: [310, 515], sway: 0 },
      { kind: 'cannon', mode: 'detach', hit: MH([215, 515, 62], 510), poly: M(EYE_GUN, 510), pivot: [710, 515], sway: 0 },
      { kind: 'arm', mode: 'detach', hit: [110, 280, 55], poly: EYE_TL, pivot: [306, 378], sway: 0.08, sp: 1.8 },
      { kind: 'arm', mode: 'detach', hit: MH([110, 280, 55], 510), poly: M(EYE_TL, 510), pivot: [714, 378], sway: 0.08, sp: 1.5 },
      { kind: 'arm', mode: 'detach', hit: [125, 752, 55], poly: EYE_BL, pivot: [300, 630], sway: 0.08, sp: 1.6 },
      { kind: 'arm', mode: 'detach', hit: MH([125, 752, 55], 510), poly: M(EYE_BL, 510), pivot: [720, 630], sway: 0.08, sp: 1.9 },
    ],
    decor: [[308, 242, 47], [622, 200, 27], [702, 240, 40], [165, 395, 28], [855, 395, 28], [150, 615, 26], [866, 615, 26], [312, 745, 47], [700, 737, 45], [612, 808, 27]],
  },
  // Mante Prismatique : cristal-noyau, 2 ailes, 2 yeux-lasers, 2 faux
  mantis: {
    top: 23, src: 'assets/bosses/mantis.png', glow: 'assets/bosses/mantis-glow.png', core: [510, 420, 58], span: [154, 869], units: 215,
    pal: { c1: '#3e4a7a', c2: '#2a3050', cg: '#5ff0ff', dk: '#0a0c18' }, coreCol: '#c8f8ff',
    parts: [
      { kind: 'shell', mode: 'detach', hit: [300, 180, 72], poly: MANTIS_WING, pivot: [425, 282], sway: 0.05, sp: 11, behind: true },
      { kind: 'shell', mode: 'detach', hit: MH([300, 180, 72], 510), poly: M(MANTIS_WING, 510), pivot: [595, 282], sway: 0.05, sp: 11, behind: true, ph: 1.2 },
      { kind: 'cannon', mode: 'wreck', hit: [467, 675, 30], ell: [467, 675, 32, 30, 0] },
      { kind: 'cannon', mode: 'wreck', hit: [553, 675, 30], ell: [553, 675, 32, 30, 0] },
      { kind: 'arm', mode: 'detach', hit: [348, 805, 55], poly: MANTIS_SCY, pivot: [300, 682], sway: 0.07, sp: 1.6 },
      { kind: 'arm', mode: 'detach', hit: MH([348, 805, 55], 510), poly: M(MANTIS_SCY, 510), pivot: [720, 682], sway: 0.07, sp: 1.3 },
    ],
  },
  // Hydre Abyssale : 3 têtes du bas (elles mordent et repoussent), 2 petites têtes du haut, 2 épaulières
  hydra: {
    top: 85, src: 'assets/bosses/hydra.png', glow: 'assets/bosses/hydra-glow.png', core: [512, 485, 62], span: [164, 861], units: 235,
    pal: { c1: '#3a3f6a', c2: '#262a48', cg: '#4ff0ff', dk: '#0a0c18' }, coreCol: '#e8b0ff',
    parts: [
      { kind: 'shell', mode: 'wreck', hit: [272, 405, 60], ell: [272, 405, 90, 74, 0] },
      { kind: 'shell', mode: 'wreck', hit: MH([272, 405, 60], 512), ell: ME([272, 405, 90, 74, 0], 512) },
      { kind: 'arm', mode: 'detach', hit: [305, 830, 50], poly: HYD_L, pivot: [455, 610], sway: 0.06, sp: 1.3 },
      { kind: 'arm', mode: 'detach', hit: [512, 905, 48], poly: HYD_C, pivot: [512, 800], sway: 0.05, sp: 1.6 },
      { kind: 'arm', mode: 'detach', hit: MH([305, 830, 50], 512), poly: M(HYD_L, 512), pivot: [569, 610], sway: 0.06, sp: 1.1 },
      { kind: 'cannon', mode: 'detach', hit: [418, 140, 34], poly: HYD_TOP, pivot: [452, 212], sway: 0.08, sp: 2, name: 'Petite tête', msg: 'Petite tête tranchée !' },
      { kind: 'cannon', mode: 'detach', hit: MH([418, 140, 34], 512), poly: M(HYD_TOP, 512), pivot: [572, 212], sway: 0.08, sp: 2.3, name: 'Petite tête', msg: 'Petite tête tranchée !' },
    ],
  },
  // Crabe-Citadelle : 2 épaulières, 2 gatlings + tourelle du haut, 2 pinces
  crab: {
    top: 163, src: 'assets/bosses/crab.png', glow: 'assets/bosses/crab-glow.png', core: [512, 490, 66], span: [55, 968], units: 290,
    pal: { c1: '#5a2a3a', c2: '#3a1a28', cg: '#ff3a8a', dk: '#14060c' }, coreCol: '#ff9af0',
    parts: [
      { kind: 'shell', mode: 'wreck', hit: [335, 330, 62], ell: [335, 325, 130, 85, 0.25] },
      { kind: 'shell', mode: 'wreck', hit: MH([335, 330, 62], 512), ell: ME([335, 325, 130, 85, 0.25], 512) },
      { kind: 'cannon', mode: 'detach', hit: [150, 560, 55], poly: CRAB_GUN, pivot: [240, 480], sway: 0, name: 'Gatling', msg: 'Gatling arrachée !' },
      { kind: 'cannon', mode: 'wreck', hit: [512, 215, 46], ell: [512, 225, 70, 55, 0], name: 'Tourelle', msg: 'Tourelle détruite !', deco: true },
      { kind: 'cannon', mode: 'detach', hit: MH([150, 560, 55], 512), poly: M(CRAB_GUN, 512), pivot: [784, 480], sway: 0, name: 'Gatling', msg: 'Gatling arrachée !' },
      { kind: 'arm', mode: 'detach', hit: [400, 740, 62], poly: CRAB_CLAW, pivot: [285, 630], sway: 0.06, sp: 1.6, name: 'Pince', msg: 'Pince arrachée !' },
      { kind: 'arm', mode: 'detach', hit: MH([400, 740, 62], 512), poly: M(CRAB_CLAW, 512), pivot: [739, 630], sway: 0.06, sp: 1.3, name: 'Pince', msg: 'Pince arrachée !' },
    ],
  },
  // Ruche-Mère : 6 alvéoles, 2 ailes qui vrombissent, 2 pattes griffues, le dard
  hive: {
    top: 44, src: 'assets/bosses/hive.png', glow: 'assets/bosses/hive-glow.png', core: [512, 510, 62], span: [54, 969], units: 290,
    pal: { c1: '#6a5a2a', c2: '#3a3018', cg: '#ffb02a', dk: '#140f06' }, coreCol: '#ffe08a',
    parts: [
      { kind: 'pod', mode: 'wreck', hit: [512, 195, 38], ell: [512, 195, 56, 46, 0], deco: true },
      { kind: 'pod', mode: 'wreck', hit: [512, 290, 34], ell: [512, 290, 48, 40, 0], deco: true },
      { kind: 'pod', mode: 'wreck', hit: [432, 462, 24], ell: [432, 462, 27, 27, 0], deco: true },
      { kind: 'pod', mode: 'wreck', hit: [592, 462, 24], ell: [592, 462, 27, 27, 0], deco: true },
      { kind: 'pod', mode: 'wreck', hit: [432, 552, 24], ell: [432, 552, 27, 27, 0] },
      { kind: 'pod', mode: 'wreck', hit: [592, 552, 24], ell: [592, 552, 27, 27, 0] },
      { kind: 'shell', mode: 'detach', hit: [185, 160, 68], poly: HIVE_WING, pivot: [360, 300], sway: 0.05, sp: 13, behind: true },
      { kind: 'shell', mode: 'detach', hit: MH([185, 160, 68], 512), poly: M(HIVE_WING, 512), pivot: [664, 300], sway: 0.05, sp: 13, behind: true, ph: 1.4 },
      { kind: 'arm', mode: 'detach', hit: [340, 745, 52], poly: HIVE_LEG, pivot: [375, 625], sway: 0.07, sp: 1.7, name: 'Patte', msg: 'Patte arrachée !' },
      { kind: 'arm', mode: 'detach', hit: MH([340, 745, 52], 512), poly: M(HIVE_LEG, 512), pivot: [649, 625], sway: 0.07, sp: 1.4, name: 'Patte', msg: 'Patte arrachée !' },
      { kind: 'cannon', mode: 'detach', hit: [512, 812, 40], poly: HIVE_STING, pivot: [512, 702], sway: 0.05, sp: 2.2 },
    ],
  },
  // Grand Ver Astral : ver articulé qui serpente à travers l'écran (tête + anneaux + queue découpés dans le dessin)
  worm: {
    chain: true, srcW: 722, src: 'assets/bosses/wormchain.png', glow: 'assets/bosses/wormchain-glow.png',
    pal: { c1: '#4a4a52', c2: '#2a2a30', cg: '#ffb030', dk: '#0e0c08' }, coreCol: '#ff5040',
    // poly / circ : zone découpée ; anchor : point posé sur la trajectoire ; face : vers où pointe le dessin ; scale : unités du jeu par pixel
    head: { poly: [[392, 72], [440, 58], [490, 66], [540, 72], [585, 95], [615, 128], [628, 170], [640, 225], [668, 308], [645, 318], [600, 302], [555, 280], [515, 255], [470, 236], [425, 222], [392, 205], [380, 140]], anchor: [520, 205], face: [655, 305], scale: 0.5, ahead: 48, r: 32 },
    seg: { circ: [416, 556, 46], anchor: [416, 556], face: [480, 556], scale: 0.46, r: 20 },
    tail: { poly: [[100, 415], [170, 420], [230, 440], [290, 470], [312, 510], [300, 550], [262, 572], [215, 580], [165, 560], [125, 535], [105, 500], [120, 470], [95, 445]], anchor: [290, 515], face: [130, 465], scale: 0.36, r: 22 },
    parts: [],
  },
  // Séraphin d'Ivoire : 3 auréoles (les canons), 2 grandes ailes, 2 ailes basses
  seraph: {
    top: 12, src: 'assets/bosses/seraph.png', glow: 'assets/bosses/seraph-glow.png', core: [512, 492, 60], span: [18, 1005], units: 300,
    pal: { c1: '#8a8070', c2: '#4a4438', cg: '#5ff0ff', dk: '#141210' }, coreCol: '#c8faff',
    parts: [
      { kind: 'cannon', mode: 'detach', hit: [512, 200, 52], ell: [512, 200, 62, 62, 0], pivot: [512, 200], sway: 0, stump: false, deco: true },
      { kind: 'cannon', mode: 'detach', hit: [295, 487, 52], ell: [295, 487, 60, 60, 0], pivot: [295, 487], sway: 0, stump: false },
      { kind: 'cannon', mode: 'detach', hit: [728, 487, 52], ell: [728, 487, 60, 60, 0], pivot: [728, 487], sway: 0, stump: false },
      { kind: 'shell', mode: 'detach', hit: [255, 160, 60], poly: SER_UW, pivot: [425, 320], sway: 0.04, sp: 2.2, behind: true },
      { kind: 'shell', mode: 'detach', hit: MH([255, 160, 60], 512), poly: M(SER_UW, 512), pivot: [599, 320], sway: 0.04, sp: 2.2, behind: true, ph: 3.1 },
      { kind: 'arm', mode: 'detach', hit: [245, 625, 42], poly: SER_LW, pivot: [340, 560], sway: 0.05, sp: 2.4, behind: true },
      { kind: 'arm', mode: 'detach', hit: MH([245, 625, 42], 512), poly: M(SER_LW, 512), pivot: [684, 560], sway: 0.05, sp: 2.4, behind: true, ph: 3.1 },
    ],
  },
  // Forteresse Halo : 6 paraboles + 2 émetteurs bleus (modules), 3 pointes de cuivre + la flèche du haut (rayons)
  ring: {
    top: 24, src: 'assets/bosses/ring.png', glow: 'assets/bosses/ring-glow.png', core: [495, 432, 56], span: [72, 916], units: 285,
    pal: { c1: '#3a5a50', c2: '#2a3a40', cg: '#5fffa0', dk: '#08140f' }, coreCol: '#a8ffb8',
    parts: [
      { kind: 'segment', mode: 'detach', hit: [330, 100, 36], ell: [330, 100, 42, 40, 0], pivot: [372, 185], sway: 0.07, sp: 1.3, name: 'Parabole', msg: 'Parabole arrachée !' },
      { kind: 'segment', mode: 'detach', hit: [668, 100, 36], ell: [668, 100, 42, 40, 0], pivot: [624, 185], sway: 0.07, sp: 1.1, name: 'Parabole', msg: 'Parabole arrachée !' },
      { kind: 'segment', mode: 'detach', hit: [150, 238, 46], ell: [150, 238, 52, 60, -0.3], pivot: [182, 322], sway: 0.06, sp: 1.5, name: 'Parabole', msg: 'Parabole arrachée !' },
      { kind: 'segment', mode: 'detach', hit: [846, 232, 46], ell: [846, 232, 52, 60, 0.3], pivot: [814, 320], sway: 0.06, sp: 1.2, name: 'Parabole', msg: 'Parabole arrachée !' },
      { kind: 'segment', mode: 'detach', hit: [172, 615, 48], ell: [172, 615, 58, 62, 0.3], pivot: [218, 640], sway: 0.05, sp: 1.4, name: 'Parabole', msg: 'Parabole arrachée !' },
      { kind: 'segment', mode: 'detach', hit: [828, 612, 48], ell: [828, 612, 58, 62, -0.3], pivot: [784, 636], sway: 0.05, sp: 1.6, name: 'Parabole', msg: 'Parabole arrachée !' },
      { kind: 'segment', mode: 'wreck', hit: [205, 412, 50], ell: [195, 412, 94, 62, 0], name: 'Émetteur', msg: 'Émetteur détruit !' },
      { kind: 'segment', mode: 'wreck', hit: [789, 412, 50], ell: [799, 412, 94, 62, 0], name: 'Émetteur', msg: 'Émetteur détruit !' },
      { kind: 'shell', mode: 'wreck', hit: [235, 770, 50], ell: [235, 770, 98, 46, -0.45], name: 'Pointe', msg: 'Pointe brisée !' },
      { kind: 'shell', mode: 'wreck', hit: [759, 770, 50], ell: [759, 770, 98, 46, 0.45], name: 'Pointe', msg: 'Pointe brisée !' },
      { kind: 'shell', mode: 'wreck', hit: [497, 885, 54], ell: [497, 885, 82, 100, 0], name: 'Pointe', msg: 'Pointe brisée !' },
      { kind: 'shell', mode: 'wreck', hit: [497, 130, 42], ell: [497, 125, 44, 100, 0], name: 'Flèche', msg: 'Flèche brisée !', deco: true },
    ],
  },
  // Cœur de la Nuée (boss final) : 2 vaisseaux-couveuses, 4 tourelles jumelles, 4 bras-pinces, 2 canonnières (carapaces)
  heart: {
    top: 53, src: 'assets/bosses/heart.png', glow: 'assets/bosses/heart-glow.png', core: [512, 512, 72], span: [27, 996], units: 310,
    pal: { c1: '#6a2a5a', c2: '#3a1430', cg: '#ff4fd8', dk: '#14040f' }, coreCol: '#ffb4f4',
    parts: [
      { kind: 'shell', mode: 'detach', hit: [205, 815, 62], poly: HEART_GUNSHIP, pivot: [290, 760], sway: 0.03, sp: 0.9, name: 'Canonnière', msg: 'Canonnière abattue !' },
      { kind: 'shell', mode: 'detach', hit: MH([205, 815, 62], 512), poly: M(HEART_GUNSHIP, 512), pivot: [734, 760], sway: 0.03, sp: 1.1, name: 'Canonnière', msg: 'Canonnière abattue !' },
      { kind: 'cannon', mode: 'wreck', hit: [218, 418, 50], ell: [225, 415, 96, 70, 0.3], name: 'Tourelle', msg: 'Tourelle détruite !' },
      { kind: 'cannon', mode: 'wreck', hit: MH([218, 418, 50], 512), ell: ME([225, 415, 96, 70, 0.3], 512), name: 'Tourelle', msg: 'Tourelle détruite !' },
      { kind: 'cannon', mode: 'wreck', hit: [258, 650, 50], ell: [255, 655, 96, 70, -0.3], name: 'Tourelle', msg: 'Tourelle détruite !' },
      { kind: 'cannon', mode: 'wreck', hit: MH([258, 650, 50], 512), ell: ME([255, 655, 96, 70, -0.3], 512), name: 'Tourelle', msg: 'Tourelle détruite !' },
      { kind: 'arm', mode: 'detach', hit: [80, 318, 48], poly: HEART_CLAW_U, pivot: [205, 398], sway: 0.07, sp: 1.5, name: 'Pince', msg: 'Pince arrachée !' },
      { kind: 'arm', mode: 'detach', hit: MH([80, 318, 48], 512), poly: M(HEART_CLAW_U, 512), pivot: [819, 398], sway: 0.07, sp: 1.3, name: 'Pince', msg: 'Pince arrachée !' },
      { kind: 'arm', mode: 'detach', hit: [92, 705, 48], poly: HEART_CLAW_D, pivot: [210, 545], sway: 0.06, sp: 1.2, name: 'Pince', msg: 'Pince arrachée !' },
      { kind: 'arm', mode: 'detach', hit: MH([92, 705, 48], 512), poly: M(HEART_CLAW_D, 512), pivot: [814, 545], sway: 0.06, sp: 1.6, name: 'Pince', msg: 'Pince arrachée !' },
      { kind: 'pod', mode: 'detach', hit: [195, 160, 60], poly: HEART_SHIP, pivot: [290, 290], sway: 0.03, sp: 0.8, name: 'Couveuse', msg: 'Couveuse abattue !' },
      { kind: 'pod', mode: 'detach', hit: MH([195, 160, 60], 512), poly: M(HEART_SHIP, 512), pivot: [734, 290], sway: 0.03, sp: 1, name: 'Couveuse', msg: 'Couveuse abattue !' },
    ],
    decor: [[172, 655, 28], [852, 655, 28], [358, 870, 32], [670, 885, 40], [382, 100, 42, 0], [645, 110, 42, 0]],
  },
};
export const hasBossImage = (arch) => !!BOSS_IMG[arch];

// ---------- Chargement (au début du niveau) ----------
const imgs = {};
function loadImg(src, onload) {
  let im = imgs[src];
  if (!im) { im = imgs[src] = new Image(); im.decoding = 'async'; im.src = src; }
  if (onload) { if (im.complete && im.naturalWidth) onload(); else im.addEventListener('load', onload, { once: true }); }
  return im.complete && im.naturalWidth ? im : null;
}
// charge le dessin et le découpe à l'avance (pas d'à-coup quand le boss arrive)
export function preloadBossImage(arch) {
  const D = BOSS_IMG[arch];
  if (!D) return;
  let n = 0;
  const ready = () => { if (++n === 2) setTimeout(() => { try { bossImageArt(arch); } catch (e) { console.warn(e); } }, 0); };
  loadImg(D.src, ready); loadImg(D.glow, ready);
}

// ---------- Découpe ----------
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
function shapePath(g, d, k) {
  g.beginPath();
  if (d.poly) { d.poly.forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k))); g.closePath(); }
  else { const [x, y, rx, ry, rot] = d.ell; g.ellipse(x * k, y * k, rx * k, ry * k, rot || 0, 0, TAU); }
}
function bboxOf(d) {
  if (d.poly) { const xs = d.poly.map((p) => p[0]), ys = d.poly.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
  const [x, y, rx, ry] = d.ell, r = Math.max(rx, ry); return [x - r, y - r, x + r, y + r];
}
// découpe une région du dessin (contour ou ellipse) → toile recadrée
function cut(src, d, k) {
  const [x0, y0, x1, y1] = bboxOf(d).map((v) => v * k);
  const c = cvs(x1 - x0 + 2, y1 - y0 + 2), g = c.getContext('2d');
  g.translate(-x0 + 1, -y0 + 1);
  shapePath(g, d, k); g.clip();
  g.drawImage(src, 0, 0);
  return { c, x: (x0 - 1) / k, y: (y0 - 1) / k, w: c.width / k, h: c.height / k };
}
// épave : version noircie, désaturée, fissurée de braises
function wreckOf(s) {
  const c = cvs(s.c.width, s.c.height), g = c.getContext('2d');
  g.drawImage(s.c, 0, 0);
  g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.globalAlpha = 0.75; g.fillRect(0, 0, c.width, c.height);
  g.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.fillStyle = '#4a3a3a'; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(255,120,40,0.75)'; g.lineWidth = Math.max(1, c.width / 90);
  for (let i = 0; i < 6; i++) { let x = rand(c.width * 0.2, c.width * 0.8), y = rand(c.height * 0.2, c.height * 0.8); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += rand(-1, 1) * c.width * 0.12; y += rand(-1, 1) * c.height * 0.12; g.lineTo(x, y); } g.stroke(); }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(s.c, 0, 0);
  return c;
}
// flash d'impact : silhouette blanche de la pièce
function flashOf(s) {
  const c = cvs(s.c.width, s.c.height), g = c.getContext('2d');
  g.drawImage(s.c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  return c;
}
const cache = new Map();
// ver articulé : chaque morceau (tête, anneau, queue) devient un sprite qu'on oriente le long de la trajectoire
function chainSprite(im, gl, S, k) {
  const d = S.poly ? { poly: S.poly } : { ell: [S.circ[0], S.circ[1], S.circ[2], S.circ[2], 0] };
  const s = cut(im, d, k), g = gl ? cut(gl, d, k) : null;
  return { s, g, flash: flashOf(s), ax: S.anchor[0], ay: S.anchor[1], base: Math.atan2(S.face[1] - S.anchor[1], S.face[0] - S.anchor[0]), sc: S.scale };
}
function chainArt(arch, D, im, gl) {
  const k = im.naturalWidth / D.srcW, P = bossPalette(D.pal), px = 2;
  const A = {
    D, img: true, chain: true, head: chainSprite(im, gl, D.head, k), seg: chainSprite(im, gl, D.seg, k), tail: chainSprite(im, gl, D.tail, k),
    wounds: [15, 26, 36].map((r) => ({ r, s: woundArt(D.pal, P, px, r) })),
    chunks: [1, 2, 3].map((n) => chunkArt(D.pal, P, px, 14, 70 + n)),
  };
  A.AA = { draw: (c, b, t) => drawChain(c, b, t), drawCore: (c, b, p, t) => drawChainHead(c, b, p, t) };
  cache.set(arch, A);
  return A;
}
export function bossImageArt(arch) {
  const D = BOSS_IMG[arch];
  if (!D) return null;
  if (cache.has(arch)) return cache.get(arch);
  const im = loadImg(D.src), gl = loadImg(D.glow);
  if (!im || !gl) return null;
  if (D.chain) return chainArt(arch, D, im, gl);
  const k = im.naturalWidth / 1024;
  // corps = dessin moins les pièces qui se détachent et les décors flottants
  const body = cvs(im.naturalWidth, im.naturalHeight), bg = body.getContext('2d');
  bg.drawImage(im, 0, 0);
  const glowBody = gl ? cvs(gl.naturalWidth, gl.naturalHeight) : null, gg = glowBody && glowBody.getContext('2d');
  if (gg) gg.drawImage(gl, 0, 0);
  bg.globalCompositeOperation = 'destination-out'; if (gg) gg.globalCompositeOperation = 'destination-out';
  for (const d of D.parts) if (d.mode === 'detach') { shapePath(bg, d, k); bg.fill(); if (gg) { shapePath(gg, d, k); gg.fill(); } }
  for (const [x, y, r] of D.decor || []) { bg.beginPath(); bg.arc(x * k, y * k, r * k, 0, TAU); bg.fill(); }
  // pièces (découpées dans le dessin d'origine, dans l'ordre : une zone déjà prise n'est pas reprise)
  const taken = cvs(im.naturalWidth, im.naturalHeight), tg = taken.getContext('2d');
  const parts = D.parts.map((d) => {
    let s;
    if (d.mode === 'detach') {
      // région du contour, moins ce qu'une pièce précédente a déjà pris
      const src = cvs(im.naturalWidth, im.naturalHeight), sg = src.getContext('2d');
      sg.drawImage(im, 0, 0); sg.globalCompositeOperation = 'destination-out'; sg.drawImage(taken, 0, 0);
      s = cut(src, d, k);
      shapePath(tg, d, k); tg.fill();
    } else s = cut(body, d, k); // collée au corps : découpée dans le corps (sans les pièces qui se détachent)
    const out = { d, s, flash: flashOf(s) };
    if (d.mode === 'wreck') out.wreck = wreckOf(s);
    if (d.root) { const r = cut(body, { ell: d.root }, k); out.root = { s: r, wreck: wreckOf(r) }; }
    return out;
  });
  const decor = (D.decor || []).map(([x, y, r, spin]) => ({ x, y, r, spin: spin ?? 1, s: cut(im, { ell: [x, y, r, r, 0] }, k) }));
  const P = bossPalette(D.pal), px = 2;
  const A = {
    D, k, u: D.units / (D.span[1] - D.span[0]), body, glowBody, parts, decor, img: true,
    wounds: [15, 26, 36].map((r) => ({ r, s: woundArt(D.pal, P, px, r) })),
    chunks: [1, 2, 3].map((n) => chunkArt(D.pal, P, px, 14, 70 + n)),
  };
  A.byDef = new Map(parts.map((p) => [p.d, p]));
  A.AA = { draw: (c, b, t) => drawImageBoss(c, b, t), drawCore: (c, b, p, t) => drawImageCore(c, b, p, t) };
  if (cache.size > 2) cache.clear();
  cache.set(arch, A);
  return A;
}

// ---------- Mise en place sur un boss (après sa construction normale) ----------
// Reprend les pièces du boss d'origine (points de vie, attaques) et les replace sur le dessin.
export function applyBossImage(b) {
  const A = bossImageArt(b.archId);
  if (!A) { preloadBossImage(b.archId); return null; }
  const D = A.D;
  if (D.chain) {
    b.col = { ...D.pal };
    for (const p of b.parts) p.r = p.kind === 'core' ? D.head.r : p.tail ? D.tail.r : D.seg.r;
    for (const p of b.parts) if (p.tail) { p.name = 'Queue'; p.img = { msg: 'Queue tranchée !' }; }
    const lay = b.A.layout;
    b.A = Object.assign(Object.create(b.A), { move: chainMove, layout(bb, t) { lay.call(this, bb, t); headAhead(bb); } });
    return A;
  }
  const u = A.u, [cx, cy, cr] = D.core;
  const tpl = {};
  for (const p of b.parts) (tpl[p.kind] = tpl[p.kind] || []).push(p);
  const core = tpl.core[0];
  core.ox = core.bx = 0; core.oy = core.by = 0; core.r = cr * u;
  const parts = [core], used = {}, deco = [];
  const any = b.parts.find((p) => p.kind !== 'core');
  D.parts.forEach((d, i) => {
    const list = tpl[d.kind] || [], n = used[d.kind] = (used[d.kind] || 0) + 1;
    const T = list[n - 1] || list[0] || any;
    const p = list[n - 1] ? T : Object.assign({}, T, { kind: d.kind, data: {}, alive: true, flash: 0, cd: rand(0.8, 2.2) + (T.rate || 0) * 0.3 });
    p.img = d; p.i = i;
    if (d.name) p.name = d.name;
    p.ox = p.bx = (d.hit[0] - cx) * u; p.oy = p.by = (d.hit[1] - cy) * u; p.r = d.hit[2] * u;
    if (d.pivot) { p.px = (d.pivot[0] - cx) * u; p.py = (d.pivot[1] - cy) * u; }
    (d.deco ? deco : parts).push(p);
  });
  // Pièces « deco » : placées derrière le noyau, les tirs ne pouvaient pas les atteindre (ils s'arrêtent sur le noyau fermé).
  // Elles restent dessinées intactes mais ne se ciblent plus et ne tirent plus ; leur vie renforce les autres pièces.
  if (deco.length) {
    const rest = parts.filter((p) => p !== core), base = rest.reduce((a, p) => a + p.max, 0), extra = deco.reduce((a, p) => a + p.max, 0);
    if (base > 0) for (const p of rest) p.max *= (base + extra) / base;
    for (const p of deco) { p.alive = true; p.att = null; p.shield = false; p.sw = 0; p.tx = p.ty = 0; }
  }
  b.parts = parts;
  b.deco = deco; b.drawParts = deco.length ? parts.concat(deco) : parts;
  b.col = { ...D.pal };
  // animation propre au dessin (balancement des bras, battement des ailes)
  const ov = { layout: imgLayout };
  if (D.hover) ov.move = hoverMove; // dessin enroulé : il flotte au lieu de serpenter
  b.A = Object.assign(Object.create(b.A), ov);
  return A;
}
// le ver serpente à travers l'écran (grande boucle en huit), le corps suit la trajectoire de la tête
function chainMove(b, dt) {
  const W = 400;
  if (!b.dive) b.mt = (b.mt || 0) + dt * (1 + b.rage * 0.08); // pendant un plongeon, la boucle en huit attend
  const bx = W / 2 + Math.sin(b.mt * 0.62) * W * 0.27, by = b.ty + 40 + Math.sin(b.mt * 1.24) * 70;
  if (!diveMove(b, dt, [bx, by])) { b.x = bx; b.y = by; }
  b.hist.push(b.x, b.y);
  if (b.hist.length > 2400) b.hist.splice(0, 2);
}
// la tête (le noyau) est dessinée en avant de la trajectoire, dans le sens de la marche
function chainDir(b) {
  const s1 = b.parts.find((p) => p.kind !== 'core' && (p.alive || p.tail));
  return s1 ? Math.atan2(-s1.oy, -s1.ox) : Math.PI / 2;
}
function headAhead(b) {
  const a = chainDir(b), F = b.art && b.art.D && b.art.D.head ? b.art.D.head.ahead : 40;
  b.core.ox = Math.cos(a) * F; b.core.oy = Math.sin(a) * F; b.headA = a;
}
// dessine un sprite du ver orienté selon a (retourné quand il va vers la gauche, pour rester « à l'endroit »)
function drawOriented(c, S, a, img, alpha) {
  const u = S.sc;
  c.save(); c.rotate(a); if (Math.cos(a) < 0) c.scale(1, -1); c.rotate(-S.base);
  const s = S.s; if (alpha !== undefined) c.globalAlpha = alpha;
  c.drawImage(img || s.c, (s.x - S.ax) * u, (s.y - S.ay) * u, s.w * u, s.h * u);
  c.restore();
}
function drawChain(c, b, t) {
  const A = b.art, segs = b.parts.filter((p) => p.kind !== 'core' && (p.alive || p.tail));
  const glowA = Math.min(1, 0.35 + 0.2 * Math.sin(t * 4) + b.beat * 0.35 + (b.fury ? 0.25 : 0));
  for (let k = segs.length - 1; k >= 0; k--) {
    const p = segs[k], prev = k > 0 ? segs[k - 1] : { ox: 0, oy: 0 };
    c.save(); c.translate(p.ox, p.oy);
    if (p.tail) {
      const a = Math.atan2(p.oy - prev.oy, p.ox - prev.ox);
      if (p.alive) {
        drawOriented(c, A.tail, a + Math.sin(t * 3) * 0.12);
        if (p.flash > 0) { c.globalCompositeOperation = 'lighter'; drawOriented(c, A.tail, a, A.tail.flash, Math.min(0.55, p.flash * 8)); c.globalCompositeOperation = 'source-over'; }
      } else stump(c, b, 0, 0, 12, t, p.i);
    } else {
      const a = Math.atan2(prev.oy - p.oy, prev.ox - p.ox);
      drawOriented(c, A.seg, a);
      if (A.seg.g) { c.globalCompositeOperation = 'lighter'; drawOriented(c, A.seg, a, A.seg.g.c, glowA * (0.7 + 0.3 * Math.sin(t * 5 + p.i))); c.globalCompositeOperation = 'source-over'; }
      if (p.flash > 0) { c.globalCompositeOperation = 'lighter'; drawOriented(c, A.seg, a, A.seg.flash, Math.min(0.55, p.flash * 8)); c.globalCompositeOperation = 'source-over'; }
    }
    c.restore();
  }
}
function drawChainHead(c, b, p, t) {
  const A = b.art, a = b.headA ?? Math.PI / 2;
  drawOriented(c, A.head, a);
  c.globalCompositeOperation = 'lighter';
  if (A.head.g) drawOriented(c, A.head, a, A.head.g.c, Math.min(1, 0.3 + 0.2 * Math.sin(t * 4) + b.beat * 0.3));
  if (p.flash > 0) drawOriented(c, A.head, a, A.head.flash, Math.min(0.55, p.flash * 8));
  // œil rouge qui brille (plus fort en Furie)
  const D = A.D.head, ex = (535 - D.anchor[0]) * D.scale, ey = (210 - D.anchor[1]) * D.scale;
  c.save(); c.rotate(a); if (Math.cos(a) < 0) c.scale(1, -1); c.rotate(-A.head.base);
  glowAt(c, b.fury ? '#ff2030' : '#ff5040', ex, ey, 10 + 3 * Math.sin(t * 8), 0.55 + (b.coreOpen ? 0.3 : 0));
  c.restore();
  c.globalCompositeOperation = 'source-over';
}
function hoverMove(b, dt) {
  b.mt = (b.mt || 0) + dt * (1 + b.rage * 0.06);
  b.x = b.g && b.g.player ? 200 + Math.sin(b.mt * 0.42) * 56 : 200; b.y = b.ty + Math.sin(b.mt * 0.85) * 12;
}
function imgLayout(b, t) {
  const fury = b.fury ? 1.6 : 1, pl = b.g && b.g.player;
  for (const p of b.parts) {
    const d = p.img;
    p.tx = p.ty = 0;
    const L = p.alive && p.px !== undefined ? limbPose(p) : null; // frappe de membre en cours
    if (!d || (!d.sway && !L) || !p.alive) { if (d) { p.sw = 0; p.ox = p.bx; p.oy = p.by; } continue; }
    let a = d.sway ? d.sway * Math.sin(t * (d.sp || 1.5) * fury + (d.ph || 0) + p.i) * (d.sp > 6 ? 1 : fury) : 0;
    if (L) a = L.rot + a * L.sw;
    p.sw = a;
    const dx = p.bx - p.px, dy = p.by - p.py, c = Math.cos(a), s = Math.sin(a);
    p.ox = p.px + dx * c - dy * s; p.oy = p.py + dx * s + dy * c;
    if (L) { p.tx = L.ex; p.ty = L.ey; p.ox += L.ex; p.oy += L.ey; continue; }
    // morsure : la pièce plonge vers le joueur (têtes de l'Hydre)
    const lg = (p.data && p.data.lg) || 0;
    if (lg > 0 && pl) {
      const k = Math.sin(Math.PI * Math.min(1, lg / 0.7)) * 26, wx = b.x + p.ox * b.sc, wy = b.y + p.oy * b.sc, an = Math.atan2(pl.y - wy, pl.x - wx);
      p.tx = Math.cos(an) * k; p.ty = Math.sin(an) * k; p.ox += p.tx; p.oy += p.ty;
    }
  }
}

// ---------- Dessin ----------
function drawPiece(c, A, s, rot, pvx, pvy, img) {
  const D = A.D, u = A.u, [cx, cy] = D.core;
  const x = (s.x - cx) * u, y = (s.y - cy) * u, w = s.w * u, h = s.h * u;
  if (rot) { c.save(); c.translate(pvx, pvy); c.rotate(rot); c.translate(-pvx, -pvy); c.drawImage(img || s.c, x, y, w, h); c.restore(); }
  else c.drawImage(img || s.c, x, y, w, h);
}
// pièce mobile : rotation autour de son attache, décalage de morsure, apparition progressive (repousse)
function drawDetach(c, A, p, img, b, t) {
  const P = A.byDef.get(p.img), g = p.data && p.data.grow !== undefined ? p.data.grow : 1;
  if (g <= 0.02) return;
  if (b && !img && p.limb) drawLimbTube(c, b, p, t); // le bras qui s'allonge, sous la pièce
  const a0 = c.globalAlpha; if (g < 1) c.globalAlpha = a0 * g;
  if (p.tx || p.ty) { c.save(); c.translate(p.tx, p.ty); }
  drawPiece(c, A, P.s, p.sw, p.px || 0, p.py || 0, img);
  if (p.tx || p.ty) c.restore();
  c.globalAlpha = a0;
}
function drawImageBoss(c, b, t) {
  const A = b.art, D = A.D, u = A.u, [cx, cy] = D.core;
  const X = -cx * u, Y = -cy * u, S = 1024 * u;
  // pièces mobiles « derrière » (tentacules, ailes)
  const all = b.drawParts || b.parts; // pièces + décor intact
  for (const p of all) { const d = p.img; if (d && d.mode === 'detach' && d.behind && p.alive) drawDetach(c, A, p, null, b, t); }
  c.drawImage(A.body, X, Y, S, S);
  // néons qui respirent au rythme
  if (A.glowBody) {
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = Math.min(1, 0.32 + 0.18 * Math.sin(t * 3.2) + b.beat * 0.35 + (b.fury ? 0.2 : 0));
    c.drawImage(A.glowBody, X, Y, S, S);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  // décors flottants (orbes) : flottent et tournent
  A.decor.forEach((o, i) => {
    const ox = (o.x - cx) * u, oy = (o.y - cy) * u + Math.sin(t * 1.7 + i * 1.3) * 3, r = o.r * u;
    c.save(); c.translate(ox, oy); c.rotate(t * (i % 2 ? -1.4 : 1.1) * o.spin); c.drawImage(o.s.c, -r - u, -r - u, (r + u) * 2, (r + u) * 2); c.restore();
  });
  // épaves des pièces détruites, puis pièces encore en vie par-dessus (là où elles se recouvrent)
  let wrecked = false;
  for (const p of b.parts) {
    const d = p.img; if (!d || p.alive) continue;
    const P = A.byDef.get(d);
    if (P.wreck) { drawPiece(c, A, P.s, 0, 0, 0, P.wreck); wrecked = true; }
    if (P.root) { drawPiece(c, A, P.root.s, 0, 0, 0, P.root.wreck); wrecked = true; }
  }
  if (wrecked) for (const p of all) { const d = p.img; if (d && d.mode === 'wreck' && p.alive) drawPiece(c, A, A.byDef.get(d).s, 0, 0, 0); }
  // pièces mobiles devant
  for (const p of all) { const d = p.img; if (d && d.mode === 'detach' && !d.behind && p.alive) drawDetach(c, A, p, null, b, t); }
  // plaies qui rougeoient
  for (const p of b.parts) {
    const d = p.img; if (!d || p.alive) continue;
    if (d.mode === 'detach' && d.stump === false) continue; // pièce flottante (auréole) : rien ne reste
    if (d.mode === 'detach') stump(c, b, p.px || 0, p.py || 0, Math.max(9, p.r * 0.62), t, p.i);
    else { c.globalCompositeOperation = 'lighter'; glowAt(c, '#ff6a1a', p.ox, p.oy, p.r * 0.9, 0.18 + 0.12 * Math.sin(t * 7 + p.i)); c.globalCompositeOperation = 'source-over'; }
  }
  // flash d'impact : la pièce touchée s'illumine en blanc
  c.globalCompositeOperation = 'lighter';
  for (const p of b.parts) {
    const d = p.img; if (!d || !p.alive || !(p.flash > 0)) continue;
    const P = A.byDef.get(d); c.globalAlpha = Math.min(0.55, p.flash * 8);
    if (d.mode === 'detach') drawDetach(c, A, p, P.flash); else drawPiece(c, A, P.s, 0, 0, 0, P.flash);
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
// moignon : cratère noirci qui rougeoie et crache des étincelles
function stump(c, b, x, y, R, t, i) {
  const cr = sprite('bimgCrater', 64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(8,3,3,0.95)'); gr.addColorStop(0.55, 'rgba(20,8,6,0.75)'); gr.addColorStop(1, 'rgba(20,8,6,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, 0.5);
  c.drawImage(cr.c, x - R, y - R, R * 2, R * 2);
  c.globalCompositeOperation = 'lighter';
  glowAt(c, '#ff4a1a', x, y, R * 1.1, 0.22 + 0.12 * Math.sin(t * 9 + i));
  glowAt(c, '#ffb060', x, y, R * 0.4, 0.2 + 0.15 * Math.sin(t * 13 + i));
  c.globalCompositeOperation = 'source-over';
  if (Math.random() < 0.06) { const wx = b.x + x * b.sc, wy = b.y + y * b.sc; fx.spark(wx, wy, rand(-60, 60), rand(20, 110), 0.4, 6, '#ffb060', 1.2); }
}
function drawImageCore(c, b, p, t) {
  const A = b.art, col = A.D.coreCol || b.col.cg, r = p.r;
  const pul = 1 + 0.08 * Math.sin(t * 5) + b.beat * 0.12, open = b.coreOpen ? 1 : 0.45;
  c.globalCompositeOperation = 'lighter';
  glowAt(c, col, 0, 0, r * 1.9 * pul, 0.32 * open + 0.12);
  glowAt(c, '#ffffff', 0, 0, r * 0.7 * pul, 0.35 * open + (b.fury ? 0.25 : 0));
  if (b.fury) glowAt(c, '#ff3a5a', 0, 0, r * 1.5 * pul, 0.35 + 0.2 * Math.sin(t * 10));
  c.globalCompositeOperation = 'source-over';
}
// débris : une pièce qui se détache tombe en tournoyant (dessin d'origine)
export function bossImageDebris(b, p) {
  const A = b.art, d = p.img;
  if (A && A.chain) {
    const S = p.tail ? A.tail : A.seg, u = S.sc * b.sc, w = S.s.w * u, h = S.s.h * u;
    return { x: p.x, y: p.y, vx: rand(-40, 40), vy: rand(-70, -30), rot: rand(TAU), vr: rand(-2, 2), r: 14, col: b.col, t: 0, spr: { cv: S.s.c, ox: w / 2, oy: h / 2, w, h } };
  }
  if (!A || !A.img || !d || d.mode !== 'detach') return null;
  const P = A.byDef.get(d), u = A.u * b.sc, w = P.s.w * u, h = P.s.h * u;
  const [cx, cy] = A.D.core, sx = b.x + (P.s.x + P.s.w / 2 - cx) * u + (p.tx || 0) * b.sc, sy = b.y + (P.s.y + P.s.h / 2 - cy) * u + (p.ty || 0) * b.sc; // un membre tendu tombe là où il est
  return { x: sx, y: sy, vx: rand(-40, 40), vy: rand(-70, -30), rot: p.sw || 0, vr: rand(-1.6, 1.6), r: 14, col: b.col, t: 0, spr: { cv: P.s.c, ox: w / 2, oy: h / 2, w, h } };
}
