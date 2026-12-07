# Mettre AstralFury en ligne : classement, parrainage, statistiques

Le jeu sait déjà tout faire. Il lui manque juste **une petite base de données en ligne**.
On utilise **Supabase**, gratuit pour un projet comme le tien. Il faut environ 10 minutes.

Ce que ça débloque dans le jeu :

- **Classement** (Modes → 🏆 Classement) : progression, survie, défi du jour, ruée, flocons de Noël.
- **Parrainage** : chaque joueur a un code et un lien d'invitation.
  - L'ami invité reçoit 30 gemmes et un coffre Prisme.
  - Le parrain reçoit 25 gemmes et un coffre Astral par ami, jusqu'à 10 amis.
- **Statistiques anonymes** : quels niveaux bloquent, combien de joueurs reviennent, jusqu'où ils vont…

Tant que ce n'est pas fait, le jeu marche normalement. Le classement affiche simplement « bientôt disponible ».

---

## Étape 1 — Créer ton compte

1. Va sur **https://supabase.com** et touche **Start your project**.
2. Connecte-toi avec **GitHub**, le même compte que pour le jeu. Une adresse e-mail marche aussi.

## Étape 2 — Créer le projet

1. Touche **New project**. Si on te demande une « organization », accepte celle proposée (plan **Free**).
2. Remplis :
   - **Project name** : `astralfury`
   - **Database password** : touche **Generate a password**, puis garde-le dans tes notes. Tu n'en auras pas besoin au quotidien, et tu ne dois **pas** me l'envoyer.
   - **Region** : **Europe**, par exemple *West EU (Paris)* ou *Central EU (Frankfurt)*.
3. Touche **Create new project** et attends 1 à 2 minutes que le projet soit prêt.

## Étape 3 — Installer la base du jeu (copier-coller)

1. Ouvre ce lien :
   **https://github.com/anthonydebroise-source/astralume/blob/main/docs/serveur/supabase.sql**
2. Touche l'icône **Copy raw file** (deux petits carrés, en haut à droite du texte).
   Sur iPhone, tu peux aussi ouvrir la version brute, puis *Tout sélectionner* → *Copier* :
   https://raw.githubusercontent.com/anthonydebroise-source/astralume/main/docs/serveur/supabase.sql
3. Dans Supabase, menu de gauche : **SQL Editor**, puis **New query**.
4. Colle tout le texte et touche **Run**, en bas à droite.
5. Le message **« Success. No rows returned »** doit s'afficher.

Si Supabase affiche une alerte sur une « destructive operation », c'est normal : touche **Run this query**.
Le script n'efface rien, et tu peux le relancer sans risque.

## Étape 4 — Récupérer les 2 informations à me donner

Dans Supabase, touche la **roue dentée ⚙️ (Project Settings)** en bas du menu de gauche.

1. **L'adresse du projet** (*Project URL*), dans **Data API**.
   Elle ressemble à `https://abcdefghijkl.supabase.co`.
2. **La clé publique**, dans **API Keys** : c'est la **Publishable key**, qui commence par `sb_publishable_…`.
   Si tu vois plutôt une clé **anon public** (qui commence par `eyJ…`), c'est l'ancienne version de la même clé : elle marche aussi.

Ces deux informations sont **faites pour être publiques** : elles sont dans le jeu, sur le téléphone de chaque joueur.
Tu peux me les envoyer sans risque, directement dans notre conversation.

⚠️ **Ne m'envoie jamais** :

- la clé **secret** (`sb_secret_…`) ou **service_role** ;
- le **mot de passe de la base**.

Avec ces deux-là, on peut tout lire et tout effacer.

## Étape 5 — Me les envoyer

Écris-moi par exemple :
« Voici l'URL : https://…supabase.co et la clé : sb_publishable_… »

Je les branche dans le jeu (fichier `js/config.js`) et je publie la mise à jour.
Dès que des joueurs lancent le jeu, la table **joueurs** se remplit : tu peux la voir dans Supabase → **Table Editor**.

> Le classement fonctionne sur le **site du jeu** et sur l'app installée sur l'écran d'accueil.
> L'aperçu à l'intérieur de Claude peut bloquer les connexions extérieures : c'est normal.

---

## Voir les statistiques toi-même

Supabase → **SQL Editor** → **New query**. Colle **une** de ces lignes, puis touche **Run** :

| Ce que tu veux savoir | Ligne à coller |
|---|---|
| Nouveaux joueurs et joueurs actifs par jour | `select * from statistiques.joueurs_par_jour;` |
| Les niveaux qui font le plus perdre | `select * from statistiques.niveaux order by pct_echec desc nulls last;` |
| Jusqu'où les joueurs sont allés | `select * from statistiques.progression;` |
| Combien de jours différents chacun a joué | `select * from statistiques.fidelite;` |
| Paliers atteints à Noël | `select * from statistiques.noel;` |

## Analyser les statistiques ensemble

Deux solutions :

1. **Le plus simple** : Supabase → **Table Editor** → table **evenements** → **Export** → **CSV**.
   Envoie-moi ce fichier dans la conversation et je te fais un tableau de bord complet. Les numéros de joueurs sont anonymes.
2. **Le plus pratique au quotidien** : dis-moi « analyse les statistiques du jeu ».
   Je te demanderai la clé **secret** via un **formulaire sécurisé de Claude**, jamais en la collant dans le chat.
   Elle est gardée dans les réglages de l'environnement. Ensuite, je peux lire les chiffres moi-même à chaque fois que tu me le demandes.

---

## Bon à savoir

- **Gratuit** : le plan Free suffit largement pour des milliers de joueurs (500 Mo de données).
- **Mise en veille** : un projet gratuit **sans aucune activité pendant 7 jours** est mis en pause.
  Supabase t'envoie un e-mail avant : il suffit de toucher **Restore** dans le tableau de bord.
  Tant que des gens jouent, ça n'arrive pas.
- **Vie privée** :
  - le jeu n'envoie ni nom réel, ni e-mail, ni position, seulement un numéro tiré au hasard, le nom de pilote choisi dans le jeu et les parties jouées ;
  - chaque joueur peut couper les statistiques dans **Réglages → Confidentialité** ;
  - pour une sortie officielle sur l'App Store, il faudra ajouter une page « politique de confidentialité ». Je pourrai te la rédiger.
- **Tricheurs** :
  - le serveur refuse les scores absurdes et garde seulement le meilleur score de chaque joueur ;
  - pour un test entre amis, c'est suffisant ;
  - en cas de faux score, Supabase → **Table Editor** → **scores** : supprime la ligne.
