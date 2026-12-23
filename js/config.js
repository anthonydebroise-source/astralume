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
  appVersion: '1.3.0',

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
    simulation: false,           // true = achats simulés (tests) ; false = « Bientôt disponible » tant que les vrais achats ne sont pas branchés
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

  // ---------- En ligne : classement, parrainage, statistiques anonymes (Supabase) ----------
  // Laisser vide = tout est coupé (le jeu marche normalement, sans classement en ligne).
  // Mise en place : docs/serveur/GUIDE_EN_LIGNE.md
  //   url : « Project URL » de Supabase, du genre https://abcdefgh.supabase.co
  //   cle : la clé « Publishable » (sb_publishable_…) ou l'ancienne clé « anon public » (eyJ…).
  //         Elle est faite pour être publique. Ne JAMAIS mettre la clé secrète (sb_secret_… / service_role).
  online: { url: 'https://hrccwbevzonsaorsykbq.supabase.co', cle: 'sb_publishable_RuDafiVYx_S_Rhv8dVzrTQ_c_t68MF4' },
  // Cadeaux du parrainage : pour le nouveau joueur invité (une fois), et pour le parrain (par ami, jusqu'à « max » amis)
  parrainage: { filleul: { gems: 30, chest: 'prism' }, parrain: { gems: 25, chest: 'astral' }, max: 10 },

  // ---------- Événements de saison (Noël…) ----------
  // Les dates de chaque événement sont dans js/economy/evenements.js.
  // Une récompense EXCLUSIVE ne se gagne que pendant son événement ; elle reste ensuite visible
  // dans la « Collection des événements ». La revente plus tard se règle ici (coupée par défaut).
  events: {
    annonceJours: 14,            // l'événement est annoncé (compte à rebours) ce nombre de jours avant
    vente: {
      actif: false,              // true = les récompenses d'événements PASSÉS s'achètent dans la Collection
      gemmes: true,              // prix en gemmes (monnaie du jeu)
      argent: false,             // prix en vrai argent (il faudra créer le produit dans App Store Connect)
    },
  },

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
