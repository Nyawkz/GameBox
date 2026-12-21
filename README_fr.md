# GameBox

**GameBox** est une plateforme de jeux ouverte créée par Sonara pour découvrir, lancer et partager des jeux dans le navigateur.

## État du projet

GameBox est encore en développement. Le dépôt contient actuellement une interface adaptative avec authentification, un catalogue de concepts de démonstration et des paramètres de joueur de base.

## Fonctionnalités disponibles

- Inscription avec adresse e-mail et mot de passe, suivie d'une vérification par code à usage unique.
- Connexion par e-mail et mot de passe.
- Connexion Google via Neon Auth (identifiants OAuth partagés de Neon).
- Restauration de session.
- Page d'accueil avec profil, espace amis, bannière mise en avant et cartes de jeux.
- Modification du pseudonyme et de l'avatar avec synchronisation du compte ; les paramètres invités restent locaux.
- Catalogue avec recherche et filtres par catégorie.
- Bibliothèque locale de jeux favoris.
- Thèmes clair et sombre, avec prise en compte du système.
- Installation PWA et cache hors ligne de base.
- Interface adaptative avec navigation verticale à droite.

## Fonctionnalités non disponibles

Le catalogue propose déjà plusieurs projets publiés : Chess Chaos, Chemistry Lab, NPC — Dummy Lab, Tech Business et Shelter Sonara. Certaines cartes peuvent présenter des projets encore en développement. La présence en ligne et les succès ne sont pas encore disponibles. La recherche de joueurs, les demandes d'amis et la liste d'amis fonctionnent. Les pseudonymes et les avatars sont visibles par les joueurs connectés dans la recherche ; les adresses e-mail ne sont pas exposées. Le pseudonyme et l'avatar d'un utilisateur connecté sont enregistrés dans la Neon Data API et restent disponibles sur ses autres appareils. Les paramètres invités et la bibliothèque des favoris restent enregistrés localement dans le navigateur.

La connexion GitHub n'est pas configurée. Pour une utilisation en production, il est recommandé de configurer vos propres identifiants OAuth Google.

## Technologies

HTML, CSS, JavaScript (modules ES), Neon Auth, Neon Data API, GitHub Pages, GitHub Actions et PWA.

## Lancement local

Node.js 20 ou version ultérieure est requis.

```bash
npm ci
npm run check
npm run build
```

La version statique est générée dans `dist/`.

## Authentification

GameBox utilise Neon Auth. Son point de terminaison public est défini dans `src/config.js`. N'ajoutez jamais de mot de passe de base de données, de clé privée ou de secret serveur au code du navigateur.

Les paramètres d'authentification et les origines de redirection autorisées se gèrent dans Neon Console. Localhost est autorisé pour le développement.

## Déploiement

Dans **Settings → Pages**, sélectionnez **GitHub Actions** comme source de publication. Le workflow `.github/workflows/deploy.yml` construit le site et publie `dist/` après chaque push sur `main`.

Site : https://nyawkz.github.io/GameBox/

## Structure

- `index.html` — interface de la plateforme.
- `src/main.js` — logique de l'interface.
- `src/auth.js` — intégration Neon Auth.
- `src/config.js` — configuration publique de l'authentification.
- `src/style.css` — styles.
- `manifest.json` et `sw.js` — PWA et cache hors ligne.
- `scripts/build.mjs` — script de compilation.
- `.github/workflows/deploy.yml` — publication.

Consultez le [README.md](README.md) racine pour toutes les traductions.

## Projets publiés

- [Chess Chaos](https://nyawkz.github.io/chess-chaos/) — échecs avec IA, Stockfish et jeu en ligne.
- [Chemistry Lab](https://nyawkz.github.io/chemistry/) — laboratoire 3D interactif.
- [NPC — Dummy Lab](https://nyawkz.github.io/npc/) — bac à sable expérimental avec un PNJ.
- [Tech Business](https://nyawkz.github.io/tech-buisness/) — simulateur d'entreprise technologique.
- [Shelter Sonara](https://nyawkz.github.io/bunker/) — générateur de personnages et de catastrophes pour le jeu de société Bunker.
