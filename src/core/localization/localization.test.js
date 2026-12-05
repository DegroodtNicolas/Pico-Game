import { describe, it, expect, beforeEach, vi } from 'vitest';
import { registerTranslations, t, localized, setLang, getLang, initLang, detectLang, onLangChange } from './index.js';
import { storage } from '../storage/index.js';
import fr from '../../app/locales/fr.js';
import en from '../../app/locales/en.js';
import { catalog } from '../../games/index.js';

registerTranslations('', { fr, en });

const keys = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([k, v]) =>
    Array.isArray(v) ? [`${prefix}${k}[${v.length}]`] : typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

beforeEach(() => {
  localStorage.clear();
  setLang('fr');
});

describe('translation', () => {
  it('translates and interpolates', () => {
    expect(t('distribution.pass', { n: 3 })).toBe('Passe le téléphone au joueur 3');
    setLang('en');
    expect(t('distribution.pass', { n: 3 })).toBe('Pass the phone to player 3');
  });

  it('returns the key when missing', () => {
    expect(t('nope.nothing')).toBe('nope.nothing');
  });

  it('localizes data objects', () => {
    const word = { fr: 'Plage', en: 'Beach' };
    expect(localized(word)).toBe('Plage');
    setLang('en');
    expect(localized(word)).toBe('Beach');
  });

  it('notifies listeners immediately on change and can unsubscribe', () => {
    const fn = vi.fn();
    const off = onLangChange(fn);
    setLang('en');
    expect(fn).toHaveBeenCalledWith('en');
    off();
    setLang('fr');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('rejects unsupported languages', () => {
    expect(() => setLang('de')).toThrow(RangeError);
  });
});

describe('preferences', () => {
  it('persists the chosen language and restores it', () => {
    setLang('en');
    expect(storage.get('lang')).toBe('en');
    document.documentElement.lang = '';
    expect(initLang()).toBe('en');
    expect(getLang()).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('detects the browser language with fallback', () => {
    expect(detectLang(['fr-BE', 'en'])).toBe('fr');
    expect(detectLang(['de-DE', 'en-US'])).toBe('en');
    expect(detectLang(['de-DE'])).toBe('en');
  });
});

describe('translation completeness', () => {
  it('app locales have the same keys in fr and en', () => {
    expect(keys(fr).sort()).toEqual(keys(en).sort());
  });

  it.each(catalog.map((g) => [g.id, g]))('game %s has identical fr/en keys', (_id, game) => {
    expect(keys(game.translations.fr).sort()).toEqual(keys(game.translations.en).sort());
  });
});
