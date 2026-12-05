import { h, clear, button, stepper } from '../../components/dom.js';
import { t, localized, onLangChange } from '../../core/localization/index.js';
import { mountSecretDistribution } from '../../core/secret-distribution/index.js';
import { storage } from '../../core/storage/index.js';
import themes from './data/themes.json';
import translations from './i18n.js';
import { MIN_PLAYERS, MAX_PLAYERS, dealNumbers, createThemePicker } from './logic.js';

const USED_KEY = 'top-ten.usedThemes';

function mount(container, { rng } = {}) {
  const picker = createThemePicker(themes, { rng, used: storage.get(USED_KEY, []) });
  const state = { screen: 'setup', players: 4, theme: null, numbers: [], revealed: new Set() };
  let distribution = null;

  const tt = (key, params) => t(`top-ten.${key}`, params);

  function drawTheme() {
    state.theme = picker.next();
    storage.set(USED_KEY, picker.used());
  }

  function startRound() {
    distribution?.destroy();
    distribution = null;
    drawTheme();
    go('theme');
  }

  function go(screen) {
    state.screen = screen;
    render();
  }

  function themeBlock({ withScale = true } = {}) {
    return h(
      'div',
      { class: 'theme-card' },
      h('p', { class: 'eyebrow' }, tt('theme.label')),
      h('p', { class: 'theme-text' }, localized(state.theme.text)),
      withScale
        ? h(
            'ul',
            { class: 'scale' },
            h('li', {}, tt('theme.low', { text: localized(state.theme.low) })),
            h('li', {}, tt('theme.high', { text: localized(state.theme.high) })),
          )
        : null,
    );
  }

  const screens = {
    setup: () =>
      h(
        'section',
        { class: 'screen' },
        stepper({
          min: MIN_PLAYERS,
          max: MAX_PLAYERS,
          value: state.players,
          label: t('common.players'),
          onChange: (v) => {
            state.players = v;
            render();
          },
        }),
        button(t('common.start'), startRound, { class: 'btn-xl' }),
      ),

    theme: () =>
      h(
        'section',
        { class: 'screen' },
        themeBlock(),
        button(tt('theme.deal'), () => go('distribution'), { class: 'btn-xl' }),
        button(tt('theme.another'), () => {
          drawTheme();
          render();
        }, { variant: 'secondary' }),
      ),

    distribution: () => {
      state.numbers = dealNumbers(state.players, rng);
      state.revealed = new Set();
      const host = h('div', { class: 'dist-host' });
      distribution = mountSecretDistribution(host, {
        count: state.players,
        onRestart: startRound,
        onComplete: () => go('answers'),
        renderSecret: (i) =>
          h(
            'div',
            { class: 'secret-card' },
            h('p', { class: 'eyebrow' }, tt('secret.yourNumber')),
            h('p', { class: 'secret-value' }, String(state.numbers[i])),
            h('p', { class: 'secret-sub' }, localized(state.theme.text)),
            h(
              'p',
              { class: 'secret-sub small' },
              `1 = ${localized(state.theme.low)} · 10 = ${localized(state.theme.high)}`,
            ),
          ),
      });
      return host;
    },

    answers: () =>
      h(
        'section',
        { class: 'screen' },
        themeBlock(),
        h('h2', {}, tt('answers.title')),
        h('p', { class: 'muted' }, tt('answers.text')),
        button(tt('answers.reveal'), () => go('reveal'), { class: 'btn-xl' }),
        button(t('common.restartRound'), startRound, { variant: 'ghost' }),
      ),

    reveal: () =>
      h(
        'section',
        { class: 'screen' },
        h('h2', {}, tt('reveal.title')),
        h('p', { class: 'muted' }, tt('reveal.hint')),
        h(
          'div',
          { class: 'reveal-grid' },
          state.numbers.map((n, i) => {
            const shown = state.revealed.has(i);
            return h(
              'button',
              {
                type: 'button',
                class: `reveal-card${shown ? ' shown' : ''}`,
                'aria-pressed': String(shown),
                onClick: () => {
                  state.revealed.add(i);
                  render();
                },
              },
              h('span', { class: 'reveal-player' }, t('common.playerN', { n: i + 1 })),
              h('span', { class: 'reveal-value' }, shown ? String(n) : '?'),
            );
          }),
        ),
        button(t('common.newRound'), startRound, { class: 'btn-xl' }),
      ),
  };

  function render() {
    clear(container);
    container.append(screens[state.screen]());
  }

  // The distribution component re-renders itself on language change.
  const offLang = onLangChange(() => {
    if (state.screen !== 'distribution') render();
  });
  render();

  return {
    restart: startRound,
    destroy() {
      offLang();
      distribution?.destroy();
      clear(container);
    },
  };
}

export default {
  id: 'top-ten',
  icon: '🔟',
  accent: '#f59e0b',
  players: { min: MIN_PLAYERS, max: MAX_PLAYERS, default: 4 },
  translations,
  mount,
};
