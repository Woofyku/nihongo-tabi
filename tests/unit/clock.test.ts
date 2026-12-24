import { describe, expect, it } from 'vitest';
import { hourKana, makeClockQuiz, minuteKana, otherWay, pickTime, timeKana } from '../../src/domain/clock';
import { seededRng } from '../../src/domain/exercises';

describe('lire l’heure', () => {
  it('les heures, avec よじ, しちじ et くじ', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(hourKana)).toEqual(['いちじ', 'にじ', 'さんじ', 'よじ', 'ごじ', 'ろくじ', 'しちじ', 'はちじ', 'くじ', 'じゅうじ', 'じゅういちじ', 'じゅうにじ']);
  });
  it('les minutes, ふん ou ぷん', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 30, 45].map(minuteKana)).toEqual(['いっぷん', 'にふん', 'さんぷん', 'よんぷん', 'ごふん', 'ろっぷん', 'ななふん', 'はっぷん', 'きゅうふん', 'じゅっぷん', 'じゅうごふん', 'にじゅっぷん', 'さんじゅっぷん', 'よんじゅうごふん']);
  });
  it('les réponses du cahier', () => {
    expect([[7, 15], [4, 20], [9, 30], [8, 45], [11, 40], [6, 55], [12, 0], [2, 10]].map(([h, m]) => timeKana(h!, m!))).toEqual([
      'しちじ じゅうごふん', 'よじ にじゅっぷん', 'くじ さんじゅっぷん', 'はちじ よんじゅうごふん', 'じゅういちじ よんじゅっぷん', 'ろくじ ごじゅうごふん', 'じゅうにじ', 'にじ じゅっぷん']);
  });
  it('la demie et l’heure « moins »', () => {
    expect(otherWay(9, 30)).toBe('くじ はん');
    expect(otherWay(1, 50)).toBe('にじ じゅっぷんまえ');
    expect(otherWay(12, 55)).toBe('いちじ ごふんまえ');
    expect(otherWay(7, 15)).toBeNull();
  });
  it('quatre réponses, une seule juste, avec l’erreur classique', () => {
    for (let h = 1; h <= 12; h++) for (let m = 0; m < 60; m++) {
      const q = makeClockQuiz(h, m, seededRng(h * 60 + m));
      expect(new Set(q.options).size, `${h}:${m}`).toBe(4);
      expect(q.options).toContain(timeKana(h, m));
      expect(q.options.filter((o) => o === otherWay(h, m))).toEqual([]);
    }
    expect(makeClockQuiz(4, 0, seededRng(1)).options).toContain('よんじ');
    expect(makeClockQuiz(2, 10, seededRng(1)).options).toContain('にじ じゅうぷん');
  });
  it('tire des heures valides', () => {
    const rng = seededRng(5);
    for (let i = 0; i < 300; i++) { const { h, m } = pickTime(rng); expect(h >= 1 && h <= 12 && m >= 0 && m < 60).toBe(true); }
  });
});
