// Unbiased random helpers. All randomness in the app goes through this module.
// `rng` is any function returning a uint32; the default uses crypto.getRandomValues.

const UINT32 = 0x100000000;

export function cryptoUint32() {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0];
}

/** Uniform integer in [0, max) using rejection sampling (no modulo bias). */
export function randomInt(max, rng = cryptoUint32) {
  if (!Number.isInteger(max) || max <= 0 || max > UINT32) {
    throw new RangeError(`randomInt: invalid max ${max}`);
  }
  const limit = UINT32 - (UINT32 % max);
  let x;
  do {
    x = rng();
  } while (x >= limit);
  return x % max;
}

/** Uniform integer in [min, max] (inclusive). */
export function randomRange(min, max, rng = cryptoUint32) {
  return min + randomInt(max - min + 1, rng);
}

export function pickOne(items, rng = cryptoUint32) {
  if (!items.length) throw new RangeError('pickOne: empty list');
  return items[randomInt(items.length, rng)];
}

/** Fisher-Yates shuffle; returns a new array. */
export function shuffle(items, rng = cryptoUint32) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, rng);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** `count` distinct items picked uniformly from `items`. */
export function pickDistinct(items, count, rng = cryptoUint32) {
  if (count > items.length) throw new RangeError('pickDistinct: count exceeds list size');
  return shuffle(items, rng).slice(0, count);
}

/**
 * Draws items without repetition until all were drawn, then starts over
 * (never repeating the last drawn item first). `used` lets callers restore
 * state (e.g. from storage); unknown entries are ignored.
 */
export function createShuffleBag(items, { rng = cryptoUint32, used = [] } = {}) {
  let seen = used.filter((x) => items.includes(x));
  return {
    next() {
      let remaining = items.filter((x) => !seen.includes(x));
      if (remaining.length === 0) {
        const last = seen[seen.length - 1];
        seen = [];
        remaining = items.length > 1 ? items.filter((x) => x !== last) : [...items];
      }
      const item = pickOne(remaining, rng);
      seen.push(item);
      return item;
    },
    used: () => [...seen],
  };
}
