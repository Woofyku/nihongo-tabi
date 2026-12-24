import { describe, expect, it } from 'vitest';
import { toKana } from '../../src/domain/japanese';
import { FESTIVALS, HOLIDAYS, MANNERS } from '../../src/domain/culture';

const bare = (s: string): boolean => /[々\u3400-\u9fff]/.test(toKana(s));

describe('fêtes et culture', () => {
  it('tout le japonais a ses furigana, et chaque rubrique a ses mots', () => {
    const texts = [...FESTIVALS.flatMap((f) => [f.jp, f.text, ...f.words.flat()]), ...HOLIDAYS.flatMap((x) => [x.jp, x.about]), ...MANNERS.flatMap((m) => [m.name, m.text, ...m.words.flat()])];
    expect(texts.filter((x) => bare(x))).toEqual([]);
    for (const m of [...FESTIVALS, ...MANNERS]) expect(m.words.length, m.id).toBeGreaterThan(0);
    expect(new Set(MANNERS.map((m) => m.id)).size).toBe(MANNERS.length);
  });
});
