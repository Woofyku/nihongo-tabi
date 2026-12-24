import { describe, expect, it } from 'vitest';
import { Library } from '../../src/domain/library';
import { parseFile } from '../../src/domain/files';
import { checkChoice, makeWordQuiz, seededRng } from '../../src/domain/exercises';
import { richRaw } from '../helpers';

const lib = () => { const f = parseFile(JSON.stringify(richRaw())); if (f.kind !== 'pack') throw new Error(); return new Library([f.pack]); };

describe('rubriques facultatives d’une leçon', () => {
  it('accepte dialogue, tableaux, thèmes et kana', () => {
    const l = lib().lessons[0]!.lesson;
    expect(l.dialogue).toHaveLength(3); expect(l.tables![0]!.rows[0]).toHaveLength(2); expect(l.kana).toBe(true);
  });
  it('refuse un tableau irrégulier', () => {
    const p = richRaw(); p.lessons[0].tables[0].rows.push([{ jp: 'あ' }]);
    expect(() => parseFile(JSON.stringify(p))).toThrow(/tables/);
  });
  it('un mot secondaire se cherche mais ne crée pas de carte', () => {
    expect(lib().search('immeuble').map((e) => e.item.id)).toEqual(['biru']);
    expect(lib().cardIds()).not.toContain('vocab:riche/un/biru');
    expect(lib().cardIds()).toContain('vocab:riche/un/ringo');
  });
  it('retrouve ce qui est écrit en japonais dans une note, et la lecture parlée', () => {
    const p = richRaw(); p.lessons[0].vocab[0].note = 'Jus : りんごジュース.'; p.lessons[0].vocab[1].jp = 'こんにちは';
    const f = parseFile(JSON.stringify(p)); if (f.kind !== 'pack') throw new Error();
    const l = new Library([f.pack]);
    expect(l.search('ringojūsu').map((e) => e.item.id)).toEqual(['ringo']);
    expect(l.search('konnichiwa').map((e) => e.item.id)).toEqual(['momo']);
  });
});

describe('exercice de vocabulaire', () => {
  const pool = lib().vocab.map((e) => e.item);
  it('quatre choix uniques, d’abord dans le même thème', () => {
    for (let i = 0; i < 40; i++) for (const dir of ['jp', 'fr'] as const) {
      const q = makeWordQuiz(pool[0]!, pool, dir, seededRng(i));
      expect(new Set(q.options).size).toBe(4);
      expect(checkChoice(q, q.answer).ok).toBe(true);
      expect([...q.options].sort()).toEqual((dir === 'jp' ? ['kaki', 'poire', 'pomme', 'pêche'] : ['かき', 'なし', 'もも', 'りんご']).sort());
    }
  });
  it('n’oppose jamais deux mots de même sens', () => {
    for (let i = 0; i < 60; i++) expect(makeWordQuiz(pool[4]!, pool, 'fr', seededRng(i)).options).not.toContain('ええ');
  });
  it('explique l’erreur', () => {
    const q = makeWordQuiz(pool[0]!, pool, 'jp', seededRng(1));
    expect(checkChoice(q, 'poire')).toEqual({ ok: false, explain: 'りんご : pomme.' });
  });
});
