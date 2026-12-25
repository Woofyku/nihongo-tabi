import { describe, expect, it } from 'vitest';
import { AFTER, isWordList, knownCount, reader } from '../../src/domain/known';
import { Library } from '../../src/domain/library';
import { record } from '../../src/domain/answers';
import { SaveSchema, newSave } from '../../src/domain/progress';
import { knownRaw } from '../helpers';
import type { Pack } from '../../src/domain/pack';

const NOW = new Date('2026-01-10T10:00:00Z');
const setup = (lessons = 5) => {
  const pack = knownRaw() as Pack;
  pack.lessons = pack.lessons.filter((l) => l.order <= lessons);
  const lib = new Library([pack]), save = newSave(NOW);
  return { lib, save, knows: reader(lib, () => save) };
};
const key = (char: string, lesson = 'un') => `kanji:connus/${lesson}/k${char.codePointAt(0)!.toString(16)}`;

describe('un kanji est connu trois leçons après celle qui l’enseigne', () => {
  it('ni avant, ni celui d’une leçon récente', () => {
    expect(AFTER).toBe(3);
    expect(setup(3).knows('飲', 'の')).toBe(false);
    expect(setup(4).knows('飲', 'の')).toBe(true);
    expect(setup(4).knows('店', 'みせ')).toBe(false); // leçon 2
    expect(setup(5).knows('店', 'みせ')).toBe(true);
  });
  it('un mot ne l’est que si tous ses kanji le sont', () => {
    const { knows } = setup();
    expect(knows('日本', 'にほん')).toBe(true);
    expect(knows('日記', 'にっき')).toBe(false); // 記 n'a pas été appris
    expect(knows('5月', 'ごがつ')).toBe(false); // un nombre écrit en chiffres garde sa lecture
  });
  it('reconnaît les lectures qui s’adoucissent ou se doublent', () => {
    const { knows } = setup();
    for (const [text, ruby] of [['手紙', 'てがみ'], ['三本', 'さんぼん'], ['一本', 'いっぽん'], ['日曜日', 'にちようび'], ['学校', 'がっこう']] as const) expect([text, knows(text, ruby)]).toEqual([text, true]);
  });
  it('une lecture spéciale garde toujours ses furigana', () => {
    const { knows } = setup();
    for (const [text, ruby] of [['今日', 'きょう'], ['一日', 'ついたち'], ['一人', 'ひとり'], ['来', 'き'], ['来', 'こ']] as const) expect([text, knows(text, ruby)]).toEqual([text, false]);
    expect(knows('来月', 'らいげつ')).toBe(true); // dans un mot, 来 se lit toujours pareil
  });
  it('compte les kanji connus, pour les réglages', () => {
    const { lib, save } = setup(4);
    expect(knownCount(lib, save)).toEqual({ known: 13, all: 16 });
    record(save, 'kanji/lecture', false, key('飲'), NOW);
    expect(knownCount(lib, save)).toEqual({ known: 12, all: 16 });
  });
  it('deux lots de leçons ne se mélangent pas', () => {
    const other = knownRaw() as Pack; other.id = 'autre'; other.lessons = [{ ...other.lessons[4]!, order: 40, kanji: [] }];
    const mine = knownRaw() as Pack; mine.lessons = mine.lessons.slice(0, 2);
    const save = newSave(NOW);
    expect(reader(new Library([mine, other]), () => save)('飲', 'の')).toBe(false);
  });
});

it('un tableau de mots est une liste, un tableau de phrases n’en est pas une', () => {
  const table = (...cells: string[]) => ({ title: 'T', head: ['a', 'b'], rows: [cells.map((jp) => ({ jp })), [{ fr: 'sens' }, { fr: 'sens' }]] });
  expect(isWordList(table('月曜日[げつようび]', '海[うみ]、波[なみ]、 洗[あら]う'))).toBe(true);
  expect(isWordList(table('月[つき]', '本[ほん]を 読[よ]みます'))).toBe(false);
});

describe('un kanji manqué retrouve ses furigana', () => {
  it('jusqu’à la bonne réponse suivante, quelle que soit la question', () => {
    const { save, knows } = setup();
    record(save, 'kanji/lecture', false, key('飲'), NOW);
    expect(knows('飲', 'の')).toBe(false); expect(knows('食', 'た')).toBe(true);
    record(save, 'kanji/lecture', false, key('飲'), NOW);
    expect(save.forgot).toEqual([key('飲')]);
    record(save, 'kanji/sens', true, key('飲'), NOW);
    expect(knows('飲', 'の')).toBe(true); expect(save.forgot).toEqual([]);
  });
  it('mal l’écrire de mémoire ne compte pas, manquer un mot non plus', () => {
    const { save, knows } = setup();
    record(save, 'kanji/ecriture', false, key('飲'), NOW);
    record(save, 'mots/connus/un', false, 'vocab:connus/un/nomu', NOW);
    record(save, 'kanji/lecture', false, undefined, NOW);
    expect(knows('飲', 'の')).toBe(true);
  });
  it('plus de huit oublis à la fois restent tous notés', () => {
    const { lib, save } = setup();
    for (const e of lib.kanji) record(save, 'kanji/lecture', false, e.key, NOW);
    expect(save.forgot).toHaveLength(16);
    expect(SaveSchema.safeParse(save).success).toBe(true);
  });
});
