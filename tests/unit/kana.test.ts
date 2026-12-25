import { describe, expect, it } from 'vitest';
import { BASIC, COMBINED, EXTENDED, VOICED, kanaPool, lookalikes, makeKanaQuiz, otherScript, toHiragana, toKatakana } from '../../src/domain/kana';
import { seededRng } from '../../src/domain/exercises';
import { spoken, toRomaji } from '../../src/domain/romaji';
import { kanaStrokes } from '../../src/domain/kana-strokes';
import { judge, pathPoints, type Point } from '../../src/domain/strokes';

const flat = (rows: readonly string[][]) => rows.flat().filter(Boolean);

describe('tableau des kana', () => {
  it('contient les 46 signes, les 25 dérivés et les 33 combinaisons, sans doublon', () => {
    expect([BASIC, VOICED, COMBINED].map((t) => flat(t).length)).toEqual([46, 25, 33]);
    const all = [BASIC, VOICED, COMBINED].flatMap(flat);
    expect(new Set(all).size).toBe(104);
  });
  it('donne le même son dans l’autre écriture', () => {
    expect(['し', 'きゃ', 'を', 'シ', 'ジュ', 'ン'].map(otherScript)).toEqual(['シ', 'キャ', 'ヲ', 'し', 'じゅ', 'ん']);
    for (const k of [BASIC, VOICED, COMBINED].flatMap(flat)) expect(toHiragana(toKatakana(k))).toBe(k);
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
      expect(q.answer).toBe(otherScript(k));
      expect([q.ask, q.explain, ...q.options].join(' ')).not.toMatch(/\b(shi|chi|tsu|ka|ki)\b/);
    }
  });
  it('oppose les signes qui se ressemblent et le rappelle', () => {
    expect(lookalikes('シ')).toContain('ツ');
    const q = makeKanaQuiz('シ', 'katakana', seededRng(1));
    expect(q.options).toContain('つ');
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

describe('tracés des kana', () => {
  const all = [...BASIC, ...VOICED].flat().filter(Boolean).flatMap((k) => [k, toKatakana(k)]);
  it('chaque signe a ses traits, dans le bon nombre', () => {
    for (const k of all) expect(kanaStrokes(k)?.length, k).toBeGreaterThan(0);
    for (const [k, n] of Object.entries({ あ: 3, き: 4, し: 1, ほ: 4, ア: 2, シ: 3, ツ: 3, ン: 2, ソ: 2, が: 5, パ: 3 })) expect(kanaStrokes(k), k).toHaveLength(n);
    expect(kanaStrokes('きゃ')).toBeUndefined();
  });
  it('restent dans la case de 109', () => {
    for (const k of all) for (const d of kanaStrokes(k)!) for (const [x, y] of pathPoints(d)) { expect(x, k).toBeGreaterThan(5); expect(x, k).toBeLessThan(104); expect(y, k).toBeGreaterThan(5); expect(y, k).toBeLessThan(104); }
  });
  it('se dessinent : une main hésitante est acceptée, un trait à l’envers est refusé', () => {
    let tried = 0, refused = 0;
    for (const k of all) {
      const models = kanaStrokes(k)!.map(pathPoints);
      models.forEach((m, i) => {
        for (let t = 0; t < 4; t++) { tried++; if (judge(m.map(([x, y], j): Point => [x + Math.cos(t * 1.6) * 4 + Math.sin(j * 1.7 + t), y + Math.sin(t * 1.6) * 4 + Math.cos(j * 2.3 + t)]), models, i, 'modele')) refused++; }
        expect(judge([...m].reverse(), models, i, 'modele'), k).not.toBeNull();
      });
    }
    expect(refused / tried).toBeLessThan(0.02);
  });
});
