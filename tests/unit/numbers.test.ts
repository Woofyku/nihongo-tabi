import { describe, expect, it } from 'vitest';
import { makeNumberQuiz, numberKana, pickNumber } from '../../src/domain/numbers';
import { changesSound } from '../../src/domain/counters';
import { makeCourseQuiz, seededRng } from '../../src/domain/exercises';
import { parseFile } from '../../src/domain/files';
import { richRaw } from '../helpers';

describe('nombres', () => {
  it('se lisent dizaine par dizaine', () => {
    const cases: [number, string][] = [[0, 'ゼロ'], [1, 'いち'], [10, 'じゅう'], [11, 'じゅういち'], [28, 'にじゅうはち'], [35, 'さんじゅうご'], [40, 'よんじゅう'], [52, 'ごじゅうに'], [64, 'ろくじゅうよん'], [77, 'ななじゅうなな'], [83, 'はちじゅうさん'], [91, 'きゅうじゅういち'], [100, 'ひゃく'],
      [300, 'さんびゃく'], [600, 'ろっぴゃく'], [801, 'はっぴゃくいち'], [1000, 'せん'], [3456, 'さんぜんよんひゃくごじゅうろく'], [8000, 'はっせん'], [10000, 'いちまん'], [25000, 'にまんごせん']];
    for (const [n, kana] of cases) expect(numberKana(n)).toBe(kana);
  });
  it('propose quatre lectures différentes, dont la bonne', () => {
    for (let n = 1; n <= 100; n++) {
      const q = makeNumberQuiz(n, 100, seededRng(n));
      expect(new Set(q.options).size).toBe(4); expect(q.options).toContain(numberKana(n)); expect(q.answer).toBe(numberKana(n));
    }
  });
  it('les âges au-delà de dix : seuls ceux qui changent sont signalés', () => {
    const age = { id: 'sai', jp: '〜歳[さい]', fr: 'âge', forms: [] };
    const odd = (n: string, jp: string) => changesSound(age, { n, jp });
    expect([odd('11', 'じゅういっさい'), odd('20', 'はたち'), odd('9', 'きゅうさい'), odd('100', 'ひゃくさい')]).toEqual([true, true, false, false]);
  });
});

describe('questions de cours', () => {
  const lesson = (raw = richRaw()) => { const f = parseFile(JSON.stringify(raw)); if (f.kind !== 'pack') throw new Error(); return f.pack.lessons[0]!; };
  it('mélangent la bonne réponse et les mauvaises, avec le dessin', () => {
    const q = makeCourseQuiz(lesson().quiz![0]!, seededRng(1));
    expect([...q.options].sort()).toEqual(['いす', 'うえ', 'した'].sort());
    expect(q).toMatchObject({ answer: 'うえ', scene: 'ue' });
  });
  it.each([
    ['réponse répétée parmi les mauvaises', (l: any) => { l.quiz[0].wrong.push('うえ'); }],
    ['dessin inconnu', (l: any) => { l.quiz[0].scene = 'javascript'; }],
    ['nombre maximal absurde', (l: any) => { l.numbers = 1e9; }],
  ])('refuse : %s', (_n, breakIt) => { const p = richRaw(); breakIt(p.lessons[0]); expect(() => lesson(p)).toThrow(); });
});

describe('grands nombres', () => {
  it('piège sur les sons qui changent : さんひゃく est proposé à côté de さんびゃく', () => {
    const q = Array.from({ length: 20 }, (_, s) => makeNumberQuiz(303, 99_999, seededRng(s)));
    expect(q.every((x) => x.options.includes('さんひゃくさん') && x.options.includes('さんびゃくさん') && new Set(x.options).size === 4)).toBe(true);
    expect(makeNumberQuiz(8000, 99_999, seededRng(1)).options).toContain('はちせん');
  });
  it('tirage : autant de petits que de grands nombres, jamais hors limite', () => {
    const rng = seededRng(4), got = Array.from({ length: 400 }, () => pickNumber(99_999, rng));
    expect(Math.min(...got)).toBeGreaterThanOrEqual(1); expect(Math.max(...got)).toBeLessThanOrEqual(99_999);
    for (const digits of [1, 2, 3, 4, 5]) expect(got.filter((n) => String(n).length === digits).length).toBeGreaterThan(30);
    expect(Math.max(...Array.from({ length: 300 }, () => pickNumber(100, rng)))).toBeLessThanOrEqual(100);
  });
});
