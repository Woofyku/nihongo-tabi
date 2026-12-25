import { describe, expect, it } from 'vitest';
import { Library, emblem, inCourse, shortTitle, toneOf } from '../../src/domain/library';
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
  it('met le mot cherché en premier, avant les règles et les phrases qui le contiennent', () => {
    const first = (q: string) => lib.search(q)[0]?.key;
    for (const q of ['boire', 'Boire', '飲む', 'のむ', 'nomu', 'のみます', '飲んで', 'nonde', 'のまない']) expect(first(q), q).toBe('vocab:demo/gare/nomu');
    expect(first('飲')).toBe('kanji:demo/gare/k-nomu');
    expect(first('〜たい')).toBe('grammar:demo/gare/tai'); expect(first('たい')).toBe('grammar:demo/gare/tai');
    expect(first('raconter au passé')).toBe('grammar:demo/gare/mashita');
    expect(ids('boire').length).toBeGreaterThan(2); // le reste suit
  });
  it('un sens parmi plusieurs vaut mieux qu’un morceau de mot', () => {
    const p = demoPack(), l = p.lessons[0]!, v = (id: string, jp: string, fr: string) => ({ id, jp, fr });
    l.vocab = [v('a', 'あ', 'portefeuille'), v('b', 'い', 'ouvrir une porte'), v('c', 'う', 'entrée, porte (d’un lieu)'), v('d', 'え', 'porte')];
    const own = new Library([p]).search('porte').filter((e) => e.kind === 'vocab').map((e) => e.item.id);
    expect(own).toEqual(['d', 'c', 'b', 'a']);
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

describe('accueil : une tuile par leçon', () => {
  const pack = demoPack(), one = pack.lessons[0]!;
  pack.lessons = [...Array.from({ length: 18 }, (_, i) => ({ ...one, id: `n${i + 1}`, order: i + 1 })), { ...one, id: 'signes', order: 11, label: 'Kanji' }];
  const lib = new Library([pack]), tone = (id: string) => toneOf(lib, lib.lesson(`demo/${id}`)!);
  it('garde l’ordre du cours, et met les chapitres à part à la fin', () => {
    const ids = inCourse(lib).map((l) => l.lesson.id);
    expect(ids.slice(9, 13)).toEqual(['n10', 'n11', 'n12', 'n13']);
    expect(ids.at(-1)).toBe('signes');
    expect(ids).toHaveLength(19);
  });
  it('donne une couleur par groupe de quatre, et du gris à un chapitre à part', () => {
    expect(['n1', 'n4', 'n5', 'n8', 'n9', 'n12', 'n13', 'n16'].map(tone)).toEqual([0, 0, 3, 3, 1, 1, 2, 2]);
    expect(tone('n17')).toBe(0); // la cinquième rangée reprend la première couleur
    expect(tone('signes')).toBe(4);
  });
  it('prend le nom court du fichier, sinon le début du titre', () => {
    expect(shortTitle({ ...one, short: 'La gare' })).toBe('La gare');
    expect(shortTitle({ ...one, short: undefined, title: 'Devenir, savoir faire' })).toBe('Devenir');
    expect(shortTitle({ ...one, short: undefined, title: 'Aller' })).toBe('Aller');
  });
});
