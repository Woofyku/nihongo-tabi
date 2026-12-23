/** Un test par bug corrigé. Ne jamais en supprimer. */
import { describe, expect, it } from 'vitest';
import { checkConjugation, makeConjugation, seededRng } from '../../src/domain/exercises';

describe('régressions', () => {
  it('l’explication d’erreur garde les furigana (来[き]ない et 来[こ]ない s’écrivent pareil)', () => {
    const ex = makeConjugation({ jp: '来[く]る', group: 'kuru' }, 'nai', seededRng(1));
    const r = checkConjugation(ex, '来[き]', 'ない');
    expect(r.ok).toBe(false);
    expect(r.explain).toContain('来[き]ない n’existe pas');
  });
});
