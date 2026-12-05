// Reusable "pass the phone" component.
//
//   const dist = mountSecretDistribution(container, {
//     count: 5,
//     renderSecret: (playerIndex) => Node,   // called ONLY while that secret is shown
//     onComplete: () => {...},
//     onRestart: () => {...},                // optional: shows a restart link on the pass screen
//   });
//   dist.destroy();
//
// Guarantees: a secret node exists in the DOM only during its reveal phase, only one
// at a time, it is removed before the next player's screen, and quick double taps are ignored.
import { h, clear, button } from '../../components/dom.js';
import { t, onLangChange } from '../localization/index.js';
import { createDistributionState } from './state.js';

export function mountSecretDistribution(container, { count, renderSecret, onComplete, onRestart, lockMs, now }) {
  const state = createDistributionState(count, { lockMs, now });
  let timer = null;
  let destroyed = false;

  function render() {
    clear(container);
    clearTimeout(timer);
    if (state.phase === 'done') return;
    const n = state.index + 1;
    const progress = h('p', { class: 'progress' }, t('distribution.progress', { n, total: count }));

    if (state.phase === 'pass') {
      const seeBtn = button(t('distribution.see'), onSee, { class: 'btn-xl' });
      container.append(
        h(
          'section',
          { class: 'screen center', 'data-phase': 'pass' },
          progress,
          h('h2', { class: 'pass-title' }, t('distribution.pass', { n })),
          h('p', { class: 'muted' }, t('distribution.passHint')),
          seeBtn,
          onRestart ? button(t('common.restartRound'), onRestart, { variant: 'ghost' }) : null,
        ),
      );
      holdButton(seeBtn);
    } else {
      const hideBtn = button(t('distribution.hide'), onHide, { class: 'btn-xl' });
      container.append(
        h(
          'section',
          { class: 'screen center secret', 'data-phase': 'secret' },
          progress,
          h('p', { class: 'muted' }, t('distribution.player', { n })),
          renderSecret(state.index),
          hideBtn,
        ),
      );
      holdButton(hideBtn);
    }
  }

  // Visually disable a button during the anti-double-tap lock.
  function holdButton(btn) {
    if (!state.lockMs) return;
    btn.disabled = true;
    timer = setTimeout(() => {
      btn.disabled = false;
    }, state.lockMs);
  }

  function onSee() {
    if (state.reveal()) render();
  }

  function onHide() {
    if (!state.hide()) return;
    if (state.phase === 'done') {
      destroy();
      onComplete?.();
    } else {
      render();
    }
  }

  // If the page goes to the background while a secret is visible, hide it.
  function onVisibility() {
    if (document.hidden && state.conceal()) render();
  }

  const offLang = onLangChange(render);
  document.addEventListener('visibilitychange', onVisibility);

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    clearTimeout(timer);
    offLang();
    document.removeEventListener('visibilitychange', onVisibility);
    clear(container);
  }

  render();
  return { destroy, state };
}
