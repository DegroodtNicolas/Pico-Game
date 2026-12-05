# AGENTS.md — Party Games Offline

Read this first. It is the persistent context for every Codex/Claude session on this repo.

## Vision
One installable Android PWA ("Party Games Offline", provisional name) that replaces the
physical material of party games. **One phone, passed from player to player.** Many games will be
added over time (secret-role, word, number and logic games such as Murdoku). The MVP ships two:
**Top Ten** and **Impostor**. Murdoku is NOT built yet.

## Permanent constraints (do not break)
1. **Offline-first.** After first load, launching and finishing a game must need zero network.
   No CDN, no fetch of remote data, no web fonts. All data (themes, words, translations) is bundled.
2. **One app, one phone.** No accounts, backend, multiplayer network, scores, rankings, stats, AI, payments, social features.
3. **Bilingual FR/EN everywhere** (UI, rules, themes, words, errors). Choice persisted locally.
4. **Simplicity.** Mobile portrait first, big tap targets, no keyboard, no needless confirmations/animations.
5. **No player names** in the MVP: "Joueur 1/Player 1".
6. Secrets are drawn with `crypto.getRandomValues` (via `src/core/random`), unbiased.

## Stack and commands
Vanilla JS (ES modules) + Vite 5, Vitest + jsdom. No framework (decision in `docs/decisions.md`). Node 18+.

| Command | Purpose |
|---|---|
| `npm run dev` | dev server (service worker disabled in dev) |
| `npm test` | unit + integration tests (jsdom) |
| `npm run build` | production build in `dist/` (also fills the service worker precache list) |
| `npm run check:dist` | validates dist: precache complete, manifest OK, relative URLs only |
| `npm run verify` | test + build + check:dist (CI runs this) |
| `npm run preview` | serve dist (test PWA/offline here, or on a phone over LAN/HTTPS) |
| `npm run icons` | regenerate PNG icons in `public/icons` |

## Architecture (details in `docs/architecture.md`)
- `src/main.js` bootstraps: translations → `registerAllGames()` → `initLang()` → app shell → PWA init.
- `src/app/` shell: hash router (`#/`, `#/game/<id>`), home generated from the registry, game frame (back, FR/EN, quick-rules overlay), offline chip, update banner, `pwa.js` (SW registration).
- `src/core/`: `game-registry`, `secret-distribution` (shared pass-the-phone component), `random`, `localization`, `storage`.
- `src/components/dom.js`: `h()`, `button()`, `stepper()` helpers.
- `src/games/<id>/`: `index.js` (game definition + `mount`), `logic.js` (pure, tested), `i18n.js`, `data/*.json`, `tests/`.
- `src/games/index.js`: the **catalog** (one import + one array entry per game).
- `public/sw.js`: service worker; `vite.config.js` plugin `pwa-precache` injects version + file list at build.

### Game module contract
```js
export default {
  id: 'kebab-id', icon: '🎲', accent: '#hex',
  players: { min, max, default },            // shown on home card, used by setup screen
  translations: { fr: { title, description, rules: [...], ...game strings }, en: {...} },
  mount(container, ctx) { return { restart(), destroy() }; },
};
```
Translations are registered under the game id: `t('<id>.title')`. A game owns its screens/state;
it must re-render on language change (`onLangChange`) except while a secret distribution is on screen
(the component re-renders itself). Quick rules are shown by the shell as an overlay, so game progress is never lost.

### Shared secret distribution
`mountSecretDistribution(container, { count, renderSecret, onComplete, onRestart })`.
Guarantees (tested, keep them): secret DOM exists only during its reveal, one at a time, removed before the next
player, 450 ms anti-double-tap lock (`state.js`), secret auto-hidden if the page goes to background.
Never render secrets outside `renderSecret`.

## Conventions
- Plain ES modules, 2-space indent, semicolons, single quotes. Pure logic separated from DOM; inject `rng` for deterministic tests.
- All randomness through `src/core/random` (never `Math.random`).
- Persisted keys go through `src/core/storage` (prefix `pgo:`): `lang`, `top-ten.usedThemes`, `impostor.usedPairs`.
- No user-visible text in components: use `t()` / `localized()`. Every fr key must exist in en (tested for app locales and each catalog game).
- Game data JSON is bilingual (`{ "fr": "...", "en": "..." }`) and validated by `validate*` functions in tests. Editing `themes.json` / `word-pairs.json` needs no code change.

## Tests (required with every change)
Each game: logic tests + data validation in `src/games/<id>/tests/`. Shared code: tests next to it.
`tests/app.test.js` = integration (navigation, language, rules, full rounds of both games).
Run `npm run verify` before declaring anything done; never claim a test passed without running it.
Real-device PWA checks (install, airplane mode) are manual: see README.

## Adding / changing games
- New game: follow `docs/adding-a-game.md` (new folder + catalog line; do not touch other games).
- Modifying a game: change its `logic.js` + tests first; keep fr/en parity; update its quick rules in `i18n.js`.
- Top Ten specifics: scale is always 1–10 whatever the player count; numbers distinct; no scoring.
- Impostor specifics: exactly one impostor; impostor gets `minority` word and is never told; pair data has `majority`/`minority`.

## GitHub Pages / PWA rules
- `base: './'` in Vite and relative URLs everywhere (manifest `start_url`/`scope` = `./`, SW registered as `./sw.js`). Never use root-absolute paths (`/x`): `check:dist` fails on them.
- SW: precache everything in dist (cache `pgo-<hash>`), cache-first, navigation fallback to `index.html`. Updates are user-driven (banner → `SKIP_WAITING` → reload). Any new file type in `public/` is precached automatically.
- Deploy workflow (`.github/workflows/deploy.yml`) is **manual (`workflow_dispatch`) only**. Never trigger a public deployment or touch `main` without explicit user validation. Work on feature branches.

## Docs maintenance
When an architectural decision changes, update this file, `docs/architecture.md` and add a line to `docs/decisions.md` in the same change. Keep README user-facing steps accurate.

## Skills / agents
None created: not justified yet. If a repetitive workflow appears (e.g. scaffolding a game), create a skill and document it here.

## Known limitations / TODO ideas
- Offline behaviour in a real Android Chrome was not verified by the initial author (see README checklist).
- Impostor has a single word pair; majority/minority roles are not swapped between rounds.
- Possible future: custom install button, more themes/pairs, Murdoku.
