import { describe, expect, it } from 'vitest';
import { addDays, dayKey, newCard, pickDue, review } from '../../src/domain/srs';

describe('répétition espacée', () => {
  it('espace les réussites : 1, 3, puis de plus en plus', () => {
    let c = newCard('2026-01-01');
    const gaps: number[] = [];
    let day = '2026-01-01';
    for (let i = 0; i < 5; i++) { c = review(c, 'good', day); gaps.push(c.interval); day = c.due; }
    expect(gaps.slice(0, 2)).toEqual([1, 3]);
    for (let i = 1; i < gaps.length; i++) expect(gaps[i]!).toBeGreaterThan(gaps[i - 1]!);
  });
  it('un oubli ramène la carte le jour même et la rend plus fréquente', () => {
    let c = review(review(newCard('2026-01-01'), 'good', '2026-01-01'), 'good', '2026-01-02');
    const ease = c.ease;
    c = review(c, 'again', '2026-01-05');
    expect(c).toMatchObject({ due: '2026-01-05', interval: 0, reps: 0, lapses: 1 });
    expect(c.ease).toBeLessThan(ease);
  });
  it('difficile < bien < facile', () => {
    const base = { due: '2026-01-10', interval: 10, ease: 2.5, reps: 3, lapses: 0 };
    const [h, g, e] = (['hard', 'good', 'easy'] as const).map((r) => review(base, r, '2026-01-10').interval);
    expect(h!).toBeLessThan(g!); expect(g!).toBeLessThan(e!);
  });
  it('borne la facilité et l’intervalle', () => {
    let c = newCard('2026-01-01');
    for (let i = 0; i < 20; i++) c = review(c, 'again', '2026-01-01');
    expect(c.ease).toBeGreaterThanOrEqual(1.3);
    for (let i = 0; i < 40; i++) c = review(c, 'easy', '2026-01-01');
    expect(c.interval).toBeLessThanOrEqual(365);
  });
  it('compte les jours en heure locale et passe les mois', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
  });
  it('donne les cartes dues d’abord, puis un nombre limité de nouvelles', () => {
    const cards = {
      a: { ...newCard('2026-01-01'), reps: 1, due: '2026-01-03' },
      b: { ...newCard('2026-01-01'), reps: 1, due: '2026-01-01' },
      z: { ...newCard('2026-01-01'), reps: 1, due: '2026-02-01' },
    };
    expect(pickDue(['z', 'n1', 'a', 'n2', 'b', 'n3'], cards, '2026-01-04', 2)).toEqual(['b', 'a', 'n1', 'n2']);
  });
});
