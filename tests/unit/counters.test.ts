import { describe, expect, it } from 'vitest';
import { changesSound, makeCounterQuiz } from '../../src/domain/counters';
import { favour, seededRng } from '../../src/domain/exercises';
import { parseFile } from '../../src/domain/files';
import { Library } from '../../src/domain/library';
import { withoutFurigana } from '../../src/domain/pack';
import { demoPack, richRaw } from '../helpers';

const pack = (raw = richRaw()) => { const f = parseFile(JSON.stringify(raw)); if (f.kind !== 'pack') throw new Error(); return f.pack; };
const hon = () => new Library([pack()]).counters[0]!.item;

describe('classificateurs', () => {
  it('se cherchent et ont leur carte', () => {
    const lib = new Library([pack()]);
    for (const q of ['longs', '本', 'さんぼん', 'sanbon']) expect(lib.search(q).map((e) => e.item.id)).toContain('hon');
    expect(lib.cardIds()).toContain('counter:riche/un/hon');
  });
  it('repère les nombres dont la prononciation change', () => {
    expect(hon().forms.filter((f) => changesSound(hon(), f)).map((f) => f.n)).toEqual(['1', '3', '6', '8', '10']);
  });
  it('propose les erreurs classiques, jamais une autre bonne réponse', () => {
    const three = hon().forms[2]!, eight = hon().forms[7]!;
    for (let i = 0; i < 40; i++) {
      const q = makeCounterQuiz(hon(), three, seededRng(i));
      expect(q.answer).toBe('さんぼん');
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toEqual(expect.arrayContaining(['さんぼん', 'さんほん']));
      expect(makeCounterQuiz(hon(), eight, seededRng(i)).options).not.toContain('はちほん');
    }
  });
});

describe('priorité aux dernières leçons', () => {
  it('les nouvelles cartes commencent par la leçon la plus récente', () => {
    const p = pack(); const later = structuredClone(p.lessons[0]!); later.id = 'deux'; later.order = 2; p.lessons.push(later);
    const ids = new Library([p]).cardIds();
    const half = ids.length / 2;
    expect(ids.slice(0, half).every((id) => id.includes('/deux/'))).toBe(true);
    expect(ids.slice(half).every((id) => id.includes('/un/'))).toBe(true);
  });
  it('le tirage favorise les poids élevés sans oublier les autres', () => {
    const rng = seededRng(3); let heavy = 0;
    for (let i = 0; i < 1000; i++) if (favour([1, 9], (x) => x, rng)[0] === 9) heavy++;
    expect(heavy).toBeGreaterThan(850); expect(heavy).toBeLessThan(950);
  });
});

describe('furigana', () => {
  it('signale chaque kanji sans lecture', () => {
    expect(withoutFurigana(demoPack())).toEqual([]);
    expect(withoutFurigana(pack())).toEqual([]);
    const raw = richRaw(); raw.lessons[0].dialogue[0].jp = '今日[きょう]は 学生です。'; raw.lessons[0].points[0] = 'Le mot 駅.';
    expect(withoutFurigana(pack(raw))).toEqual(['un › points › 0 : Le mot 駅.', 'un › dialogue › 0 › jp : 今日[きょう]は 学生です。']);
  });
});
