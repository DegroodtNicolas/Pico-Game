import { describe, it, expect } from 'vitest';
import themes from '../data/themes.json';
import { dealNumbers, validateThemes, createThemePicker } from '../logic.js';

describe('dealNumbers', () => {
  it.each([2, 3, 5, 9, 10])('deals %i distinct numbers in 1..10', (players) => {
    const nums = dealNumbers(players);
    expect(nums).toHaveLength(players);
    expect(new Set(nums).size).toBe(players);
    nums.forEach((n) => {
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(10);
    });
  });

  it('never shrinks the scale: small games can draw high numbers', () => {
    const max = Math.max(...Array.from({ length: 300 }, () => Math.max(...dealNumbers(2))));
    expect(max).toBeGreaterThan(5);
  });

  it('draws again each time', () => {
    const draws = new Set(Array.from({ length: 20 }, () => dealNumbers(10).join(',')));
    expect(draws.size).toBeGreaterThan(1);
  });

  it('rejects invalid player counts', () => {
    expect(() => dealNumbers(1)).toThrow(RangeError);
    expect(() => dealNumbers(11)).toThrow(RangeError);
    expect(() => dealNumbers(2.5)).toThrow(RangeError);
  });
});

describe('themes data', () => {
  it('themes.json is valid and has at least the 3 original themes', () => {
    expect(validateThemes(themes)).toEqual([]);
    expect(themes.length).toBeGreaterThanOrEqual(3);
    for (const id of ['spider-in-bed', 'late-excuse', 'bad-news-best-friend']) {
      expect(themes.find((t) => t.id === id)).toBeTruthy();
    }
  });

  it('detects invalid data', () => {
    expect(validateThemes([])).not.toEqual([]);
    expect(validateThemes([{ id: 'a', text: { fr: 'x' }, low: { fr: 'a', en: 'b' }, high: { fr: 'a', en: 'b' } }])).toHaveLength(1);
    const ok = { id: 'a', text: { fr: 'x', en: 'x' }, low: { fr: 'a', en: 'b' }, high: { fr: 'a', en: 'b' } };
    expect(validateThemes([ok, ok])[0]).toMatch(/duplicate/);
  });
});

describe('theme picker', () => {
  it('uses every theme once before repeating', () => {
    const picker = createThemePicker(themes);
    const ids = themes.map(() => picker.next().id);
    expect(new Set(ids).size).toBe(themes.length);
  });

  it('keeps going after exhaustion', () => {
    const picker = createThemePicker(themes);
    for (let i = 0; i < themes.length * 2 + 1; i++) expect(picker.next()).toBeTruthy();
  });

  it('resumes from previously used ids', () => {
    const used = themes.slice(1).map((t) => t.id);
    expect(createThemePicker(themes, { used }).next().id).toBe(themes[0].id);
  });
});
