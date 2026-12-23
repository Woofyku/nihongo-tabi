import { describe, expect, it } from 'vitest';
import { parseRuby, toKana, toSurface } from '../../src/domain/japanese';

describe('notation des furigana', () => {
  it('sépare kanji et lecture', () => {
    expect(parseRuby('飲[の]みます')).toEqual([{ text: '飲', ruby: 'の' }, { text: 'みます' }]);
  });
  it('gère plusieurs mots dans une phrase', () => {
    const s = '京都[きょうと]に行[い]きたいです';
    expect(toSurface(s)).toBe('京都に行きたいです');
    expect(toKana(s)).toBe('きょうとにいきたいです');
  });
  it('gère le signe de répétition 々 et les chiffres', () => {
    expect(toKana('時々[ときどき]')).toBe('ときどき');
    expect(toKana('3番線[さんばんせん]')).toBe('さんばんせん');
  });
  it('laisse intact un texte sans furigana ou avec un crochet isolé', () => {
    expect(parseRuby('コーヒー')).toEqual([{ text: 'コーヒー' }]);
    expect(toSurface('a[b')).toBe('a[b');
  });
});
