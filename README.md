# Social Tracker

Application web progressive (PWA), pensée pour smartphone, en français.

## Fonctionnalités

- Création et consultation de fiches personnes (prénom, nom, date de naissance facultative).
- Historique des interactions : date, type (appel, message, rencontre), durée en minutes et occasion.
- Compteur du nombre de jours depuis la dernière interaction sur la page d'accueil.
- Stockage local dans le navigateur via `localStorage`.
- Mise en cache pour une utilisation hors connexion après le premier chargement.

## Lancer l'application

Ouvrir le dépôt avec GitHub Pages (Settings → Pages → Deploy from a branch → `main` / `/(root)`), ou servir les fichiers avec un serveur HTTP local.

Pour tester localement :
```bash
python -m http.server 8000
```
Puis ouvrir http://localhost:8000.

## Installer sur smartphone

Une fois publiée en HTTPS, ouvrir l'adresse dans Safari (iOS) ou Chrome (Android), puis utiliser « Ajouter à l'écran d'accueil » / « Installer l'application ».

## Données et confidentialité

Les données sont enregistrées localement dans le navigateur de l'appareil. Elles ne sont pas synchronisées entre appareils et peuvent être perdues si les données du navigateur sont effacées. Prévoir une sauvegarde avant de changer d'appareil.

## Structure

- `index.html` : structure HTML de l'application.
- `styles.css` : présentation et styles responsives.
- `app.js` : logique interactive et stockage local.
- `manifest.webmanifest` : métadonnées PWA.
- `sw.js` : cache hors ligne.
