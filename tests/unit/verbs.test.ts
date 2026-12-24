import { describe, expect, it } from 'vitest';
import { conjugate, isException, makesSense, type FormId, type Verb } from '../../src/domain/conjugation';
import { seededRng } from '../../src/domain/exercises';
import { toKana } from '../../src/domain/japanese';
import { TE_ROWS, beforeMasu, makeGroupQuiz, makeTeQuiz, teRow, twins, type VerbWord } from '../../src/domain/verbs';

const v = (jp: string, group: Verb['group'], fr = 'verbe'): VerbWord => ({ jp, group, fr });
const te = (x: Verb): string => toKana(conjugate(x, 'te').jp);
const EIGHT = ['起[お]きる', '見[み]る', '借[か]りる', 'いる', '降[お]りる', '浴[あ]びる', '着[き]る', 'できる'].map((jp) => v(jp, 'ichidan'));

describe('les 8 exceptions du groupe 2', () => {
  it('se reconnaissent au son い devant ます', () => {
    expect(EIGHT.every(isException)).toBe(true);
    for (const x of [v('食[た]べる', 'ichidan'), v('寝[ね]る', 'ichidan'), v('帰[かえ]る', 'godan'), v('切[き]る', 'godan'), v('する', 'suru'), v('来[く]る', 'kuru')]) expect(isException(x), x.jp).toBe(false);
  });
  it('gardent leur base à toutes les formes, négation comprise', () => {
    const all = (form: FormId) => EIGHT.map((x) => toKana(conjugate(x, form).jp));
    expect(all('te')).toEqual(['おきて', 'みて', 'かりて', 'いて', 'おりて', 'あびて', 'きて', 'できて']);
    expect(all('nai')).toEqual(['おきない', 'みない', 'かりない', 'いない', 'おりない', 'あびない', 'きない', 'できない']);
    for (const x of EIGHT) for (const f of ['te', 'nai', 'ta'] as const) expect(conjugate(x, f).rule).toMatch(/^Exception/);
  });
  it('signale les verbes qui se prononcent pareil mais se conjuguent autrement', () => {
    const oku = v('置[お]く', 'godan', 'poser'), okiru = EIGHT[0]!, kiru = EIGHT[6]!, cut = v('切[き]る', 'godan', 'couper');
    expect(twins(okiru, [oku, okiru, kiru, cut])).toEqual([oku]);
    expect(twins(kiru, [oku, okiru, kiru, cut])).toEqual([]); // きます et きります s’entendent
  });
});

describe('tableau de la forme en て', () => {
  it.each([
    ['吸[す]う', 'い', 'すって'], ['待[ま]つ', 'ち', 'まって'], ['終[お]わる', 'り', 'おわって'], ['休[やす]む', 'み', 'やすんで'], ['呼[よ]ぶ', 'び', 'よんで'], ['死[し]ぬ', 'に', 'しんで'],
    ['貸[か]す', 'し', 'かして'], ['働[はたら]く', 'き', 'はたらいて'], ['急[いそ]ぐ', 'ぎ', 'いそいで'],
  ])('%s', (jp, end, expected) => {
    const x = v(jp, 'godan'), row = teRow(x)!;
    expect(beforeMasu(x)).toBe(end);
    expect(row.ends).toContain(end);
    expect(te(x)).toBe(expected);
    expect(expected.endsWith(row.sound + row.te)).toBe(true);
  });
  it('couvre les neuf sons du groupe 1, sans doublon', () => { expect(TE_ROWS.flatMap((r) => r.ends).sort()).toEqual([...'いちりみびにしきぎ'].sort()); });
  it('ne range ni le groupe 2 ni le groupe 3 dans les sons', () => { expect(teRow(EIGHT[0]!)).toBeUndefined(); expect(teRow(v('する', 'suru'))).toBeUndefined(); });
});

describe('exercices', () => {
  const verbs = [...EIGHT, v('行[い]く', 'godan'), v('置[お]く', 'godan'), v('買[か]う', 'godan'), v('泳[およ]ぐ', 'godan'), v('話[はな]す', 'godan'), v('飲[の]む', 'godan'), v('食[た]べる', 'ichidan'), v('する', 'suru'), v('散歩[さんぽ]する', 'suru'), v('来[く]る', 'kuru')];
  it('forme en て : quatre réponses, une seule juste, partant de ます', () => {
    for (const x of verbs) for (let i = 0; i < 6; i++) {
      const q = makeTeQuiz(x, seededRng(i));
      expect(q.prompt).toBe(conjugate(x, 'masu').jp);
      expect(q.answer).toBe(conjugate(x, 'te').jp);
      expect(new Set(q.options.map(toKana)).size, x.jp).toBe(4);
      expect(q.options).toContain(q.answer);
    }
  });
  it('propose l’erreur classique', () => {
    const all = (x: VerbWord) => makeTeQuiz(x, seededRng(3)).options;
    expect(all(v('行[い]く', 'godan'))).toContain('行[い]いて');
    expect(all(v('起[お]きる', 'ichidan'))).toContain('起[お]いて');
    expect(all(v('飲[の]む', 'godan'))).toContain('飲[の]みて');
  });
  it('groupes : trois réponses toujours dans l’ordre, et l’exception est expliquée', () => {
    const q = makeGroupQuiz(EIGHT[0]!);
    expect(q.options).toEqual(['Groupe 1', 'Groupe 2', 'Groupe 3']);
    expect(q.answer).toBe('Groupe 2'); expect(q.explain).toContain('xception');
    expect(makeGroupQuiz(v('買[か]う', 'godan')).answer).toBe('Groupe 1');
    expect(makeGroupQuiz(v('食[た]べる', 'ichidan')).explain).toContain('べ');
    expect(makeGroupQuiz(v('散歩[さんぽ]する', 'suru')).answer).toBe('Groupe 3');
  });
});

describe('formes des leçons 9 et 10', () => {
  it('en même temps, aller faire, envie', () => {
    const nomu = v('飲[の]む', 'godan');
    expect((['nagara', 'niiku', 'tai', 'takunai'] as const).map((f) => toKana(conjugate(nomu, f).jp))).toEqual(['のみながら', 'のみに いきます', 'のみたいです', 'のみたくないです']);
  });
  it('n’invente pas de phrase absurde', () => {
    expect(makesSense(v('行[い]く', 'godan'), 'niiku')).toBe(false);
    for (const x of [v('できる', 'ichidan'), v('死[し]ぬ', 'godan'), v('疲[つか]れる', 'ichidan')]) for (const f of ['tekudasai', 'tai', 'niiku', 'mashou'] as const) expect(makesSense(x, f), `${x.jp} ${f}`).toBe(false);
    expect(makesSense(v('できる', 'ichidan'), 'te')).toBe(true);
  });
  it('aucune règle n’utilise de lettres pour un son japonais', () => {
    for (const x of [...EIGHT, v('買[か]う', 'godan'), v('する', 'suru'), v('来[く]る', 'kuru')]) for (const f of ['te', 'nai', 'masu', 'tai', 'dictionary'] as const) expect(conjugate(x, f).rule).not.toMatch(/« ?[a-z]{1,3} ?»|\bTE\b/);
  });
});
