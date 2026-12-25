// Juge de danse : reçoit les points du corps image par image, décide si le chrono avance.
// Aucune dépendance au navigateur, pour pouvoir être testé avec Node.
export const REGLAGES = {
  duree: 10000,        // ms de danse à cumuler
  demiTours: 2,        // 2 changements face/dos = 1 tour complet
  visibilite: 0.5,
  fenetreMains: 1000,  // ms observées pour juger le mouvement des mains
  amplitudeMains: 0.25,// déplacement minimal, en longueurs de buste
  margeBras: 0.25,     // poignets au-dessus des épaules, en longueurs de buste
  fenetreJambe: 3000,  // il faut lever une jambe au moins toutes les 3 s
  jambeHaute: 0.22, jambeBasse: 0.12, // écart de hauteur entre les genoux ou les chevilles
  epaules: 0.25,       // largeur d'épaules signée minimale pour dire « face » ou « dos »
  maintienFace: 200,
  tolerance: 300,      // ms de perte de détection pardonnées
  pasMax: 400,         // une image ne peut pas compter plus que ça
};
// Indices MediaPipe Pose
const EG = 11, ED = 12, PG = 15, PD = 16, HG = 23, HD = 24, GG = 25, GD = 26, CG = 27, CD = 28;

export function creerJuge(reglages = {}) {
  const R = { ...REGLAGES, ...reglages };
  let chrono = 0, precedent = null, demiTours = 0;
  let dernierCorps = -Infinity, derniersBras = -Infinity, derniereJambe = -Infinity;
  let jambeLevee = false, face = 0, faceVue = 0, faceDepuis = 0, mains = [];

  function voir(t, p, ratio) {
    const ok = (i, seuil = R.visibilite) => (p[i].visibility ?? 1) >= seuil;
    if (![EG, ED, HG, HD, GG, GD].every((i) => ok(i))) return;
    const x = (i) => p[i].x * ratio, y = (i) => p[i].y;
    const epX = (x(EG) + x(ED)) / 2, epY = (y(EG) + y(ED)) / 2;
    const buste = Math.hypot(epX - (x(HG) + x(HD)) / 2, epY - (y(HG) + y(HD)) / 2);
    if (buste < 0.05) return;
    dernierCorps = t;

    if (ok(PG, 0.3) && ok(PD, 0.3) && y(EG) - y(PG) > R.margeBras * buste && y(ED) - y(PD) > R.margeBras * buste) derniersBras = t;
    const brasLeves = t - derniersBras <= R.tolerance;

    mains.push({ t, l: (x(EG) - x(ED)) / buste, v: [(x(PG) - epX) / buste, (y(PG) - epY) / buste, (x(PD) - epX) / buste, (y(PD) - epY) / buste] });

    const ecart = Math.max(Math.abs(y(GG) - y(GD)), ok(CG) && ok(CD) ? Math.abs(y(CG) - y(CD)) : 0) / buste;
    if (!jambeLevee && ecart > R.jambeHaute) { jambeLevee = true; derniereJambe = t; }
    else if (jambeLevee && ecart < R.jambeBasse) jambeLevee = false;

    // De face, l'épaule gauche est à droite de l'image ; de dos, c'est l'inverse.
    const largeur = (x(EG) - x(ED)) / buste;
    const vue = largeur > R.epaules ? 1 : largeur < -R.epaules ? -1 : 0;
    if (vue !== faceVue) { faceVue = vue; faceDepuis = t; }
    if (vue && vue !== face && t - faceDepuis >= R.maintienFace && brasLeves) {
      if (face) demiTours++;
      face = vue;
    }
  }

  function mainsBougent(t) {
    mains = mains.filter((m) => t - m.t <= R.fenetreMains);
    if (mains.length < 3) return false;
    // Tourner sur soi déplace déjà les mains de côté, en proportion de la largeur
    // d'épaules : on retire cette part pour ne garder que le mouvement propre des mains.
    const moy = (a) => a.reduce((n, v) => n + v, 0) / a.length;
    const l = mains.map((m) => m.l), lm = moy(l), varL = moy(l.map((v) => (v - lm) ** 2));
    const e = [0, 1, 2, 3].map((k) => {
      let v = mains.map((m) => m.v[k]);
      if (k % 2 === 0) {
        const vm = moy(v), pente = moy(v.map((n, i) => (n - vm) * (l[i] - lm))) / (varL + 0.001);
        v = v.map((n, i) => n - pente * (l[i] - lm));
      }
      return Math.max(...v) - Math.min(...v);
    });
    return Math.hypot(e[0], e[1]) > R.amplitudeMains && Math.hypot(e[2], e[3]) > R.amplitudeMains;
  }

  return {
    // t en ms, points = 33 repères MediaPipe (ou null), ratio = largeur / hauteur de l'image
    image(t, points, ratio) {
      const pas = precedent === null ? 0 : Math.min(Math.max(t - precedent, 0), R.pasMax);
      precedent = t;
      if (points) voir(t, points, ratio);
      const corps = t - dernierCorps <= R.tolerance;
      const bras = corps && t - derniersBras <= R.tolerance;
      const bougent = mainsBougent(t) && corps;
      const jambes = corps && t - derniereJambe <= R.fenetreJambe;
      const danse = corps && bras && bougent && jambes;
      if (danse) chrono = Math.min(chrono + pas, R.duree);
      const tour = demiTours >= R.demiTours;
      return { corps, bras, mains: bougent, jambes, tour, danse, chrono, demiTours, fini: chrono >= R.duree && tour };
    },
  };
}
