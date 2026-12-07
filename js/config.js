// =====================================================================
//  CONFIG — tous les réglages qu'on peut vouloir changer sans toucher au jeu
//  (plateforme, prix affichés, limites de pubs, équilibrage, adresses).
// =====================================================================

// ---------- Plateforme ----------
// Dans l'app Capacitor, l'objet « window.Capacitor » existe et dit si l'on tourne en natif.
const CAP = typeof window !== 'undefined' ? window.Capacitor : null;
export const NATIVE = !!(CAP && typeof CAP.isNativePlatform === 'function' && CAP.isNativePlatform());
export const PLATFORM = NATIVE ? (typeof CAP.getPlatform === 'function' ? CAP.getPlatform() : 'native') : 'web';

export const CONFIG = {
  appVersion: '1.1.0',

  // Adresse publique du jeu (version web) : sert à fabriquer les liens de partage (duel, défi du jour).
  // Vide = adresse de la page actuelle. Ici : la page publique GitHub Pages (celle du QR code de partage).
  publicUrl: 'https://anthonydebroise-source.github.io/astralume/',
  // Serveur multijoueur (course en direct), au format wss://… — vide = mode désactivé
  relayUrl: '',

  // ---------- Pubs à récompense ----------
  ads: {
    // vraies pubs (AdMob) seulement dans l'app ; sur le web on simule toujours
    real: NATIVE && false,       // passer à « NATIVE » le jour où AdMob est branché
    simSeconds: 2,               // durée de la pub simulée
    // nombre maximum de pubs par jour et par emplacement (« perGame » : par partie)
    limits: {
      double: { perDay: 5 },     // doubler les gains en fin de niveau
      continue: { perGame: 1 },  // continuer après une défaite
      chest: { perDay: 1 },      // coffre gratuit quotidien
      wheel: { perDay: 2 },      // tour de roue bonus
    },
  },

  // ---------- Achats intégrés ----------
  iap: {
    real: NATIVE && false,       // passer à « NATIVE » le jour où les achats Apple sont branchés
  },
  // Produits : l'identifiant doit être le même que dans App Store Connect.
  // Aucun produit payant ne donne de contenu aléatoire (coffres et roue = monnaie du jeu seulement).
  products: {
    pass_vip: {
      id: 'pass_vip', type: 'permanent', price: '4,99 €', name: 'Pass VIP',
      perks: ['Récompenses des pubs sans regarder de vidéo', 'Vaisseau exclusif « Souverain »'],
    },
    pack_depart: {
      id: 'pack_depart', type: 'permanent', price: '1,99 €', name: 'Pack de départ', once: true,
      perks: ['Drone Égide', 'Peinture exclusive « Pionnier » pour Étincelle', '3 lots de chaque boost'],
    },
  },

  // ---------- Rendez-vous de la semaine ----------
  // Un événement qui n'existe qu'UN jour par semaine : butin doublé et grosses récompenses par palier.
  // jour : 0 = dimanche, 1 = lundi … 6 = samedi (le samedi est le jour où l'on joue le plus sur mobile)
  rdv: { jour: 6, essais: 3 },

  // ---------- Équilibrage ----------
  balance: {
    doubleMul: 2,                // « gains ×2 » : multiplicateur des pièces et cristaux du niveau
    packDrone: 'egide',          // drone offert par le pack de départ (un autre s'il est déjà possédé)
    packBoosts: { nova: 3, shield: 3, power: 3 },
    vipShip: 'souverain',        // vaisseau exclusif du pass VIP
    packAfterBoss: true,         // le pack est proposé une seule fois, après le premier colosse vaincu
  },

  // ---------- Statistiques ----------
  stats: {
    console: true,               // journal des événements dans la console (développement)
  },
};

// petite aide : limite d'un emplacement de pub
export const adLimit = (slot) => CONFIG.ads.limits[slot] || { perDay: 1 };
