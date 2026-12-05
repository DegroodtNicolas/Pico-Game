// App shell: hash router, home screen (generated from the registry), game frame,
// language switch, quick-rules overlay, offline status and update banner.
import { h, clear, button } from '../components/dom.js';
import { getGame, getGames } from '../core/game-registry/index.js';
import { LANGS, getLang, setLang, t, onLangChange } from '../core/localization/index.js';
import { getPwaState, onPwaChange, applyUpdate } from './pwa.js';

export function createApp(root) {
  let currentGame = null; // { id, instance }
  let rulesOpen = false;
  const offs = [];

  const gameUrl = (id) => `#/game/${id}`;

  function langSwitch() {
    return h(
      'div',
      { class: 'lang-switch', role: 'group', 'aria-label': t('app.language') },
      LANGS.map((lang) =>
        h(
          'button',
          {
            type: 'button',
            class: `lang-btn${getLang() === lang ? ' active' : ''}`,
            'aria-pressed': String(getLang() === lang),
            onClick: () => setLang(lang),
          },
          lang.toUpperCase(),
        ),
      ),
    );
  }

  function updateBanner() {
    return getPwaState().update
      ? h(
          'div',
          { class: 'banner', role: 'status' },
          h('span', {}, t('app.update.available')),
          button(t('app.update.apply'), applyUpdate, { variant: 'secondary', class: 'btn-sm' }),
        )
      : null;
  }

  function offlineChip() {
    const { status } = getPwaState();
    return h('p', { class: `offline-chip ${status}`, role: 'status' }, t(`app.offline.${status}`));
  }

  // ---- Home ---------------------------------------------------------------
  function renderHome() {
    clear(root);
    root.append(
      h(
        'div',
        { class: 'page home' },
        updateBanner(),
        h('header', { class: 'home-header' }, h('h1', {}, t('app.name')), langSwitch()),
        h('p', { class: 'tagline' }, t('app.tagline')),
        h('h2', { class: 'section-title' }, t('app.chooseGame')),
        h(
          'ul',
          { class: 'game-list' },
          getGames().map((game) =>
            h(
              'li',
              {},
              h(
                'a',
                { class: 'game-card', href: gameUrl(game.id), style: `--accent:${game.accent ?? '#6366f1'}` },
                h('span', { class: 'game-icon', 'aria-hidden': 'true' }, game.icon),
                h(
                  'span',
                  { class: 'game-info' },
                  h('span', { class: 'game-title' }, t(`${game.id}.title`)),
                  h('span', { class: 'game-desc' }, t(`${game.id}.description`)),
                  h('span', { class: 'game-meta' }, t('app.players', { min: game.players.min, max: game.players.max })),
                ),
              ),
            ),
          ),
        ),
        offlineChip(),
      ),
    );
    document.title = t('app.name');
  }

  // ---- Game frame ---------------------------------------------------------
  function rulesOverlay(game) {
    const close = () => {
      rulesOpen = false;
      renderGameChrome(game);
    };
    return h(
      'div',
      { class: 'overlay', onClick: (e) => e.target === e.currentTarget && close() },
      h(
        'div',
        { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('app.rulesTitle') },
        h('h2', {}, `${t(`${game.id}.title`)} — ${t('app.rulesTitle')}`),
        h('ol', { class: 'rules' }, t(`${game.id}.rules`).map((rule) => h('li', {}, rule))),
        button(t('app.close'), close, { variant: 'primary' }),
      ),
    );
  }

  /** (Re)build header + rules overlay; the game body container is preserved. */
  function renderGameChrome(game) {
    const header = root.querySelector('[data-slot="header"]');
    const overlaySlot = root.querySelector('[data-slot="overlay"]');
    header.replaceChildren(
      h('a', { class: 'icon-btn', href: '#/', 'aria-label': t('app.home') }, '←'),
      h('h1', { class: 'game-header-title' }, t(`${game.id}.title`)),
      langSwitch(),
      h('button', { type: 'button', class: 'icon-btn rules-btn', onClick: () => { rulesOpen = true; renderGameChrome(game); } }, `? ${t('app.rules')}`),
    );
    overlaySlot.replaceChildren(rulesOpen ? rulesOverlay(game) : '');
    document.title = `${t(`${game.id}.title`)} — ${t('app.name')}`;
  }

  function renderGame(game) {
    clear(root);
    rulesOpen = false;
    const body = h('main', { class: 'game-body' });
    root.append(
      h(
        'div',
        { class: 'page game', style: `--accent:${game.accent ?? '#6366f1'}` },
        updateBanner(),
        h('header', { class: 'game-header', 'data-slot': 'header' }),
        body,
        h('div', { 'data-slot': 'overlay' }),
      ),
    );
    renderGameChrome(game);
    currentGame = { id: game.id, instance: game.mount(body, {}) };
  }

  // ---- Routing ------------------------------------------------------------
  function route() {
    currentGame?.instance?.destroy?.();
    currentGame = null;
    const match = location.hash.match(/^#\/game\/([\w-]+)$/);
    if (match) {
      const game = getGame(match[1]);
      if (game) return renderGame(game);
      location.hash = '#/';
      return;
    }
    renderHome();
  }

  function onLang() {
    if (currentGame) renderGameChrome(getGame(currentGame.id));
    else renderHome();
  }

  function onPwa() {
    if (currentGame) return; // never disturb a game in progress; chip/banner refresh on next screen
    renderHome();
  }

  return {
    start() {
      window.addEventListener('hashchange', route);
      offs.push(() => window.removeEventListener('hashchange', route));
      offs.push(onLangChange(onLang), onPwaChange(onPwa));
      route();
    },
    destroy() {
      offs.forEach((off) => off());
      currentGame?.instance?.destroy?.();
      clear(root);
    },
  };
}
