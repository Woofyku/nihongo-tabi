import { describe, expect, it } from 'vitest';
import { FAMILIES, added, brief, choose, familyOf, glossary, isKept, lookUp, ofFamily, twin, written } from '../../src/domain/glossary';
import { Library, type Entry } from '../../src/domain/library';
import { parseFile } from '../../src/domain/files';
import { serializeBackup, isBlank } from '../../src/domain/files';
import { PackSchema, withoutFurigana, type Pack, type VocabItem } from '../../src/domain/pack';
import { SaveSchema, newSave, type Save } from '../../src/domain/progress';
import { demoPack, demoRaw } from '../helpers';

const at = new Date('2026-12-25T10:00:00Z');
/** Deux leçons inventées : la seconde reprend un mot de la première, sans carte. */
const pack = (): Pack => {
  const p = demoRaw(), [l] = p.lessons; delete l.goals;
  const lesson = (id: string, order: number, vocab: unknown[]) => ({ ...l, id, order, title: id, grammar: [], kanji: [], sentences: [], vocab });
  p.id = 'lot';
  p.lessons = [
    lesson('un', 1, [{ id: 'umi', jp: 'うみ', fr: 'mer (au bord de laquelle on se baigne)', gloss: { jp: '海[うみ]', fr: 'mer', family: 'lieux', core: true } }, { id: 'kai', jp: 'かい', fr: 'coquillage', gloss: { family: 'objets' } },
      { id: 'oyogu', jp: '泳[およ]ぐ', fr: 'nager', group: 'godan', polite: true, gloss: { core: true } }]),
    lesson('deux', 2, [{ id: 'umi2', jp: 'うみ', fr: 'mer', card: false }, { id: 'shizuka', jp: '静[しず]か', fr: 'calme', adj: 'na', gloss: { core: true } }, { id: 'nami', jp: 'なみ', fr: 'vague' }]),
  ];
  return PackSchema.parse(p);
};
const setup = (change: (s: Save) => void = () => undefined): { lib: Library; save: Save; get: (id: string) => Entry<VocabItem>; ids: (all: Entry<VocabItem>[]) => string[] } => {
  const save = newSave(at); change(save);
  const lib = new Library([pack()], save.words);
  return { lib, save, get: (id) => lib.vocab.find((e) => e.item.id === id)!, ids: (all) => all.map((e) => e.item.id) };
};
const own = (id: string, jp: string, fr: string) => ({ id, jp, fr, at: at.toISOString() });

describe('un mot du glossaire', () => {
  it('s’écrit en kanji avec ses furigana, et tient en un ou deux mots', () => {
    const { get } = setup();
    expect(written(get('umi').item)).toBe('海[うみ]'); expect(brief(get('umi').item)).toBe('mer');
    expect(written(get('kai').item)).toBe('かい'); expect(brief(get('kai').item)).toBe('coquillage');
  });
  it('garde la forme apprise en cours : verbe en ます, adjectif avec son な', () => {
    const { get } = setup();
    expect(written(get('oyogu').item)).toBe('泳[およ]ぎます'); expect(written(get('shizuka').item)).toBe('静[しず]か [な]');
  });
  it('se range dans une famille : verbes et adjectifs d’eux-mêmes, sinon parmi les objets', () => {
    const { get } = setup();
    expect(['umi', 'kai', 'oyogu', 'shizuka', 'nami'].map((id) => familyOf(get(id).item))).toEqual(['lieux', 'objets', 'verbes', 'adjectifs', 'objets']);
    expect(new Set(FAMILIES.map(([id]) => id)).size).toBe(8);
  });
});

describe('le glossaire', () => {
  it('contient d’abord les mots importants, ceux des dernières leçons devant', () => {
    const { lib, save, ids } = setup();
    expect(ids(glossary(lib, save))).toEqual(['shizuka', 'umi', 'oyogu']); expect(added(lib, save)).toEqual([]);
  });
  it('s’agrandit d’un mot choisi, et se réduit d’un mot retiré', () => {
    const { lib, save, get, ids } = setup();
    choose(lib, save, get('kai'), true); choose(lib, save, get('umi'), false);
    expect(ids(glossary(lib, save))).toEqual(['shizuka', 'kai', 'oyogu']); expect(ids(added(lib, save))).toEqual(['kai']);
    expect(isKept(lib, save, get('kai'))).toBe(true); expect(isKept(lib, save, get('umi'))).toBe(false);
  });
  it('ne retient que ce qui change : un mot important remis ne compte pas comme un ajout', () => {
    const { lib, save, get } = setup();
    choose(lib, save, get('umi'), false); choose(lib, save, get('umi'), true); choose(lib, save, get('kai'), true); choose(lib, save, get('kai'), false);
    expect(save.glossary).toEqual({}); expect(added(lib, save)).toEqual([]);
  });
  it('un mot revu dans une autre leçon reste un seul mot', () => {
    const { lib, save, get, ids } = setup();
    expect(twin(lib, get('umi2'))).toBe(get('umi')); expect(twin(lib, get('nami'))).toBe(get('nami'));
    expect(isKept(lib, save, get('umi2'))).toBe(true);
    choose(lib, save, get('umi2'), false); expect(ids(glossary(lib, save))).not.toContain('umi');
  });
  it('les mots notés par l’élève en font toujours partie ; le dernier ajout vient en premier', () => {
    const { lib, save, get, ids } = setup((s) => { s.words = [own('m1', 'もちろん', 'bien sûr'), own('m2', 'ぜひ', 'avec plaisir')]; });
    choose(lib, save, get('kai'), true); choose(lib, save, get('nami'), true);
    expect(ids(added(lib, save))).toEqual(['m2', 'm1', 'nami', 'kai']);
    expect(ids(ofFamily(lib, save, 'objets'))).toEqual(['nami', 'kai']); // もちろん n'est pas un objet : sa place est dans « Mes ajouts »
    expect(FAMILIES.flatMap(([id]) => ofFamily(lib, save, id))).toHaveLength(5);
    expect(glossary(lib, save)).toHaveLength(7); expect(isKept(lib, save, get('m1'))).toBe(true);
  });
  it('un mot ajouté dont la leçon a disparu est ignoré, sans erreur', () => {
    const { lib, save } = setup((s) => { s.glossary = { 'vocab:ancien/un/x': true }; });
    expect(added(lib, save)).toEqual([]);
  });
});

describe('chercher dans le glossaire', () => {
  it('sépare ce qui y est de ce qui peut y entrer, chaque mot une seule fois', () => {
    const { lib, save, ids } = setup();
    const sea = lookUp(lib, save, 'mer'); expect(ids(sea.kept)).toEqual(['umi']); expect(sea.others).toEqual([]);
    const shell = lookUp(lib, save, 'coquillage'); expect(shell.kept).toEqual([]); expect(ids(shell.others)).toEqual(['kai']);
    expect(lookUp(lib, save, 'zzz')).toEqual({ kept: [], others: [] });
  });
  it('un mot appris en hiragana se trouve aussi par son kanji, partout', () => {
    const { lib, save, ids } = setup();
    expect(ids(lookUp(lib, save, '海').kept)).toEqual(['umi']); expect(lib.search('海')[0]?.item.id).toBe('umi');
  });
});

describe('format et sauvegarde', () => {
  it('une leçon peut donner l’écriture, le sens court et la famille ; rien d’autre', () => {
    expect(withoutFurigana(pack())).toEqual([]);
    const bad = (gloss: unknown) => { const p = demoRaw(); p.lessons[0].vocab[0].gloss = gloss; return PackSchema.safeParse(p).success; };
    expect(bad({ core: true })).toBe(true); expect(bad({ fr: 'aller' })).toBe(true);
    for (const x of [{ core: false }, { family: 'inconnue' }, { fr: 'x'.repeat(25) }, { fr: '' }, { extra: 1 }, { jp: '\u200b' }]) expect(bad(x), JSON.stringify(x)).toBe(false);
  });
  it('signale un kanji sans furigana dans le glossaire', () => {
    const p = pack(); p.lessons[0]!.vocab[0]!.gloss!.jp = '海'; expect(withoutFurigana(p)).toHaveLength(1);
  });
  it('part dans l’export, et une sauvegarde d’avant s’ouvre sans lui', () => {
    const save = newSave(at); save.glossary = { 'vocab:demo/gare/toru': true, 'vocab:demo/gare/iku': false };
    const f = parseFile(serializeBackup(save, [demoPack()], at)); if (f.kind !== 'backup') throw 0;
    expect(f.backup.save.glossary).toEqual(save.glossary); expect(isBlank(save)).toBe(false);
    const old: any = newSave(at); delete old.glossary; expect(SaveSchema.parse(old).glossary).toEqual({});
    for (const bad of [{ '<b>': true }, { 'vocab:a': 'oui' }]) expect(SaveSchema.safeParse({ ...newSave(at), glossary: bad }).success).toBe(false);
  });
});
