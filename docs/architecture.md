# Architecture

## Overview
```
index.html → src/main.js
   ├─ core/localization   t(), localized(), setLang(), onLangChange()
   ├─ core/game-registry  registerGame(), getGames(), getGame()
   ├─ games/index.js      catalog → registerGame for each game
   ├─ app/app.js          hash router + home + game frame + rules overlay
   └─ app/pwa.js          SW registration, offline status, update flow
```

## Modules
- **core/random** – `randomInt` (rejection sampling over `crypto.getRandomValues`), `shuffle`, `pickDistinct`, `createShuffleBag` (no repeats until exhausted; state restorable).
- **core/storage** – JSON `localStorage` wrapper, prefix `pgo:`, in-memory fallback.
- **core/localization** – nested dictionaries, dotted keys, `{param}` interpolation, fr↔en fallback. Language detected from the browser (unsupported → English), stored under `lang`, `<html lang>` updated, listeners notified so the UI updates immediately.
- **core/game-registry** – validates and registers game definitions, merges their translations under `<id>`. The home screen lists `getGames()`.
- **core/secret-distribution** – `state.js` (pure machine: pass → secret → … → done, lock against double taps, `conceal`) and `index.js` (DOM component). Games provide `renderSecret(i)`.
- **components/dom.js** – `h`, `clear`, `button`, `stepper`.
- **app** – shell. Home cards come from the registry; the game frame mounts `game.mount(body)` and keeps header/rules separate from game body so rules can open mid-game without losing state. PWA updates banner is shown on screens the shell renders; it does not re-render a running game.

## Games
Each game folder: `index.js` (definition + mount with its own screen state machine), `logic.js` (pure), `i18n.js`, `data/*.json`, `tests/`.

- **Top Ten**: setup (2–10) → theme (re-roll allowed) → distribution (distinct numbers from 1..10) → answers → reveal (tap each player to uncover its number) → new round. Theme picker is a shuffle bag persisted in `top-ten.usedThemes`.
- **Impostor**: setup (3–15) → distribution (word per role) → discussion → reveal (impostor + both words) → new round. Pair picker persisted in `impostor.usedPairs`.

## PWA / offline
- `public/manifest.webmanifest` (standalone, relative `start_url`/`scope`, 192/512 + maskable icons).
- `public/sw.js` with placeholders; `vite.config.js` (`pwa-precache`) writes `VERSION` (hash of dist content) and the precache list after build. Fetch is cache-first with `index.html` fallback for navigations.
- Readiness: the page asks the worker `GET_STATUS` (all precached URLs present?) and listens for `CACHE_READY`; home shows "Prêt hors ligne / Ready offline".
- Updates: new worker waits; banner "Update" sends `SKIP_WAITING`; `controllerchange` reloads once.
- Service worker is registered only in production builds.

## Data flow of a round (Top Ten)
`startRound → pick theme → go('theme') → deal numbers → mountSecretDistribution(renderSecret) → onComplete → answers → reveal`.
