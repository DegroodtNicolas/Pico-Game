import { pickDistinct, createShuffleBag } from '../../core/random/index.js';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const SCALE_MAX = 10; // the scale is always 1..10, whatever the player count

/** Distinct secret numbers in 1..10, one per player (index = player index). */
export function dealNumbers(players, rng) {
  if (!Number.isInteger(players) || players < MIN_PLAYERS || players > MAX_PLAYERS) {
    throw new RangeError(`Top Ten needs ${MIN_PLAYERS}-${MAX_PLAYERS} players, got ${players}`);
  }
  const scale = Array.from({ length: SCALE_MAX }, (_, i) => i + 1);
  return pickDistinct(scale, players, rng);
}

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isBilingual = (o) => !!o && isText(o.fr) && isText(o.en);

/** Returns a list of human-readable errors (empty = valid). */
export function validateThemes(data) {
  if (!Array.isArray(data) || data.length === 0) return ['themes must be a non-empty array'];
  const errors = [];
  const ids = new Set();
  data.forEach((theme, i) => {
    const where = `themes[${i}]${theme?.id ? ` (${theme.id})` : ''}`;
    if (!isText(theme?.id)) errors.push(`${where}: id is required`);
    else if (ids.has(theme.id)) errors.push(`${where}: duplicate id`);
    else ids.add(theme.id);
    for (const field of ['text', 'low', 'high']) {
      if (!isBilingual(theme?.[field])) errors.push(`${where}: "${field}" needs non-empty fr and en`);
    }
  });
  return errors;
}

/** Draws themes without repetition until exhausted. Returns { next(): theme, used(): ids }. */
export function createThemePicker(themes, { rng, used } = {}) {
  const byId = new Map(themes.map((t) => [t.id, t]));
  const bag = createShuffleBag([...byId.keys()], { rng, used });
  return {
    next: () => byId.get(bag.next()),
    used: () => bag.used(),
  };
}
