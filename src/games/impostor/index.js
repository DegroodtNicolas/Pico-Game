import { h, clear, button, stepper } from '../../components/dom.js';
import { t, localized, onLangChange } from '../../core/localization/index.js';
import { mountSecretDistribution } from '../../core/secret-distribution/index.js';
import { storage } from '../../core/storage/index.js';
import wordPairs from './data/word-pairs.json';
import translations from './i18n.js';
import { MIN_PLAYERS, MAX_PLAYERS, assignRoles, createPairPicker } from './logic.js';

const USED_KEY = 'impostor.usedPairs';

function mount(container, { rng } = {}) {
  const picker = createPairPicker(wordPairs, { rng, used: storage.get(USED_KEY, []) });
  const state = { screen: 'setup', players: 4, pair: null, roles: [], impostorIndex: -1 };
  let distribution = null;

  const ti = (key, params) => t(`impostor.${key}`, params);
  const wordOf = (role) => localized(state.pair[role]);

  function startRound() {
    distribution?.destroy();
    state.pair = picker.next();
    storage.set(USED_KEY, picker.used());
    const { roles, impostorIndex } = assignRoles(state.players, rng);
    state.roles = roles;
    state.impostorIndex = impostorIndex;
    go('distribution');
  }

  function go(screen) {
    state.screen = screen;
    render();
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

    distribution: () => {
      const host = h('div', { class: 'dist-host' });
      distribution = mountSecretDistribution(host, {
        count: state.players,
        onRestart: startRound,
        onComplete: () => go('discuss'),
        renderSecret: (i) =>
          h(
            'div',
            { class: 'secret-card' },
            h('p', { class: 'eyebrow' }, ti('secret.yourWord')),
            h('p', { class: 'secret-value word' }, wordOf(state.roles[i])),
          ),
      });
      return host;
    },

    discuss: () =>
      h(
        'section',
        { class: 'screen' },
        h('h2', {}, ti('discuss.title')),
        h('p', { class: 'muted' }, ti('discuss.text')),
        button(ti('discuss.reveal'), () => go('reveal'), { class: 'btn-xl' }),
        button(t('common.restartRound'), startRound, { variant: 'ghost' }),
      ),

    reveal: () =>
      h(
        'section',
        { class: 'screen' },
        h('h2', {}, ti('reveal.title')),
        h(
          'div',
          { class: 'secret-card' },
          h('p', { class: 'eyebrow' }, ti('reveal.impostor')),
          h('p', { class: 'secret-value' }, t('common.playerN', { n: state.impostorIndex + 1 })),
        ),
        h(
          'dl',
          { class: 'words' },
          h('dt', {}, ti('reveal.majorityWord')),
          h('dd', {}, wordOf('majority')),
          h('dt', {}, ti('reveal.minorityWord')),
          h('dd', {}, wordOf('minority')),
        ),
        button(t('common.newRound'), startRound, { class: 'btn-xl' }),
      ),
  };

  function render() {
    clear(container);
    container.append(screens[state.screen]());
  }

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
  id: 'impostor',
  icon: '🕵️',
  accent: '#ec4899',
  players: { min: MIN_PLAYERS, max: MAX_PLAYERS, default: 4 },
  translations,
  mount,
};
