import { describe, expect, it } from 'vitest';
import { alphabet, brief, choose, everyWord, isKept, letterOf, mine, twin, written } from '../../src/domain/glossary';
import { Library, type Entry } from '../../src/domain/library';
import { parseFile } from '../../src/domain/files';
import { serializeBackup, isBlank } from '../../src/domain/files';
import { PackSchema, withoutFurigana, type Pack, type VocabItem } from '../../src/domain/pack';
import { SaveSchema, newSave, type Save } from '../../src/domain/progress';
import { demoPack, demoRaw } from '../helpers';

const at = new Date('2026-12-25T10:00:00Z');
/** Deux leçons inventées : la seconde reprend un mot de la première, sans carte. `core` et `family` viennent d'un fichier d'avant. */
const pack = (): Pack => {
  const p = demoRaw(), [l] = p.lessons; delete l.goals;
  const lesson = (id: string, order: number, vocab: unknown[]) => ({ ...l, id, order, title: id, grammar: [], kanji: [], sentences: [], vocab });
  p.id = 'lot';
  p.lessons = [
    lesson('un', 1, [{ id: 'umi', jp: 'うみ', fr: 'mer (au bord de laquelle on se baigne)', gloss: { jp: '海[うみ]', fr: 'mer', family: 'lieux', core: true } }, { id: 'kai', jp: 'かい', fr: 'coquillage', gloss: { family: 'objets' } },
      { id: 'oyogu', jp: '泳[およ]ぐ', fr: 'nager', group: 'godan', polite: true, gloss: { core: true } }]),
    lesson('deux', 2, [{ id: 'umi2', jp: 'うみ', fr: 'mer', card: false }, { id: 'shizuka', jp: '静[しず]か', fr: 'calme', adj: 'na', gloss: { core: true } }, { id: 'nami', jp: 'なみ', fr: 'vague, onde (de choc, sonore)' }]),
  ];
  return PackSchema.parse(p);
};
const setup = (change: (s: Save) => void = () => undefined): { lib: Library; save: Save; get: (id: string) => Entry<VocabItem>; ids: (all: Entry<VocabItem>[]) => string[] } => {
  const save = newSave(at); change(save);
  const lib = new Library([pack()], save.words);
  return { lib, save, get: (id) => lib.vocab.find((e) => e.item.id === id)!, ids: (all) => all.map((e) => e.item.id) };
};
const own = (id: string, jp: string, fr: string) => ({ id, jp, fr, at: at.toISOString() });

describe('un mot de la liste', () => {
  it('s’écrit en kanji avec ses furigana, et tient en un ou deux mots', () => {
    const { get } = setup();
    expect(written(get('umi').item)).toBe('海[うみ]'); expect(brief(get('umi').item)).toBe('mer');
    expect(written(get('kai').item)).toBe('かい'); expect(brief(get('kai').item)).toBe('coquillage');
  });
  it('garde la forme apprise en cours : verbe en ます, adjectif avec son な', () => {
    const { get } = setup();
    expect(written(get('oyogu').item)).toBe('泳[およ]ぎます'); expect(written(get('shizuka').item)).toBe('静[しず]か [な]');
  });
});

describe('la lettre d’un mot', () => {
  it.each([['acheter', 'A'], ['école', 'E'], ['œuf', 'O'], ['ça va', 'C'], ['États-Unis', 'E'],
    ['se lever', 'L'], ['s’asseoir', 'A'], ["s'amuser", 'A'], ['l’hiver', 'H'], ['le plus', 'P'], ['les deux', 'D'], ['un peu', 'P'], ['une personne', 'P'], ['La Réunion', 'R'],
    ['s’il te plaît', 'S'], ['d’accord', 'D'], ['un', 'U'], ['la', 'L'], ['lent', 'L'], ['sept', 'S'], ['(poli) manger', 'P'], ['31 décembre', 'D'], ['« oui »', 'O']])('%s est à %s', (fr, letter) => { expect(letterOf(fr)).toBe(letter); });
  it('sans lettre latine, le mot va à la fin', () => { for (const fr of ['1000', '?', '水', '']) expect(letterOf(fr)).toBe('#'); });
});

describe('les mots de A à Z', () => {
  const lines = (lib: Library, all = everyWord(lib)) => alphabet(all).map(({ letter, rows }) => `${letter} : ${rows.map((r) => r.fr).join(' / ')}`);
  it('réunit chaque mot des leçons une seule fois, avec ceux de l’élève', () => {
    const { lib, ids } = setup((s) => { s.words = [own('m1', 'もちろん', 'bien sûr')]; });
    expect(ids(everyWord(lib)).sort()).toEqual(['kai', 'm1', 'nami', 'oyogu', 'shizuka', 'umi']);
  });
  it('les range par lettre, sans tenir compte des accents ni des articles', () => {
    const { lib } = setup((s) => { s.words = [own('m1', 'ひつよう', 'nécessaire'), own('m2', 'もん', 'la négation'), own('m3', 'はち', '8')]; });
    expect(lines(lib)).toEqual(['C : calme / coquillage', 'M : mer', 'N : nager / nécessaire / la négation', 'O : onde (de choc, sonore), vague', 'V : vague, onde (de choc, sonore)', '# : 8']);
  });
  it('un mot à deux sens est rangé à chacun, celui de la lettre en tête', () => {
    const { lib } = setup(); const found = alphabet(everyWord(lib)).flatMap((g) => g.rows).filter((r) => r.word.item.id === 'nami');
    expect(found.map((r) => r.fr)).toEqual(['onde (de choc, sonore), vague', 'vague, onde (de choc, sonore)']);
  });
  it('mais une seule fois quand ses sens partagent la lettre et le mot', () => {
    const { lib } = setup((s) => { s.words = [own('m1', 'a', 'le sel, sel'), own('m2', 'b', ', ,'), own('m3', 'c', 'un, deux; trois / quatre')]; });
    const all = alphabet(mine(lib, newSave(at))).map((g) => `${g.letter}${g.rows.length}`);
    expect(all).toEqual(['D1', 'S1', 'T1', 'U1', '#1']); // trois sens au plus
  });
  it('à sens égal, dans l’ordre des sons japonais', () => {
    const { lib } = setup((s) => { s.words = [own('m1', 'なに', 'quoi'), own('m2', '何[なん]', 'quoi'), own('m3', 'どれ', 'quoi')]; });
    expect(alphabet(mine(lib, newSave(at)))[0]!.rows.map((r) => r.word.item.id)).toEqual(['m3', 'm1', 'm2']);
  });
});

describe('mes mots', () => {
  it('sont vides au départ, même avec un fichier qui signale des mots importants', () => {
    const { lib, save } = setup(); expect(mine(lib, save)).toEqual([]);
  });
  it('gagnent un mot choisi, et le perdent quand on le retire', () => {
    const { lib, save, get, ids } = setup();
    choose(lib, save, get('kai'), true); choose(lib, save, get('umi'), true);
    expect(ids(mine(lib, save)).sort()).toEqual(['kai', 'umi']); expect(isKept(lib, save, get('kai'))).toBe(true); expect(isKept(lib, save, get('nami'))).toBe(false);
    choose(lib, save, get('umi'), false); choose(lib, save, get('kai'), false);
    expect(mine(lib, save)).toEqual([]); expect(save.glossary).toEqual({});
  });
  it('un mot revu dans une autre leçon reste un seul mot', () => {
    const { lib, save, get, ids } = setup();
    expect(twin(lib, get('umi2'))).toBe(get('umi')); expect(twin(lib, get('nami'))).toBe(get('nami'));
    choose(lib, save, get('umi2'), true); expect(isKept(lib, save, get('umi'))).toBe(true); expect(ids(mine(lib, save))).toEqual(['umi']);
  });
  it('un mot appris deux fois, chaque fois avec sa carte, n’a qu’une ligne ; celui de l’élève garde la sienne', () => {
    const p = pack(); p.lessons[1]!.vocab.push({ ...p.lessons[0]!.vocab[1]!, id: 'kai2' });
    const lib = new Library([p], [own('m1', 'かい', 'coquillage')]), save = newSave(at), again = lib.vocab.find((e) => e.item.id === 'kai2')!;
    expect(twin(lib, again).item.id).toBe('kai'); expect(everyWord(lib).filter((e) => e.item.jp === 'かい').map((e) => e.item.id).sort()).toEqual(['kai', 'm1']);
    choose(lib, save, again, true); expect(mine(lib, save).map((e) => e.item.id).sort()).toEqual(['kai', 'm1']);
    const q = pack(); q.lessons[0]!.vocab.unshift({ id: 'oyogu0', jp: 'およぐ', fr: 'nager' }); // entendu d'abord, appris comme verbe ensuite
    expect(everyWord(new Library([q])).filter((e) => e.item.fr === 'nager').map((e) => written(e.item))).toEqual(['泳[およ]ぎます']);
  });
  it('comptent toujours ceux que l’élève a écrits', () => {
    const { lib, save, get, ids } = setup((s) => { s.words = [own('m1', 'もちろん', 'bien sûr')]; });
    choose(lib, save, get('kai'), true);
    expect(ids(mine(lib, save)).sort()).toEqual(['kai', 'm1']); expect(isKept(lib, save, get('m1'))).toBe(true);
  });
  it('gardent les ajouts d’avant, et ignorent les mots importants retirés à l’époque', () => {
    const { lib, save, ids } = setup((s) => { s.glossary = { 'vocab:lot/un/kai': true, 'vocab:lot/un/umi': false, 'vocab:ancien/un/x': true }; });
    expect(ids(mine(lib, save))).toEqual(['kai']);
  });
});

it('un mot appris en hiragana se trouve aussi par son kanji', () => {
  const { lib } = setup(); expect(lib.search('海')[0]?.item.id).toBe('umi');
});

describe('format et sauvegarde', () => {
  it('une leçon peut donner l’écriture et le sens court ; un fichier d’avant, qui donne aussi la famille, s’ouvre encore', () => {
    expect(withoutFurigana(pack())).toEqual([]);
    const bad = (gloss: unknown) => { const p = demoRaw(); p.lessons[0].vocab[0].gloss = gloss; return PackSchema.safeParse(p).success; };
    expect(bad({ core: true })).toBe(true); expect(bad({ fr: 'aller' })).toBe(true);
    for (const x of [{ core: false }, { family: 'inconnue' }, { fr: 'x'.repeat(25) }, { fr: '' }, { extra: 1 }, { jp: '\u200b' }]) expect(bad(x), JSON.stringify(x)).toBe(false);
  });
  it('signale un kanji sans furigana', () => {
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
