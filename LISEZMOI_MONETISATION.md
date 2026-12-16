# AstralFury — monétisation, statistiques et passage en app iPhone

Ce guide explique comment le jeu est préparé pour devenir une app iPhone (Capacitor), avec des pubs à récompense et des achats intégrés.
**Aujourd'hui, tout est simulé** : aucune vraie pub, aucun vrai paiement. Le jeu se joue en entier sans rien payer.
Les boutons d'achat affichent « Bientôt disponible » (le clic est quand même compté dans les statistiques : `achat_clic` avec `bientot: true`). Pour retrouver les achats simulés pendant des tests, mettre `iap.simulation: true` dans `js/config.js`.

---

## 1. Où sont les modules

| Fichier | Rôle |
|---|---|
| `js/config.js` | **Tous les réglages modifiables** : détection web / app, prix affichés, limites de pubs, contenu des produits, équilibrage, adresse publique du jeu. |
| `js/economy/save.js` | **Sauvegarde** : un seul fichier lit et écrit le stockage. Numéro de version et migrations, copie de secours, protection contre une sauvegarde abîmée, stockage interchangeable (navigateur aujourd'hui, Capacitor Preferences demain). |
| `js/monetisation.js` | **Pubs et achats** : `montrerPubRecompense(raison)`, `acheter(produit)`, `restaurerAchats()`, limites par jour / par partie, contenu des produits. |
| `js/stats.js` | **Statistiques** : `logEvent(nom, détails)`. Écrit dans la console aujourd'hui, prêt pour GameAnalytics. |
| `js/platform.js` | **Différences web / app** : partage, presse-papiers, vibrations, pause / reprise, liens entrants, service worker. |
| `js/engine/quality.js` | **Qualité graphique** (Auto / Max / Équilibré / Éco) et compteur d'images par seconde. |
| `js/ui/screens-offers.js` | **Affichage** : écran Offres, bouton de pub `adButton(...)`, « Gains ×2 », fenêtre du Pack de départ. |
| `tools/capacitor-www.mjs` | Prépare le dossier `www/` que Capacitor met dans l'app. |

### Les pubs à récompense actuelles (toujours au choix, jamais imposées)

| Emplacement (`raison`) | Où | Récompense | Limite (dans `config.js`) |
|---|---|---|---|
| `double` | Écran de fin de niveau | Pièces et cristaux du niveau ×2 | 5 par jour |
| `continue` | Après une défaite (« Continuer ? ») | Repartir sans payer de cristaux | 1 par partie |
| `chest` | Trésors → Coffres | Un Coffre Néon gratuit | 1 par jour |
| `wheel` | Trésors → Roue | Un tour de roue bonus | 2 par jour |

Avec le **Pass VIP**, la récompense est donnée tout de suite, sans vidéo (les limites restent les mêmes).

### Les produits

| Identifiant | Prix | Type | Contenu (toujours fixe, jamais aléatoire) |
|---|---|---|---|
| `pass_vip` | 4,99 € | Achat unique, à vie | Récompenses des pubs sans vidéo + vaisseau exclusif « Souverain » (Étincelle dorée) |
| `pack_depart` | 1,99 € | Achat unique, proposé une seule fois après le premier colosse | Drone Égide (un autre s'il est déjà possédé) + peinture exclusive « Pionnier » pour Étincelle + 3 boosts de chaque |

Règle importante (Apple et honnêteté) : **aucun achat en argent réel ne donne de contenu aléatoire**. Les coffres et la roue s'obtiennent uniquement avec la monnaie gagnée en jouant.

### Les statistiques envoyées

`premiere_ouverture`, `niveau_debut`, `niveau_fin`, `niveau_echec` (avec le numéro de niveau), `boss_vaincu`, `pub_regardee` (avec la raison), `achat_clic`, `achat_reussi`.
Pour les voir : ouvrir la console du navigateur, chaque ligne commence par `[Stats]`.

---

## 2. Ajouter un emplacement de pub

Exemple : une pub « bouclier gratuit avant un niveau ».

1. **Limite** — dans `js/config.js`, ajouter une ligne dans `ads.limits` :
   ```js
   bouclier: { perDay: 3 },        // ou { perGame: 1 } pour « une fois par partie »
   ```
2. **Texte de la pub simulée** — dans `js/monetisation.js`, fonction `libelle()`, ajouter :
   ```js
   bouclier: 'Récompense : bouclier gratuit',
   ```
3. **Bouton** — dans l'écran voulu (fichier `js/ui/…`), importer `adButton` depuis `./screens-offers.js` puis :
   ```js
   adButton('bouclier', 'Bouclier gratuit', () => {
     S.boosts.shield = (S.boosts.shield || 0) + 1;   // la récompense
     saveSoon(); refresh();
   })
   ```
   Le bouton affiche tout seul « pub · 3 restantes », disparaît (ou affiche « Revenez demain ») quand la limite est atteinte, et passe en mode « VIP : sans pub » pour les joueurs VIP.
   Option `{ game }` pour une limite par partie, `{ hideWhenOut: true }` pour cacher le bouton quand il n'y a plus de pub.
4. **Statistiques** : rien à faire, `pub_regardee` est envoyé automatiquement avec la raison `bouclier`.

Règles à respecter : la pub reste **toujours au choix** du joueur, ne coupe jamais une partie en cours, et la récompense est donnée **seulement** si la vidéo a été vue jusqu'au bout.

---

## 3. Ajouter un produit

Exemple : un « Pack Nova » à 0,99 €.

1. **Créer le produit dans App Store Connect** (Apple) avec exactement le même identifiant, par ex. `pack_nova`.
   Type « non consommable » pour un achat à vie (comme le Pass VIP), « consommable » pour un achat répétable.
2. **Déclarer le produit** — dans `js/config.js`, section `products` :
   ```js
   pack_nova: {
     id: 'pack_nova', type: 'permanent', price: '0,99 €', name: 'Pack Nova',
     perks: ['5 boosts Nova', 'Peinture « Aurore » pour Lance-Prisme'],
   },
   ```
   Dans l'app, le prix affiché devra venir d'Apple (il change selon le pays) : `price` sert seulement sur le web et en test.
3. **Dire ce que le produit donne** — dans `js/monetisation.js`, fonction `accorder(id)` :
   ```js
   if (id === 'pack_nova') S.boosts.nova = (S.boosts.nova || 0) + 5;
   ```
   Le contenu doit être **fixe** (jamais tiré au hasard).
4. **L'afficher** — dans `js/ui/screens-offers.js`, fonction `offersBody()`, ajouter `offerCard('pack_nova')`.
5. **Restaurer** : rien à faire, `restaurerAchats()` redonne tous les produits connus déjà payés.

---

## 4. Ce qui reste à faire pour l'app iPhone (Capacitor)

Il faut un Mac avec Xcode et un compte développeur Apple (99 € par an).

### Créer l'app
1. Installer Node.js, puis dans le dossier du jeu :
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/ios
   ```
   ```bash
   npx cap init AstralFury fr.astralfury.jeu --web-dir www
   ```
   (`fr.astralfury.jeu` est l'identifiant de l'app : à choisir une fois pour toutes.)
2. Préparer les fichiers du jeu, puis créer le projet iPhone :
   ```bash
   node tools/capacitor-www.mjs
   ```
   ```bash
   npx cap add ios
   ```
3. À chaque mise à jour du jeu : `node tools/capacitor-www.mjs` puis `npx cap sync ios`, puis ouvrir avec `npx cap open ios`.

### Brancher les vrais services (chaque point = une petite modification isolée)
| À faire | Où | Quoi |
|---|---|---|
| Sauvegarde native | `js/economy/save.js` | Installer `@capacitor/preferences`, puis remplacer la ligne `let STORE = webStorage;` par `let STORE = NATIVE ? capacitorStorage() : webStorage;` (rien d'autre à changer : le web garde le stockage du navigateur). La première ouverture recopie automatiquement l'ancienne sauvegarde. |
| Vraies pubs | `js/monetisation.js` → `adReelle()` | Installer un module AdMob pour Capacitor, puis dans `config.js` mettre `ads.real: NATIVE`. `adReelle()` doit renvoyer `true` seulement si la vidéo a été vue en entier. |
| Vrais achats | `js/monetisation.js` → `achatReel()` et `restaurationReelle()` | Installer un module d'achats intégrés (StoreKit) pour Capacitor, puis `iap.real: NATIVE`. Afficher le prix renvoyé par Apple. Le bouton « Restaurer mes achats » est obligatoire et existe déjà. |
| Statistiques | `js/stats.js` | Appeler `setStatsProvider({ send(ev) { … } })` avec GameAnalytics ; mettre `stats.console: false` pour la version publiée. |
| Partage, vibrations, pause | `js/platform.js` | Installer `@capacitor/share`, `@capacitor/clipboard`, `@capacitor/haptics`, `@capacitor/app` : ils sont utilisés automatiquement dès qu'ils sont présents. |
| Liens de partage | `js/config.js` → `publicUrl` | Mettre l'adresse publique du jeu (par ex. `https://anthonydebroise-source.github.io/astralume/` si GitHub Pages est activé), sinon les liens partagés depuis l'app ne s'ouvriront pas chez les amis. |
| Liens universels | Xcode + site web | Pour qu'un lien de duel ouvre directement l'app : activer « Associated Domains » dans Xcode et publier le fichier `apple-app-site-association` sur le site. Le jeu sait déjà recevoir ces liens. |
| Son | Xcode | Vérifier que le son démarre au premier toucher et se coupe en arrière-plan (déjà géré par `surPause` / `surReprise`). |
| Confidentialité | App Store Connect | Remplir la fiche « confidentialité » (pubs et statistiques). Les pubs personnalisées demandent l'autorisation de suivi d'Apple (ATT) : afficher la demande avant la première pub, ou utiliser des pubs non personnalisées. Si le jeu vise les enfants, les règles d'Apple sont plus strictes. |
| Service worker | — | Déjà désactivé dans l'app automatiquement. |
| Fichiers de développement | — | Déjà exclus par `tools/capacitor-www.mjs` (pages `dev-*.html`, outils, serveur). |
| Icône et écran de lancement | Xcode | Fournir l'icône 1024×1024 (on peut partir de `icons/icon-512.png` agrandie, idéalement refaite en 1024). |

### Vérifier avant d'envoyer à Apple
- Jouer un niveau en mode avion (tout est local : aucune ressource n'est chargée depuis Internet).
- Tester un achat avec un compte « Sandbox » d'Apple, puis supprimer et réinstaller l'app et toucher « Restaurer mes achats ».
- Mettre la qualité sur Auto, activer le compteur d'images/s, jouer sur le plus vieil iPhone disponible.
