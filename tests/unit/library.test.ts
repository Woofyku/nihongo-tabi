import { describe, expect, it } from 'vitest';
import { Library, emblem } from '../../src/domain/library';
import { toRomaji } from '../../src/domain/romaji';
import { demoPack } from '../helpers';

describe('carnet', () => {
  const lib = new Library([demoPack()]);
  const ids = (q: string) => lib.search(q).map((e) => e.item.id);
  it('cherche en français sans accents, en kanji, en kana, en rōmaji', () => {
    expect(ids('interdire')).toContain('tewaikemasen');
    expect(ids('BOIRE')).toEqual(expect.arrayContaining(['nomu', 'k-nomu']));
    expect(ids('飲む')).toContain('nomu');
    expect(ids('のむ')).toContain('nomu');
    expect(ids('nomu')).toContain('nomu');
    expect(ids('zzz')).toEqual([]);
  });
  it('retrouve un verbe à partir d’une forme conjuguée', () => {
    expect(ids('飲んで')).toContain('nomu');
    expect(ids('たべました')).toContain('taberu');
  });
  it('crée une carte par mot, kanji et notion', () => {
    expect(lib.cardIds()).toHaveLength(15 + 4 + 4);
    expect(new Set(lib.cardIds()).size).toBe(23);
  });
});

it('rōmaji : longues, doublées, petits kana', () => {
  expect(['きっぷ', 'しゃしん', 'コーヒー', 'まって', 'マッチ', 'つづく'].map(toRomaji)).toEqual(['kippu', 'shashin', 'kōhī', 'matte', 'matchi', 'tsuzuku']);
});

describe('emblème d’une leçon', () => {
  const l = () => demoPack().lessons[0]!;
  it('prend celui du fichier, sinon le premier kanji, sinon le premier mot', () => {
    expect(emblem({ ...l(), emblem: '駅' })).toBe('駅');
    const none = { ...l(), emblem: undefined };
    expect(emblem(none)).toBe('行');
    expect(emblem({ ...none, kanji: [] })).toBe('行');
    expect(emblem({ ...none, kanji: [], vocab: [{ id: 'pan', jp: 'パン', fr: 'pain' }] })).toBe('パ');
    expect(emblem({ ...none, kanji: [], vocab: [] })).toBe('本');
  });
});
