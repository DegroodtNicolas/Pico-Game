import { describe, it, expect } from 'vitest';
import pairs from '../data/word-pairs.json';
import { assignRoles, validateWordPairs, createPairPicker } from '../logic.js';

describe('assignRoles', () => {
  it.each([3, 4, 8, 15])('with %i players: exactly one impostor, everyone else majority', (players) => {
    const { roles, impostorIndex } = assignRoles(players);
    expect(roles).toHaveLength(players);
    expect(roles.filter((r) => r === 'minority')).toHaveLength(1);
    expect(roles.filter((r) => r === 'majority')).toHaveLength(players - 1);
    expect(roles[impostorIndex]).toBe('minority');
  });

  it('draws again each time and can pick any player', () => {
    const picked = new Set(Array.from({ length: 300 }, () => assignRoles(3).impostorIndex));
    expect([...picked].sort()).toEqual([0, 1, 2]);
  });

  it('rejects invalid player counts', () => {
    expect(() => assignRoles(2)).toThrow(RangeError);
    expect(() => assignRoles(16)).toThrow(RangeError);
  });
});

describe('word pairs', () => {
  it('word-pairs.json is valid and contains Plage/Montagne', () => {
    expect(validateWordPairs(pairs)).toEqual([]);
    const p = pairs[0];
    expect([p.majority.fr, p.minority.fr, p.majority.en, p.minority.en]).toEqual(['Plage', 'Montagne', 'Beach', 'Mountain']);
  });

  it('detects invalid data', () => {
    expect(validateWordPairs([])).not.toEqual([]);
    const same = { id: 'x', majority: { fr: 'a', en: 'a' }, minority: { fr: 'a', en: 'b' } };
    expect(validateWordPairs([same])[0]).toMatch(/differ/);
    expect(validateWordPairs([{ id: 'x', majority: { fr: 'a' }, minority: { fr: 'b', en: 'b' } }])).toHaveLength(1);
  });

  it('picker draws without repeating until exhausted', () => {
    const three = ['a', 'b', 'c'].map((id) => ({ id, majority: { fr: id, en: id }, minority: { fr: id + '2', en: id + '2' } }));
    const picker = createPairPicker(three);
    expect(new Set([picker.next().id, picker.next().id, picker.next().id]).size).toBe(3);
  });
});
