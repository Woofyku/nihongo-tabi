import { describe, expect, it } from 'vitest';
import { parseFile } from '../../src/domain/files';
import { Library, seenForms, taught } from '../../src/domain/library';
import { demoRaw } from '../helpers';

const load = (edit: (lesson: any) => void) => {
  const raw = demoRaw(); edit(raw.lessons[0]);
  const f = parseFile(JSON.stringify(raw)); if (f.kind !== 'pack') throw new Error();
  return new Library([f.pack]);
};
const word = (l: Library, id: string) => l.vocab.find((v) => v.item.id === id)!.item;

describe('verbes appris en ます', () => {
  const lib = load((l) => { for (const v of l.vocab) if (['iku', 'kuru', 'taberu', 'suru'].includes(v.id)) v.polite = true; });
  it('se montrent comme dans le cours', () => {
    expect(['iku', 'kuru', 'taberu', 'suru', 'nomu', 'eki'].map((id) => taught(word(lib, id)))).toEqual(['行[い]きます', '来[き]ます', '食[た]べます', 'します', '飲[の]む', '駅[えき]']);
  });
  it('se trouvent par les deux formes', () => {
    for (const q of ['ikimasu', 'iku', 'いきます', '行く']) expect(lib.search(q).map((e) => e.item.id), q).toContain('iku');
  });
  it('refuse un mot en ます qui n’est pas un verbe', () => {
    expect(() => load((l) => { l.vocab.find((v: any) => v.id === 'eki').polite = true; })).toThrow();
  });
});

describe('formes vues en cours', () => {
  it('sans doublon, dans l’ordre des leçons', () => {
    expect(seenForms(load(() => undefined))).toEqual(['tai', 'tekudasai', 'tewaikemasen', 'mashita']);
    expect(seenForms(load((l) => { l.grammar = [...l.grammar, { ...l.grammar[0], id: 'encore' }]; }))).toHaveLength(4);
    expect(seenForms(load((l) => { l.grammar = []; l.goals = []; }))).toEqual([]);
  });
});
