import { describe, expect, it } from 'vitest';
import { isGeneric, changesSound, makeCounterQuiz, makeThingQuiz } from '../../src/domain/counters';
import { favour, seededRng } from '../../src/domain/exercises';
import { parseFile } from '../../src/domain/files';
import { Library } from '../../src/domain/library';
import { COUNTER_SCENES, withoutFurigana } from '../../src/domain/pack';
import { countRaw, demoPack, richRaw } from '../helpers';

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

describe('choisir le classificateur', () => {
  const all = () => new Library([pack(countRaw())]).counters.map((e) => e.item);
  const get = (id: string) => all().find((c) => c.id === id)!;
  it('trois crayons : さんぼん, jamais みっつ parmi les réponses fausses', () => {
    for (let i = 0; i < 40; i++) {
      const q = makeThingQuiz(get('hon'), get('hon').things![0]!, all(), seededRng(i));
      expect(q.prompt).toMatch(/^えんぴつ · \d+$/);
      expect(new Set(q.options).size).toBe(4); expect(q.options).toContain(q.answer);
      expect(q.options.some((o) => /つ$|^とお$/.test(o))).toBe(false); // 〜つ se dit de presque tout : ce ne serait pas une vraie erreur
      expect(q.explain).toContain('crayon');
    }
  });
  it('des clés : みっつ, et les autres mots sont faux', () => {
    const q = makeThingQuiz(get('tsu'), get('tsu').things![0]!, all(), seededRng(2));
    expect(q.answer).toMatch(/つ$|^とお$/); expect(new Set(q.options).size).toBe(4);
  });
  it('〜つ a ses propres nombres', () => {
    expect(isGeneric(get('tsu'))).toBe(true); expect(isGeneric(get('hon'))).toBe(false);
    const three = makeCounterQuiz(get('tsu'), get('tsu').forms[2]!, seededRng(1));
    expect(three.answer).toBe('みっつ'); expect(three.options).toContain('さんつ');
  });
  it('un dessin inconnu est refusé', () => {
    const raw = countRaw(); raw.lessons[0].counters[0].scene = 'takai';
    expect(() => pack(raw)).toThrow(); expect(COUNTER_SCENES).toContain('c-hon');
  });
});
