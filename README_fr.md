# GameBox

**GameBox** est une plateforme de jeux ouverte permettant de lancer, créer et partager des jeux dans le navigateur.

## État actuel

Le projet est encore au début de son développement. Le dépôt contient actuellement une page d’accueil adaptative avec inscription et connexion par adresse e-mail et mot de passe via Supabase Auth. Les connexions Google et GitHub sont indiquées comme étant en développement et ne sont pas encore actives.

## Fonctionnalités initiales

- Inscription et connexion par e-mail et mot de passe.
- Conservation de la session utilisateur et renouvellement du jeton.
- Thèmes clair et sombre : le thème initial suit les préférences de l’appareil et le choix manuel est mémorisé.
- Interface adaptative pour mobiles et ordinateurs.
- Prise en charge PWA de base et mise en cache hors ligne de l’interface de l’application.
- Déploiement sur GitHub Pages avec GitHub Actions.

## Technologies

HTML, CSS, JavaScript (modules ES), API REST Supabase Auth, GitHub Pages et GitHub Actions.

## Lancement local

Node.js 20 ou une version ultérieure est requis.

```bash
npm ci
npm run check
npm run build
```

Le site statique est généré dans `dist/`.

## Configuration de Supabase

1. Créez un projet Supabase pour GameBox.
2. Copiez le Project URL et la clé publique publishable key (ou une clé anon compatible).
3. Renseignez `SUPABASE_URL` et `SUPABASE_ANON_KEY` dans `src/config.js`.
4. Activez le fournisseur Email dans Authentication et configurez les URL de redirection adaptées à GitHub Pages.
5. Ne placez jamais une clé `service_role` ou une clé secrète dans le code client. La clé publique est destinée au navigateur ; l’accès aux données doit également être protégé par des politiques RLS.

L’inscription et la connexion restent désactivées tant que `src/config.js` contient des valeurs fictives.

## Déploiement sur GitHub Pages

Dans le dépôt, ouvrez **Settings → Pages** et sélectionnez **GitHub Actions** comme source de publication. Le workflow `.github/workflows/deploy.yml` construit le site et publie `dist/` à chaque push vers `main`.

Après un déploiement réussi : https://nyawkz.github.io/GameBox/

Consultez le [README.md](README.md) à la racine pour accéder à toutes les traductions.
