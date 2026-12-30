# Social Tracker

Application web autonome, développée en HTML, CSS et JavaScript natifs. Son interface reprend le design du projet de référence : typographies DM Sans et DM Serif Display, palette bleu lavande, carte d'accueil illustrée, fiches et fenêtres de saisie.

## Tester

Ouvrir `index.html` ou lancer un serveur local :

```bash
python -m http.server 8000
```

Puis ouvrir http://localhost:8000.

## GitHub Pages

Dans **Settings → Pages**, sélectionner **Deploy from a branch**, la branche `main` et le dossier `/(root)`.

## Fonctions

- Ajouter des personnes avec prénom, nom et date de naissance facultative.
- Rechercher et consulter les personnes suivies.
- Voir le nombre de jours depuis le dernier échange.
- Consulter les fiches et l'historique des appels, messages et rencontres.
- Enregistrer date, durée et occasion de chaque interaction.

Les informations sont conservées dans le stockage local du navigateur sous une nouvelle clé propre à cette version. Elles ne sont ni envoyées à un serveur ni synchronisées entre appareils.

## Fichiers

- `index.html` : structure de l'application.
- `styles.css` : styles et responsive mobile.
- `app.js` : logique applicative et stockage local.
