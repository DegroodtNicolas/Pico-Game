import { randomInt, createShuffleBag } from '../../core/random/index.js';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 15;

/**
 * Picks the impostor and gives everyone a role.
 * roles[i] is 'majority' or 'minority' (the impostor); words are resolved
 * at display time so the language can change mid-round.
 */
export function assignRoles(players, rng) {
  if (!Number.isInteger(players) || players < MIN_PLAYERS || players > MAX_PLAYERS) {
    throw new RangeError(`Impostor needs ${MIN_PLAYERS}-${MAX_PLAYERS} players, got ${players}`);
  }
  const impostorIndex = randomInt(players, rng);
  const roles = Array.from({ length: players }, (_, i) => (i === impostorIndex ? 'minority' : 'majority'));
  return { impostorIndex, roles };
}

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isBilingual = (o) => !!o && isText(o.fr) && isText(o.en);

export function validateWordPairs(data) {
  if (!Array.isArray(data) || data.length === 0) return ['word pairs must be a non-empty array'];
  const errors = [];
  const ids = new Set();
  data.forEach((pair, i) => {
    const where = `pairs[${i}]${pair?.id ? ` (${pair.id})` : ''}`;
    if (!isText(pair?.id)) errors.push(`${where}: id is required`);
    else if (ids.has(pair.id)) errors.push(`${where}: duplicate id`);
    else ids.add(pair.id);
    for (const field of ['majority', 'minority']) {
      if (!isBilingual(pair?.[field])) errors.push(`${where}: "${field}" needs non-empty fr and en`);
    }
    for (const lang of ['fr', 'en']) {
      if (pair?.majority?.[lang] && pair.majority[lang] === pair?.minority?.[lang]) {
        errors.push(`${where}: majority and minority must differ (${lang})`);
      }
    }
  });
  return errors;
}

/** Draws word pairs without repetition until exhausted. */
export function createPairPicker(pairs, { rng, used } = {}) {
  const byId = new Map(pairs.map((p) => [p.id, p]));
  const bag = createShuffleBag([...byId.keys()], { rng, used });
  return { next: () => byId.get(bag.next()), used: () => bag.used() };
}
