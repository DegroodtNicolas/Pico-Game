import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createDistributionState } from './state.js';
import { mountSecretDistribution } from './index.js';
import { registerTranslations, setLang } from '../localization/index.js';
import fr from '../../app/locales/fr.js';
import en from '../../app/locales/en.js';
import { h } from '../../components/dom.js';

registerTranslations('', { fr, en });
beforeEach(() => setLang('fr'));

describe('distribution state machine', () => {
  it('walks pass -> secret -> pass ... -> done', () => {
    const s = createDistributionState(2, { lockMs: 0 });
    expect([s.index, s.phase]).toEqual([0, 'pass']);
    expect(s.reveal()).toBe(true);
    expect(s.phase).toBe('secret');
    expect(s.hide()).toBe(true);
    expect([s.index, s.phase]).toEqual([1, 'pass']);
    s.reveal();
    s.hide();
    expect(s.phase).toBe('done');
  });

  it('ignores out-of-order actions', () => {
    const s = createDistributionState(2, { lockMs: 0 });
    expect(s.hide()).toBe(false);
    s.reveal();
    expect(s.reveal()).toBe(false);
  });

  it('ignores accidental double taps during the lock', () => {
    let t = 1000;
    const s = createDistributionState(2, { lockMs: 400, now: () => t });
    expect(s.reveal()).toBe(false); // initial lock
    t += 400;
    expect(s.reveal()).toBe(true);
    t += 100;
    expect(s.hide()).toBe(false); // double tap
    t += 300;
    expect(s.hide()).toBe(true);
    expect(s.reveal()).toBe(false); // next player's screen is locked too
  });

  it('conceal hides the secret without advancing', () => {
    const s = createDistributionState(2, { lockMs: 0 });
    s.reveal();
    expect(s.conceal()).toBe(true);
    expect([s.index, s.phase]).toEqual([0, 'pass']);
  });
});

describe('distribution component', () => {
  const setup = (count = 3, extra = {}) => {
    const container = document.createElement('div');
    document.body.append(container);
    const secrets = ['ALPHA', 'BRAVO', 'CHARLIE'];
    const renderSecret = vi.fn((i) => h('p', { class: 'the-secret' }, secrets[i]));
    const onComplete = vi.fn();
    const dist = mountSecretDistribution(container, { count, renderSecret, onComplete, lockMs: 0, ...extra });
    const click = (label) => [...container.querySelectorAll('button')].find((b) => b.textContent === label).click();
    return { container, renderSecret, onComplete, dist, click };
  };

  it('does not render any secret before reveal', () => {
    const { container, renderSecret } = setup();
    expect(renderSecret).not.toHaveBeenCalled();
    expect(container.textContent).not.toMatch(/ALPHA|BRAVO|CHARLIE/);
    expect(container.textContent).toContain('Passe le téléphone au joueur 1');
  });

  it('shows one secret at a time and hides it before the next player', () => {
    const { container, click, onComplete } = setup();
    click('Voir mon information');
    expect(container.querySelectorAll('.the-secret')).toHaveLength(1);
    expect(container.textContent).toContain('ALPHA');
    click('Masquer et continuer');
    expect(container.querySelector('.the-secret')).toBeNull();
    expect(container.textContent).toContain('Passe le téléphone au joueur 2');
    click('Voir mon information');
    expect(container.textContent).toContain('BRAVO');
    expect(container.textContent).not.toContain('ALPHA');
    click('Masquer et continuer');
    click('Voir mon information');
    click('Masquer et continuer');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(container.querySelector('.the-secret')).toBeNull();
  });

  it('follows the language without losing progress', () => {
    const { container, click } = setup();
    click('Voir mon information');
    click('Masquer et continuer');
    setLang('en');
    expect(container.textContent).toContain('Pass the phone to player 2');
  });

  it('hides the secret when the page goes to the background', () => {
    const { container, click } = setup();
    click('Voir mon information');
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    expect(container.querySelector('.the-secret')).toBeNull();
    expect(container.textContent).toContain('Passe le téléphone au joueur 1');
  });

  it('offers a restart link when onRestart is given', () => {
    const onRestart = vi.fn();
    const { click } = setup(3, { onRestart });
    click('Recommencer la manche');
    expect(onRestart).toHaveBeenCalled();
  });
});
