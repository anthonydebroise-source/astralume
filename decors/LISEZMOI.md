# Décors fournis

Déposez ici des images de décor : le monde concerné les utilisera à la place du décor généré.

1. Images **verticales**, de préférence 1170 × 2532 px (au moins 1080 × 1920), en JPG (fond) ou PNG transparent (couches avant).
2. **Raccord haut/bas** : le bord du haut doit se raccorder au bord du bas (l'image défile en boucle).
3. Créer `decors.json` :

```json
{ "mondes": {
  "1": { "teinte": 0.15, "couches": [
    { "image": "monde-01-fond.jpg", "vitesse": 10 },
    { "image": "monde-01-milieu.png", "vitesse": 35 },
    { "image": "monde-01-avant.png", "vitesse": 90, "opacite": 0.9 }
  ] }
} }
```

- `vitesse` : défilement en unités par seconde (fond lent, avant rapide = profondeur).
- `teinte` : voile sombre (0 à 0,5) pour que les tirs restent lisibles.
- `mode: "lumiere"` : couche additive (nébuleuses lumineuses, poussières).
