# Réveil Danse

Page web qui sonne à l'heure choisie avec ta musique. Pour l'arrêter, il faut danser 10 secondes devant la caméra : bras au-dessus des épaules, mains en mouvement, jambes levées tour à tour, et au moins un tour complet. Le chrono se met en pause si tu t'arrêtes.

La vidéo est analysée sur le téléphone (MediaPipe Pose), sans enregistrement ni envoi.

## Chaque soir
1. Brancher l'iPhone, monter le volume, ouvrir la page **dans Safari**.
2. Réglages › Luminosité et affichage › Verrouillage auto › **Jamais**.
3. Dans les réglages du site, Appareil photo › **Autoriser**.
4. Toucher « Activer le réveil » et laisser la page ouverte, écran allumé.

Il faut iOS 16.4 ou plus. Secours : après 3 minutes de sonnerie, recopier un texte arrête le réveil.

## Limites
Une page web ne sonne pas si elle est fermée ou si le téléphone est verrouillé ou éteint. Garder un second réveil pour les jours importants.

## Technique
Site statique à servir en HTTPS. Seuils de la danse : `REGLAGES` dans `danse.js`. Tests : `node --test tests/danse.test.mjs`. `vendor/` contient MediaPipe Tasks Vision 0.10.14 et le modèle Pose Landmarker Lite (licence Apache 2.0).
