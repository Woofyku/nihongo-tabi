import 'fake-indexeddb/auto';
import { verbInExamples } from '../../src/domain/verbs';
import { SaveSchema, newSave } from '../../src/domain/progress';
import { AppStore } from '../../src/storage/store';
import { demoPack } from '../helpers';
/** Un test par bug corrigé. Ne jamais en supprimer. */
import { describe, expect, it } from 'vitest';
import { FORM_IDS, makesSense, type Verb } from '../../src/domain/conjugation';
import { checkConjugation, makeConjugation, makeParticle, seededRng } from '../../src/domain/exercises';

describe('régressions', () => {
  it('l’explication d’erreur garde les furigana (来[き]ない et 来[こ]ない s’écrivent pareil)', () => {
    const ex = makeConjugation({ jp: '来[く]る', group: 'kuru' }, 'nai', seededRng(1));
    const r = checkConjugation(ex, '来[き]', 'ない');
    expect(r.ok).toBe(false);
    expect(r.explain).toContain('来[き]ない n’existe pas');
  });
});

it('version d’essai mise à jour : les nouvelles leçons remplacent les anciennes, la progression reste', async () => {
  const old = await AppStore.open(demoPack());
  await old.rate('vocab:demo/gare/iku', 'good');
  const next = demoPack(); next.lessons.push({ ...structuredClone(next.lessons[0]!), id: 'deux', order: 2 });
  expect((await AppStore.open(next)).library.lessons).toHaveLength(1);
  const fresh = await AppStore.open(next, undefined, true);
  expect(fresh.library.lessons.map((l) => l.lesson.id)).toEqual(['gare', 'deux']);
  expect(fresh.save.cards['vocab:demo/gare/iku']!.reps).toBe(1);
  expect((await AppStore.open(next)).library.lessons).toHaveLength(2);
});

it('particule で : の n’est jamais proposé, car スーパーの にくを かいます est correct aussi', () => {
  const s = { id: 'a', tokens: ['スーパー', 'で', 'にく', 'を', 'かいます'], fr: 'J’achète de la viande au supermarché.', particle: 1 };
  for (let n = 0; n < 60; n++) expect(makeParticle(s, seededRng(n)).options).not.toContain('の');
});

it('le bloc d’une règle reprend un verbe entier de l’exemple, pas la fin d’un autre', () => {
  const verbs = [{ jp: 'いる', group: 'ichidan' }, { jp: '見[み]る', group: 'ichidan' }, { jp: '買[か]う', group: 'godan' }] as const;
  expect(verbInExamples(verbs, 'niiku', ['スーパーに たまごを 買[か]いに 行[い]きます。'])).toBe(verbs[2]);
  expect(verbInExamples(verbs, 'nagara', ['テレビを 見[み]ながら 食[た]べます。'])).toBe(verbs[1]);
  expect(verbInExamples(verbs, 'te', ['なにも。'])).toBe(verbs[2]);
});

it('ある n’exprime pas une volonté : ni ありましょう, ni ありたい, ni あってください', () => {
  const has = (jp: string, group: 'godan' | 'ichidan') => FORM_IDS.filter((f) => makesSense({ jp, group }, f));
  expect(has('ある', 'godan')).toEqual(['dictionary', 'masu', 'masen', 'mashita', 'masendeshita', 'nai', 'ta', 'nakatta', 'te', 'takoto', 'tari']);
  expect(has('いる', 'ichidan')).toEqual([...FORM_IDS].filter((f) => !['nagara', 'niiku'].includes(f) && f !== 'teimasu' && f !== 'teiru'));
  expect(has('行[い]く', 'godan')).toEqual([...FORM_IDS].filter((f) => f !== 'niiku'));
});

it('l’exemple d’une règle montre le verbe de sa première phrase, malgré les espaces et les homonymes', () => {
  const verbs: Verb[] = [{ jp: '着[き]る', group: 'ichidan' }, { jp: '使[つか]う', group: 'godan' }, { jp: '来[く]る', group: 'kuru' }, { jp: '開[あ]ける', group: 'ichidan' }];
  expect(verbInExamples(verbs, 'tekudasai', ['箱[はこ]を 開[あ]けて ください。', '明日[あした] 来[き]て ください。'])).toBe(verbs[3]);
  expect(verbInExamples(verbs, 'tekudasai', ['明日[あした] 来[き]て ください。'])).toBe(verbs[2]);
  expect(verbInExamples(verbs, 'tekudasai', ['あした きて ください。'])).toBe(verbs[0]);
});

it('une sauvegarde d’avant la voix se restaure, à vitesse normale', () => {
  const old = structuredClone(newSave(new Date())) as unknown as { settings: Record<string, unknown> };
  delete old.settings['slow'];
  expect(SaveSchema.parse(old).settings).toEqual({ furigana: true, slow: false, fade: true, theme: 'base' });
});
