# GameBox

**GameBox** is an open gaming platform for launching, creating, and sharing browser games.

## Current status

The project is at an early development stage. The repository currently contains a responsive landing page with email-and-password registration and sign-in through Supabase Auth. Google and GitHub sign-in are marked as in development and are not active yet.

## Initial features

- Email and password registration and sign-in.
- Persistent user session with token refresh.
- Light and dark themes: the initial theme follows the device preference, and a manual choice is remembered.
- Responsive layout for mobile and desktop.
- Basic PWA support and offline caching of the application shell.
- GitHub Pages deployment through GitHub Actions.

## Technology

HTML, CSS, JavaScript (ES modules), Supabase Auth REST API, GitHub Pages, and GitHub Actions.

## Run locally

Node.js 20 or later is required.

```bash
npm ci
npm run check
npm run build
```

The static site is generated in `dist/`.

## Configure Supabase

1. Create a Supabase project for GameBox.
2. Copy the Project URL and the public publishable key (or compatible anon key).
3. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `src/config.js`.
4. Enable the Email provider in Authentication and configure redirect URLs for GitHub Pages.
5. Never put a `service_role` or secret key in client-side code. The public key is intended for browser use; application data must additionally be protected with RLS policies.

Registration and sign-in remain disabled while `src/config.js` contains placeholder values.

## Deploy to GitHub Pages

Open **Settings → Pages** and select **GitHub Actions** as the publishing source. The workflow `.github/workflows/deploy.yml` builds the site and publishes `dist/` on every push to `main`.

After a successful deployment: https://nyawkz.github.io/GameBox/

## Structure

- `index.html` — landing page.
- `src/` — client logic, styles, and Supabase configuration.
- `manifest.json` — PWA manifest.
- `sw.js` — service worker.
- `scripts/build.mjs` — static build script.
- `.github/workflows/deploy.yml` — deployment automation.

See the root [README.md](README.md) for all translations.
