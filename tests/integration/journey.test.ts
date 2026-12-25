import { glossary } from '../../src/domain/glossary';
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppStore } from '../../src/storage/store';
import { deleteDatabase } from '../../src/storage/db';
import { makeConjugation, makeParticle, seededRng } from '../../src/domain/exercises';
import { demoPack, demoRaw, demoText } from '../helpers';

const now = new Date('2026-01-05T10:00:00');
const open = () => AppStore.open(demoPack(), () => now);
beforeEach(() => deleteDatabase());

describe('leçon → carnet → exercices → sauvegarde', () => {
  it('premier lancement : la leçon d’essai est installée', async () => {
    const s = await open();
    expect(s.library.lessons.map((l) => l.key)).toEqual(['demo/gare']);
    expect(s.isEmpty()).toBe(true);
  });
  it('un cours importé alimente le carnet et les exercices, et survit au redémarrage', async () => {
    const s = await open();
    const p = demoRaw(); p.id = 'cours'; p.lessons[0].title = 'Leçon 1'; p.lessons[0].order = 1;
    p.lessons[0].vocab.push({ id: 'oyogu', jp: '泳[およ]ぐ', fr: 'nager', group: 'godan' });
    await s.importPack(p);
    const again = await open();
    const found = again.library.search('nager');
    expect(found).toHaveLength(1);
    const verb = again.library.verbs().find((v) => v.jp.startsWith('泳'))!;
    expect(makeConjugation(verb, 'te', seededRng(1)).answer.jp).toBe('泳[およ]いで');
    expect(again.library.sentences().filter((x) => x.particle !== undefined).map((x) => makeParticle(x, seededRng(1)).options.length)).toEqual(Array(10).fill(4));
  });
  it('corriger un cours déjà importé garde la progression', async () => {
    const s = await open();
    await s.rate('vocab:demo/gare/iku', 'good');
    const p = demoRaw(); p.lessons[0].vocab[0].fr = 'aller, se rendre';
    await s.importPack(p);
    const again = await open();
    expect(again.library.lessons).toHaveLength(1);
    expect(again.library.get('vocab:demo/gare/iku')!.item).toMatchObject({ fr: 'aller, se rendre' });
    expect(again.save.cards['vocab:demo/gare/iku']!.reps).toBe(1);
  });
  it('limite les nouvelles cartes à 10 par jour', async () => {
    const s = await open();
    expect(s.due()).toHaveLength(10);
    for (const id of s.due().slice(0, 4)) await s.rate(id, 'good');
    expect(s.due()).toHaveLength(6);
    expect((await open()).due()).toHaveLength(6);
  });
  it('un oubli revient dans la même journée', async () => {
    const s = await open(); const id = s.due()[0]!;
    await s.rate(id, 'again');
    expect(s.due()).toContain(id);
  });
});

describe('cartes du français au japonais', () => {
  it('ont leur propre progression et leur propre compte du jour', async () => {
    const s = await open(), word = 'vocab:demo/gare/iku';
    await s.rate(word, 'good');
    expect(s.due(true)).toHaveLength(10); expect(s.due(true)[0]).toBe(`retour:${word}`); // le mot reconnu passe devant
    expect(s.due(true).every((id) => id.startsWith('retour:vocab:'))).toBe(true);
    await s.rate(`retour:${word}`, 'again');
    const again = await open();
    expect(again.due(true)).toHaveLength(10); expect(again.due()).toHaveLength(9);
    expect(again.save.cards[word]!.reps).toBe(1); expect(again.save.cards[`retour:${word}`]!.lapses).toBe(1);
    expect(again.save.answers['mots/demo/gare']).toMatchObject({ log: '10', missed: [word] });
  });
  it('une sauvegarde d’avant s’ouvre avec un compte à zéro', async () => {
    const s = await open(); await s.rate('vocab:demo/gare/iku', 'good');
    const old = structuredClone(s.save) as any; delete old.newCards.back; delete old.words; delete old.glossary;
    await s.rawPut('save', old);
    const again = await open(); expect(again.recovered).toBe(false); expect(again.due(true)).toHaveLength(10); expect(again.due()).toHaveLength(9);
  });
});

describe('glossaire', () => {
  const kept = (s: Awaited<ReturnType<typeof open>>) => glossary(s.library, s.save).map((e) => e.item.id);
  it('un mot ajouté et un mot retiré survivent au redémarrage, à une mise à jour du cours et à un export', async () => {
    const s = await open(), word = (id: string) => s.library.vocab.find((e) => e.item.id === id)!, before = kept(s);
    await s.gloss(word('densha'), true); await s.gloss(word('iku'), false);
    const wanted = [...before.filter((id) => id !== 'iku'), 'densha'].sort();
    await s.importPack(demoRaw()); expect(kept(s).sort()).toEqual(wanted);
    const again = await open(); expect(kept(again).sort()).toEqual(wanted); expect(again.isEmpty()).toBe(false);
    const text = await again.exportBackup();
    await deleteDatabase(); const fresh = await open(); expect(kept(fresh)).toEqual(before);
    await fresh.importText(text); expect(kept(await open()).sort()).toEqual(wanted);
  });
});

describe('mots de l’élève', () => {
  const word = { id: 'm1', jp: 'もちろん', fr: 'bien sûr', at: now.toISOString() };
  it('se retrouvent dans la recherche et les cartes, survivent à une mise à jour du cours et partent dans l’export', async () => {
    const s = await open(); await s.keepWord(word);
    expect(s.isEmpty()).toBe(false); expect(s.due()[0]).toBe('vocab:moi/mots/m1');
    await s.importPack(demoRaw()); expect(s.library.search('mochiron')).toHaveLength(1);
    const text = await (await open()).exportBackup();
    await deleteDatabase(); const fresh = await open(); await fresh.importText(text);
    expect((await open()).library.search('bien sur')).toHaveLength(1);
  });
  it('corrigé, il garde sa carte ; retiré, il l’emporte', async () => {
    const s = await open(); await s.keepWord(word); await s.rate('vocab:moi/mots/m1', 'good'); await s.rate('retour:vocab:moi/mots/m1', 'good');
    await s.keepWord({ ...word, fr: 'évidemment', at: '2027-01-01T00:00:00.000Z' });
    expect(s.save.words).toEqual([{ ...word, fr: 'évidemment' }]); expect(s.save.cards['vocab:moi/mots/m1']!.reps).toBe(1);
    await s.dropWord('m1');
    const again = await open(); expect(again.save.words).toEqual([]); expect(Object.keys(again.save.cards)).toEqual([]); expect(again.library.own).toBeUndefined();
  });
});

describe('suivi de lecture', () => {
  it('survit au redémarrage, à une leçon corrigée, et part dans l’export', async () => {
    const s = await open();
    const gare = s.library.lesson('demo/gare')!;
    await s.read(gare, ['point:tai'], true); await s.read(gare, ['mots'], true); await s.read(gare, ['mots'], false);
    expect(s.isEmpty()).toBe(false);
    await s.importPack(demoRaw());
    const again = await open();
    expect(again.save.read['demo/gare']!.parts).toEqual(['point:tai']);
    const text = await again.exportBackup();
    await deleteDatabase();
    const fresh = await open(); await fresh.importText(text);
    expect((await open()).save.read['demo/gare']!.parts).toEqual(['point:tai']);
  });
  it('une sauvegarde d’avant le suivi s’ouvre sans rien perdre', async () => {
    const s = await open(); await s.rate('vocab:demo/gare/iku', 'good');
    const old: Record<string, unknown> = structuredClone(s.save); delete old.read;
    await s.rawPut('save', old);
    const again = await open();
    expect(again.recovered).toBe(false);
    expect(again.save.read).toEqual({});
    expect(again.save.cards['vocab:demo/gare/iku']!.reps).toBe(1);
  });
});

describe('export puis restauration', () => {
  it('rend tout, même après effacement complet du téléphone', async () => {
    const s = await open();
    const p = demoRaw(); p.id = 'cours'; await s.importPack(p);
    await s.rate('vocab:demo/gare/iku', 'easy');
    const text = await s.exportBackup();
    const before = structuredClone(s.save);
    await deleteDatabase();
    const fresh = await open();
    expect(fresh.isEmpty()).toBe(true);
    await fresh.importText(text);
    const again = await open();
    expect(again.save).toEqual(before);
    expect(again.library.packs.map((x) => x.id).sort()).toEqual(['cours', 'demo']);
  });
  it('un fichier refusé ne modifie rien', async () => {
    const s = await open(); await s.rate('vocab:demo/gare/iku', 'good');
    const before = structuredClone(s.save);
    await expect(s.importText(demoText.slice(0, 500))).rejects.toThrow();
    expect((await open()).save).toEqual(before);
  });
  it('une sauvegarde abîmée est mise de côté, pas écrasée', async () => {
    const s = await open();
    await s.rawPut('save', { version: 1, n: 'importe quoi' });
    const again = await open();
    expect(again.recovered).toBe(true);
    expect(again.isEmpty()).toBe(true);
    expect(await again.rawGet('save-abimee')).toMatchObject({ n: 'importe quoi' });
  });
});
