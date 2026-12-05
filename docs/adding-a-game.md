# Adding a game

Example id: `my-game`. You should not need to touch any existing game or the shell.

1. **Create the folder** `src/games/my-game/` with `index.js`, `logic.js`, `i18n.js`, `data/`, `tests/`.
2. **Logic** (`logic.js`): pure functions, `rng` injectable, validate inputs. Use `src/core/random`.
3. **Data** (`data/*.json`): bilingual objects `{ "fr": "…", "en": "…" }` plus a `validate…` function in `logic.js`.
4. **Translations** (`i18n.js`): `export default { fr: {...}, en: {...} }` with at least `title`, `description`, `rules` (array). Same keys in both languages. Reuse `common.*` and `distribution.*` strings from `src/app/locales`.
5. **Game definition** (`index.js`):
   ```js
   import { h, clear, button, stepper } from '../../components/dom.js';
   import { t, onLangChange } from '../../core/localization/index.js';
   import { mountSecretDistribution } from '../../core/secret-distribution/index.js';
   import translations from './i18n.js';

   function mount(container) {
     // render screens into `container`; re-render on onLangChange (except during distribution)
     return { restart() {}, destroy() { /* unsubscribe, clear(container) */ } };
   }
   export default { id: 'my-game', icon: '🎲', accent: '#22c55e',
     players: { min: 2, max: 8, default: 4 }, translations, mount };
   ```
   Use `mountSecretDistribution` for anything secret; copy the structure of `src/games/impostor/index.js` (smallest game).
6. **Register** in `src/games/index.js`: one import, add to `catalog`.
7. **Tests**: logic + data validation in `src/games/my-game/tests/`; extend `tests/app.test.js` with a full-round test. The localization test automatically checks fr/en key parity for catalog games.
8. **Verify**: `npm run verify`. Update `AGENTS.md` (persisted keys, game specifics) and `docs/decisions.md` if you made a notable decision.

Checklist: offline (no network), fr+en, no names, secrets never visible before reveal, rules accessible, round restartable.
