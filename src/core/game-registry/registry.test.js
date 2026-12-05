import { describe, it, expect, beforeEach } from 'vitest';
import { registerGame, getGames, getGame, resetRegistry, validateGame } from './index.js';
import { t, setLang } from '../localization/index.js';

const makeGame = (over = {}) => ({
  id: 'demo',
  icon: '🎲',
  players: { min: 2, max: 4, default: 3 },
  translations: {
    fr: { title: 'Démo', description: 'd', rules: ['r'] },
    en: { title: 'Demo', description: 'd', rules: ['r'] },
  },
  mount: () => ({ destroy() {} }),
  ...over,
});

beforeEach(resetRegistry);

describe('game registry', () => {
  it('registers a game and exposes its translations under its id', () => {
    registerGame(makeGame());
    expect(getGames().map((g) => g.id)).toEqual(['demo']);
    expect(getGame('demo')).toBeTruthy();
    setLang('en');
    expect(t('demo.title')).toBe('Demo');
  });

  it('rejects duplicates and invalid games', () => {
    registerGame(makeGame());
    expect(() => registerGame(makeGame())).toThrow(/already registered/);
    expect(() => registerGame(makeGame({ id: 'Bad Id' }))).toThrow(/Invalid game/);
    expect(validateGame(makeGame({ mount: null }))).toContain('mount(container, ctx) is required');
    expect(validateGame(makeGame({ players: { min: 5, max: 2, default: 3 } })).length).toBeGreaterThan(0);
  });
});
