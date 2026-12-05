# Party Games Offline

Party games for a single phone passed between friends — **installable, 100 % offline, French/English**.
Games: **Top Ten** (2–10 players) and **Impostor** (3–15 players). More to come.

Contributors / AI agents: read [`AGENTS.md`](AGENTS.md), [`docs/architecture.md`](docs/architecture.md), [`docs/adding-a-game.md`](docs/adding-a-game.md).

## Develop
```powershell
npm install
npm run dev        # http://localhost:5173 (service worker disabled in dev)
npm run verify     # tests + production build + dist checks
```
Edit game content without touching code: `src/games/top-ten/data/themes.json`, `src/games/impostor/data/word-pairs.json` (bilingual fr/en; validated by the tests).

## Deploy to GitHub Pages
1. Push the repo to GitHub (public).
2. *Settings → Pages → Build and deployment → Source: GitHub Actions*.
3. *Actions → Deploy to GitHub Pages → Run workflow* (manual on purpose). The site is served at `https://<user>.github.io/<repo>/`.

## Install and test on Android (Chrome)
1. Open the Pages URL in Chrome on Android (internet needed this first time only).
2. Wait for the home screen footer to show **"Prêt hors ligne / Ready offline"**.
3. Chrome menu ⋮ → **Install app** (or *Add to Home screen*). Launch it from the icon: no address bar.
4. Enable **airplane mode**, fully close the app, reopen it from the icon: it must load, and both games must be playable.
5. Updates: after a new deployment, a banner "New version available → Update" appears on the next launch.

Local test on a phone before publishing: `npm run build && npm run preview` and open the LAN URL (service workers need HTTPS or localhost, so use GitHub Pages or a tunnel for the install test).

## Tests
`npm test` (unit + jsdom integration). Offline/install behaviour must be checked manually on a device as above.
