# GameBox

**GameBox** is an open gaming platform by Sonara for discovering, launching, and sharing browser games.

## Project status

GameBox is in early development. The repository currently contains a responsive platform shell with authentication, a catalog of demo concepts, and basic player settings.

## Available features

- Email-and-password registration with one-time email verification.
- Email-and-password sign-in.
- Google sign-in powered by Neon Auth (using Neon shared OAuth credentials).
- Persistent session restoration.
- Home page with a player profile, friends area, featured banner, and game cards.
- Nickname and avatar editing with account sync; guest settings remain local.
- Searchable game catalog with category filters.
- Local favorites library.
- Light and dark themes with system preference support.
- PWA installation and basic offline shell caching.
- Responsive layout with a right-side vertical navigation rail.

## Not implemented yet

The catalog already includes published projects: Chess Chaos, Chemistry Lab, NPC — Dummy Lab, Tech Business, and Shelter Sonara. Some cards may represent projects that are still in development. Online presence and game achievements are not implemented yet. Player search, friend requests, and the friends list are available. Nicknames and avatars are visible to signed-in players in search; email addresses are never exposed. A signed-in user's nickname and avatar are stored in the Neon Data API and are available after signing in on another device. Guest settings and the favorites library are still stored locally in the browser.

GitHub sign-in is not configured yet. For production use, configure your own Google OAuth credentials instead of relying on Neon shared credentials.

## Technology

HTML, CSS, JavaScript (ES modules), Neon Auth, Neon Data API, GitHub Pages, GitHub Actions, and PWA.

## Run locally

Node.js 20 or later is required.

```bash
npm ci
npm run check
npm run build
```

The static site is generated in `dist/`.

## Authentication

GameBox uses Neon Auth. Its public endpoint is configured in `src/config.js`. Never put database passwords, private keys, or server secrets in browser code.

Manage authentication settings and trusted redirect origins in Neon Console. Localhost is allowed for development.

## Deployment

Open **Settings → Pages** and select **GitHub Actions** as the publishing source. The workflow `.github/workflows/deploy.yml` builds the site and publishes `dist/` after pushes to `main`.

Website: https://nyawkz.github.io/GameBox/

## Structure

- `index.html` — platform interface.
- `src/main.js` — interface logic.
- `src/auth.js` — Neon Auth integration.
- `src/config.js` — public authentication configuration.
- `src/style.css` — styles.
- `manifest.json` and `sw.js` — PWA manifest and offline cache.
- `scripts/build.mjs` — build script.
- `.github/workflows/deploy.yml` — deployment workflow.

See the root [README.md](README.md) for all translations.

## Published projects

- [Chess Chaos](https://nyawkz.github.io/chess-chaos/) — chess with AI, Stockfish, and online play.
- [Chemistry Lab](https://nyawkz.github.io/chemistry/) — interactive 3D laboratory.
- [NPC — Dummy Lab](https://nyawkz.github.io/npc/) — experimental NPC sandbox.
- [Tech Business](https://nyawkz.github.io/tech-buisness/) — technology company simulator.
- [Shelter Sonara](https://nyawkz.github.io/bunker/) — character and catastrophe generator for the Bunker board game.
