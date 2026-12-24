import { describe, expect, it } from 'vitest';
import { checkConjugation, checkOrder, checkParticle, makeConjugation, makeOrder, makeParticle, seededRng } from '../../src/domain/exercises';
import { FORM_IDS } from '../../src/domain/conjugation';
import { toSurface } from '../../src/domain/japanese';

const nomu = { jp: '飲[の]む', group: 'godan' as const };
const sentence = { id: 's', tokens: ['京都[きょうと]', 'に', '行[い]きたい', 'です'], fr: 'Je veux aller à Kyoto', particle: 1, distractors: ['を'] };

describe('atelier de conjugaison', () => {
  it('propose des choix uniques dont la bonne base et la bonne terminaison', () => {
    for (const verb of [nomu, { jp: '食[た]べる', group: 'ichidan' as const }, { jp: '来[く]る', group: 'kuru' as const }, { jp: 'する', group: 'suru' as const }, { jp: 'ある', group: 'godan' as const }]) {
      for (const form of FORM_IDS) {
        const ex = makeConjugation(verb, form, seededRng(4));
        expect(ex.stems).toContain(ex.answer.stem);
        expect(ex.endings).toContain(ex.answer.ending);
        expect(new Set(ex.stems).size).toBe(ex.stems.length);
        expect(new Set(ex.endings).size).toBe(ex.endings.length);
        expect(ex.stems.length).toBeGreaterThanOrEqual(2);
        expect(ex.endings.length).toBe(4);
      }
    }
  });
  it('accepte la bonne réponse', () => {
    const ex = makeConjugation(nomu, 'te', seededRng(1));
    expect(checkConjugation(ex, '飲[の]ん', 'で')).toMatchObject({ ok: true });
  });
  it('nomme la forme quand on en a construit une autre', () => {
    const ex = makeConjugation(nomu, 'te', seededRng(1));
    const r = checkConjugation(ex, '飲[の]ん', 'だ');
    expect(r.ok).toBe(false);
    expect(r.explain).toContain('passé');
  });
  it('explique la règle quand la forme n’existe pas', () => {
    const r = checkConjugation(makeConjugation(nomu, 'te', seededRng(1)), '飲[の]み', 'で');
    expect(r.ok).toBe(false);
    expect(r.explain).toMatch(/ん/);
  });
});

describe('phrases', () => {
  it('mélange toujours les mots et garde les intrus', () => {
    for (let i = 0; i < 50; i++) {
      const ex = makeOrder(sentence, seededRng(i));
      expect([...ex.tiles].sort()).toEqual([...sentence.tokens, 'を'].sort());
      expect(ex.tiles.slice(0, 4)).not.toEqual(sentence.tokens);
    }
  });
  it('vérifie l’ordre, y compris les variantes acceptées', () => {
    expect(checkOrder(sentence, sentence.tokens).ok).toBe(true);
    expect(checkOrder(sentence, ['に', '京都[きょうと]', '行[い]きたい', 'です']).ok).toBe(false);
    const alt = { ...sentence, alternatives: ['京都[きょうと]へ行[い]きたいです'] };
    expect(checkOrder(alt, ['京都[きょうと]', 'へ', '行[い]きたい', 'です']).ok).toBe(true);
  });
  it('particules : quatre choix dont la bonne', () => {
    const ex = makeParticle(sentence, seededRng(2));
    expect(ex.options).toContain('に');
    expect(new Set(ex.options).size).toBe(4);
    expect(ex.before.map(toSurface)).toEqual(['京都']);
    expect(checkParticle(sentence, 'に').ok).toBe(true);
    expect(checkParticle(sentence, 'を').ok).toBe(false);
  });
  it('に et へ ne sont jamais proposés ensemble (les deux seraient justes)', () => {
    for (let i = 0; i < 100; i++) expect(makeParticle(sentence, seededRng(i)).options).not.toContain('へ');
  });
});

it('より : la comparaison, jamais opposée à から', () => {
  const s = { id: 'x', tokens: ['パリ', 'は', 'リヨン', 'より', 'おおきいです'], fr: 'Paris est plus grand que Lyon.', particle: 3 };
  for (let i = 0; i < 60; i++) { const o = makeParticle(s, seededRng(i)).options; expect(o).toContain('より'); expect(o).toHaveLength(4); expect(o).not.toContain('から'); }
  const from = { ...s, tokens: ['うち', 'から', 'きました'], particle: 1 };
  for (let i = 0; i < 60; i++) expect(makeParticle(from, seededRng(i)).options).not.toContain('より');
  expect(checkParticle(s, 'より').explain).toContain('que');
});
