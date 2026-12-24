import { describe, expect, it } from 'vitest';
import { makeKanjiQuiz, splitReading } from '../../src/domain/kanji';
import { Library } from '../../src/domain/library';
import { PackSchema, type KanjiItem, type Pack } from '../../src/domain/pack';
import { demoRaw, signsRaw } from '../helpers';

const k = (char: string, fr: string, kun: string[], words: [string, string][]): KanjiItem => ({ id: `k-${char}`, char, fr, on: [], kun, words: words.map(([jp, f]) => ({ jp, fr: f })) });
const pool = [
  k('水', 'eau', ['みず'], [['水[みず]', 'eau'], ['水曜日[すいようび]', 'mercredi']]), k('火', 'feu', ['ひ'], [['火曜日[かようび]', 'mardi']]),
  k('日', 'soleil', ['ひ'], [['日[ひ]', 'jour'], ['日曜日[にちようび]', 'dimanche']]), k('木', 'arbre', ['き'], [['木[き]', 'arbre']]), k('一', 'un', [], [['一人[ひとり]', 'une personne'], ['一月[いちがつ]', 'janvier']]),
];

describe('lectures', () => {
  it('sépare la racine de la partie en hiragana, comme sur la feuille', () => {
    expect(splitReading('た.べる')).toEqual(['た', 'べる']);
    expect(splitReading('ニチ')).toEqual(['ニチ', '']);
  });
});

describe('questions sur les kanji', () => {
  it('sens : le signe, puis quatre sens différents', () => {
    const q = makeKanjiQuiz(pool[0]!, pool, 'sens', () => 0.3);
    expect(q.prompt).toBe('水'); expect(q.answer).toBe('eau');
    expect(new Set(q.options).size).toBe(4); expect(q.options).toContain('eau');
  });
  it('lecture : le mot sans sa lecture, qui n’apparaît que dans la correction', () => {
    for (let i = 0; i < 20; i++) {
      const q = makeKanjiQuiz(pool[2]!, pool, 'lecture', Math.random);
      expect(q.prompt).not.toContain('['); expect(['ひ', 'にちようび']).toContain(q.answer);
      expect(q.explain).toContain('['); expect(new Set(q.options).size).toBe(4);
    }
  });
  it('lecture : les mauvaises réponses ont une longueur voisine', () => {
    const q = makeKanjiQuiz(pool[1]!, pool, 'lecture', () => 0);
    expect(q.answer).toBe('かようび'); expect(q.options).toContain('すいようび'); expect(q.options).toContain('にちようび');
  });
  it('signe : retrouver le kanji depuis le sens', () => {
    const q = makeKanjiQuiz(pool[3]!, pool, 'signe', Math.random);
    expect(q.prompt).toBe('arbre'); expect(q.answer).toBe('木'); expect(new Set(q.options).size).toBe(4);
  });
  it('sans mot, une question de lecture devient une question de sens', () => {
    expect(makeKanjiQuiz({ ...pool[0]!, words: [] }, pool, 'lecture', Math.random).answer).toBe('eau');
  });
  it('jamais deux réponses justes : un autre kanji de même sens n’est pas proposé', () => {
    const twin = k('灯', 'feu', [], []);
    for (let i = 0; i < 20; i++) expect(makeKanjiQuiz(pool[1]!, [...pool, twin], 'signe', Math.random).options).not.toContain('灯');
  });
});

describe('fiches réunies', () => {
  const lib = new Library([PackSchema.parse(signsRaw())]);
  it('`sheets` reprend, dans l’ordre du cours, des kanji d’autres leçons', () => {
    const intro = lib.lesson('signes/intro')!;
    expect(lib.kanjiOf(intro).map((e) => e.item.char).join('')).toBe('日一水');
    expect(lib.kanjiOf(lib.lesson('signes/un')!).map((e) => e.item.char).join('')).toBe('日水火');
  });
  it('la page des kanji ne montre jamais deux fois le même', () => {
    const groups = lib.kanjiGroups();
    expect(groups.map((g) => [g.lesson.lesson.id, g.list.map((e) => e.item.char).join('')])).toEqual([['intro', '日一水'], ['un', '火']]);
  });
  it('un `sheets` introuvable est refusé', () => {
    const p = signsRaw(); p.lessons[1].sheets = '日金';
    expect(PackSchema.safeParse(p).error?.issues[0]?.message).toContain('金');
  });
});

describe('tracés', () => {
  const withStroke = (d: string): Pack => { const p = demoRaw(); p.lessons[0].kanji[0].strokes = [d]; return p; };
  it('un chemin SVG simple passe', () => { expect(PackSchema.safeParse(withStroke('M31.5,24.5c1.12,1.12 1.74-2.75 0,53')).success).toBe(true); });
  it('tout autre texte est refusé', () => {
    for (const d of ['', 'url(#x)', 'M0,0"/><script>', 'javascript:1', '24.5c1']) expect(PackSchema.safeParse(withStroke(d)).success, d).toBe(false);
  });
});
