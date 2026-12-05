import { describe, it, expect } from 'vitest';
import { randomInt, randomRange, shuffle, pickDistinct, createShuffleBag } from './index.js';

// deterministic uint32 source
const seq = (...values) => {
  let i = 0;
  return () => values[i++ % values.length];
};

describe('randomInt', () => {
  it('stays in [0,max)', () => {
    for (let i = 0; i < 2000; i++) {
      const n = randomInt(10);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(10);
    }
  });

  it('rejects values in the biased tail (rejection sampling)', () => {
    // max=3 -> limit = 2^32 - 1; 0xffffffff is rejected, next value 4 is used.
    expect(randomInt(3, seq(0xffffffff, 4))).toBe(1);
  });

  it('is roughly uniform', () => {
    const counts = Array(6).fill(0);
    for (let i = 0; i < 12000; i++) counts[randomInt(6)]++;
    counts.forEach((c) => expect(c).toBeGreaterThan(1700)); // expected 2000
  });

  it('validates input', () => {
    expect(() => randomInt(0)).toThrow(RangeError);
    expect(() => randomInt(1.5)).toThrow(RangeError);
  });
});

describe('helpers', () => {
  it('randomRange is inclusive', () => {
    const seen = new Set();
    for (let i = 0; i < 500; i++) seen.add(randomRange(1, 3));
    expect([...seen].sort()).toEqual([1, 2, 3]);
  });

  it('shuffle keeps all items and does not mutate', () => {
    const input = [1, 2, 3, 4, 5];
    const out = shuffle(input);
    expect(out.sort()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });

  it('pickDistinct returns distinct items', () => {
    const out = pickDistinct([1, 2, 3, 4, 5, 6], 4);
    expect(new Set(out).size).toBe(4);
    expect(() => pickDistinct([1], 2)).toThrow(RangeError);
  });

  it('shuffle bag exhausts before repeating, and never repeats back-to-back at reset', () => {
    const bag = createShuffleBag(['a', 'b', 'c']);
    const first = [bag.next(), bag.next(), bag.next()];
    expect([...first].sort()).toEqual(['a', 'b', 'c']);
    expect(bag.next()).not.toBe(first[2]);
  });

  it('shuffle bag restores state from `used`', () => {
    const bag = createShuffleBag(['a', 'b', 'c'], { used: ['a', 'b', 'zzz'] });
    expect(bag.next()).toBe('c');
  });
});
