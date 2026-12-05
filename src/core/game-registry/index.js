// Game registry: the home screen is generated from it.
// See docs/adding-a-game.md for the game module contract.
import { registerTranslations } from '../localization/index.js';

const games = new Map();

export function validateGame(game) {
  const errors = [];
  if (!game || typeof game !== 'object') return ['game must be an object'];
  if (typeof game.id !== 'string' || !/^[a-z0-9-]+$/.test(game.id)) errors.push('id must be kebab-case');
  if (typeof game.icon !== 'string' || !game.icon) errors.push('icon is required');
  if (typeof game.mount !== 'function') errors.push('mount(container, ctx) is required');
  const p = game.players;
  if (!p || !Number.isInteger(p.min) || !Number.isInteger(p.max) || p.min > p.max) {
    errors.push('players {min,max,default} is required');
  } else if (!Number.isInteger(p.default) || p.default < p.min || p.default > p.max) {
    errors.push('players.default must be within [min,max]');
  }
  for (const lang of ['fr', 'en']) {
    const tr = game.translations?.[lang];
    if (!tr) {
      errors.push(`translations.${lang} is required`);
      continue;
    }
    if (typeof tr.title !== 'string' || !tr.title) errors.push(`translations.${lang}.title is required`);
    if (typeof tr.description !== 'string' || !tr.description) errors.push(`translations.${lang}.description is required`);
    if (!Array.isArray(tr.rules) || tr.rules.length === 0) errors.push(`translations.${lang}.rules must be a non-empty array`);
  }
  return errors;
}

export function registerGame(game) {
  const errors = validateGame(game);
  if (errors.length) throw new Error(`Invalid game "${game?.id}": ${errors.join('; ')}`);
  if (games.has(game.id)) throw new Error(`Game "${game.id}" is already registered`);
  registerTranslations(game.id, game.translations);
  games.set(game.id, game);
}

export const getGames = () => [...games.values()];
export const getGame = (id) => games.get(id);
export const resetRegistry = () => games.clear();
