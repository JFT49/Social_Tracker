# Social Tracker

Application web responsive en HTML, CSS et JavaScript natifs, reconstruite à partir de l'interface et des fonctionnalités de référence du projet Floot.

## Lancer et tester

Le site est statique : aucun serveur applicatif ni compilation n'est nécessaire. Ouvrir `index.html` ou lancer un serveur local :

```bash
python -m http.server 8000
```

Puis ouvrir http://localhost:8000.

## GitHub Pages

Dans GitHub : **Settings → Pages → Build and deployment → Deploy from a branch**, choisir la branche `main` et le dossier `/(root)`. Le fichier `index.html` à la racine est le point d'entrée.

## Fonctionnalités

- Ajout de personnes : prénom, nom et date de naissance facultative.
- Liste alphabétique, recherche et nombre de jours depuis le dernier échange.
- Fiche individuelle, statistiques et historique des interactions.
- Enregistrement de la date, du type (appel, message, rencontre), de la durée et d'une désignation.
- Interface responsive pensée en priorité pour les écrans de smartphone.
- Stockage local dans le navigateur, sans compte ni transmission à un serveur.

## Données locales

La clé de stockage `social-tracker-people-v1` est conservée pour rester compatible avec les données créées par la version Floot sur le même navigateur et le même appareil. Les données ne sont pas synchronisées entre appareils. Effacer les données du navigateur peut les supprimer.

## Fichiers

- `index.html` : structure et formulaires.
- `styles.css` : identité visuelle et adaptation aux écrans.
- `app.js` : interactions, rendu et persistance locale.
- `manifest.webmanifest`, `sw.js` : ressources PWA existantes du dépôt.
