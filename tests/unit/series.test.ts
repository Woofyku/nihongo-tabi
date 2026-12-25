import { describe, expect, it } from 'vitest';
import { notionName } from '../../src/domain/gaps';
import { Library } from '../../src/domain/library';
import type { Pack } from '../../src/domain/pack';
import type { AppStore } from '../../src/storage/store';
import type { Task } from '../../src/ui/exercise';
import { seriesOf } from '../../src/ui/series';
import { dureesRaw, traitsRaw } from '../helpers';

const lib = new Library([dureesRaw()] as Pack[]), store = { library: lib } as AppStore, lesson = lib.lesson('durees/deux')!;
const notions = (tasks: Task[]): Set<string> => new Set(tasks.map((t) => t.notion ?? '')), many = (make: () => Task[]): Task[] => Array.from({ length: 40 }, make).flat();

describe('séries d’exercices', () => {
  it('une forme d’adjectif n’est demandée qu’une fois enseignée', () => {
    const before = seriesOf({ library: new Library([traitsRaw()] as Pack[]) } as AppStore);
    expect(before.drill('adjectifs/passe')).toEqual([]); expect(notions(many(() => before.make.qualities(10, 'formes')))).toEqual(new Set(['adjectifs/formes']));
    expect(notions(many(() => seriesOf(store).make.qualities(10, 'formes')))).toEqual(new Set(['adjectifs/formes', 'adjectifs/passe', 'adjectifs/air']));
    expect(notions(many(() => seriesOf(store, [lib.lesson('durees/un')!]).make.qualities(10, 'formes')))).toEqual(new Set(['adjectifs/formes'])); // la leçon d'avant l'ignore encore
  });
  it('une leçon qui enseigne une forme sans adjectif emploie ceux des leçons d’avant', () => {
    const seen = notions(many(seriesOf(store, [lesson]).mix)); expect([...seen]).toEqual(expect.arrayContaining(['adjectifs/passe', 'adjectifs/air', 'durees', 'dates', 'sens/nom', 'sens/ta'])); expect(seen.has('adjectifs/formes')).toBe(false);
  });
  it('chaque règle a de quoi s’exercer, chaque notion a un nom', () => {
    const series = seriesOf(store, [lesson]);
    for (const g of lesson.lesson.grammar) expect(series.drill(`regle/durees/deux/${g.id}`).length, g.id).toBeGreaterThan(2);
    for (const key of notions(many(seriesOf(store).mix))) expect(notionName(lib, key), key).toBeTruthy();
    expect(series.drill('durees')).toHaveLength(10); expect(notions(series.drill('durees'))).toEqual(new Set(['durees']));
  });
  it('écoute : dix questions de chaque sorte, avec un texte à lire et une seule bonne réponse', () => {
    const series = seriesOf(store);
    for (const kind of ['sons', 'mots', 'phrases'] as const) {
      const made = series.make.listening(kind), again = series.drill(`ecoute/${kind}`);
      expect(made.length, kind).toBeGreaterThan(2); expect(again.length, kind).toBeGreaterThan(2);
      expect(notions(made)).toEqual(new Set([`ecoute/${kind}`])); expect(notionName(lib, `ecoute/${kind}`)).toBeTruthy();
      for (const t of made) {
        if (t.type !== 'choice') throw new Error(t.type);
        const { say, options, answer } = t.choice;
        expect(say).toBeTruthy(); expect(say).not.toMatch(/[[\]]/); expect(new Set(options).size).toBe(options.length); expect(options).toContain(answer);
      }
    }
  });
});
