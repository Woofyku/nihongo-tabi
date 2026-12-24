import { describe, expect, it } from 'vitest';
import { BASIC, COMBINED, EXTENDED, VOICED, kanaPool, kanaRomaji, lookalikes, makeKanaQuiz, toKatakana } from '../../src/domain/kana';
import { seededRng } from '../../src/domain/exercises';
import { spoken, toRomaji } from '../../src/domain/romaji';

const flat = (rows: readonly string[][]) => rows.flat().filter(Boolean);

describe('tableau des kana', () => {
  it('contient les 46 signes, les 25 dérivés et les 33 combinaisons, sans doublon', () => {
    expect([BASIC, VOICED, COMBINED].map((t) => flat(t).length)).toEqual([46, 25, 33]);
    const all = [BASIC, VOICED, COMBINED].flatMap(flat);
    expect(new Set(all).size).toBe(104);
  });
  it('donne la lecture attendue', () => {
    expect(['し', 'ち', 'つ', 'ふ', 'を', 'ん', 'じ', 'ぢ', 'づ', 'きゃ', 'しゅ', 'ちょ', 'じゃ', 'りょ'].map(kanaRomaji)).toEqual(['shi', 'chi', 'tsu', 'fu', 'wo', 'n', 'ji', 'ji', 'zu', 'kya', 'shu', 'cho', 'ja', 'ryo']);
  });
  it('passe en katakana', () => { expect(['あ', 'きゃ', 'ん'].map(toKatakana)).toEqual(['ア', 'キャ', 'ン']); });
  it('lit les katakana des mots étrangers', () => {
    expect(EXTENDED.map((k) => `${k}=${toRomaji(k)}`)).toEqual(['ウィ=wi', 'ウェ=we', 'ウォ=wo', 'シェ=she', 'チェ=che', 'ジェ=je', 'ツァ=tsa', 'ツェ=tse', 'ツォ=tso', 'ティ=ti', 'トゥ=tu', 'ディ=di', 'ドゥ=du', 'デュ=dyu', 'ファ=fa', 'フィ=fi', 'フェ=fe', 'フォ=fo']);
  });
});

describe('exercice de kana', () => {
  it('propose quatre lectures différentes dont une seule juste', () => {
    for (const set of ['hiragana', 'katakana'] as const) for (const k of kanaPool(set)) {
      const q = makeKanaQuiz(k, set, seededRng(k.charCodeAt(0)));
      expect(new Set(q.options).size).toBe(4);
      expect(q.options.filter((o) => o === q.answer)).toHaveLength(1);
      expect(q.answer).toBe(toRomaji(k));
    }
  });
  it('oppose les signes qui se ressemblent et le rappelle', () => {
    expect(lookalikes('シ')).toContain('ツ');
    const q = makeKanaQuiz('シ', 'katakana', seededRng(1));
    expect(q.options).toContain('tsu');
    expect(q.explain).toContain('ツ');
  });
});

describe('lecture à voix haute', () => {
  it('は et へ particules se lisent wa et e', () => {
    const read = (s: string) => toRomaji(spoken(s));
    expect(read('わたしは がくせいでは ありません。')).toBe('watashiwa gakuseidewa arimasen.');
    expect(read('こんにちは')).toBe('konnichiwa');
    expect(read('はい、はは')).toBe('hai, haha');
    expect(read('うみへ')).toBe('umie');
  });
  it('sépare ん d’une voyelle', () => { expect(toRomaji('きんえん')).toBe("kin'en"); expect(toRomaji('こんや')).toBe("kon'ya"); });
});
