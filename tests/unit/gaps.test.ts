import { describe, expect, it } from 'vitest';
import { needsBackup, parseFile, serializeBackup } from '../../src/domain/files';
import { KEPT, cardNotion, record } from '../../src/domain/answers';
import { isWeak, lessonToReview, notionName, notionPage, notions, weakest } from '../../src/domain/gaps';
import { Library } from '../../src/domain/library';
import type { Pack } from '../../src/domain/pack';
import { SaveSchema, newSave } from '../../src/domain/progress';
import { countRaw, demoPack, dureesRaw, richRaw } from '../helpers';

const day = new Date('2026-03-02T18:00:00Z');
const lib = new Library([demoPack(), richRaw(), countRaw()] as Pack[]);
const play = (results: Record<string, string>) => { const save = newSave(day); for (const [k, log] of Object.entries(results)) for (const c of log) record(save, k, c === '1', undefined, day); return save; };

describe('retenir les réponses', () => {
  it('garde les dernières seulement, et ce qui a été manqué', () => {
    const save = newSave(day);
    for (let i = 0; i < 20; i++) record(save, 'forme/te', i > 9, `vocab:a/b/v${i}`, day);
    expect(save.answers['forme/te']!.log).toBe('001111111111'); expect(save.answers['forme/te']!.log).toHaveLength(KEPT); expect(save.answers['forme/te']!.missed).toHaveLength(8);
    record(save, 'forme/te', true, 'vocab:a/b/v9', day); expect(save.answers['forme/te']!.missed).not.toContain('vocab:a/b/v9');
    expect(SaveSchema.parse(save).answers).toEqual(save.answers);
  });
  it('une ancienne sauvegarde, sans réponses, reste valable ; la nouvelle voyage avec l’export', () => {
    const old: Partial<ReturnType<typeof newSave>> = newSave(day); delete old.answers; expect(SaveSchema.parse(old).answers).toEqual({});
    const save = play({ 'particule/に': '010' }); expect(needsBackup(save, new Date('2026-04-01'))).toBe(true);
    const back = parseFile(serializeBackup(save, [demoPack()], day)); expect(back.kind === 'backup' && back.backup.save.answers['particule/に']!.log).toBe('010');
    for (const bad of [{ 'a b': { log: '1', missed: [], at: day.toISOString() } }, { a: { log: '12', missed: [], at: day.toISOString() } }, { a: { log: '1', missed: ['<b>'], at: day.toISOString() } }]) expect(SaveSchema.safeParse({ ...save, answers: bad }).success).toBe(false);
  });
});

describe('points à retravailler', () => {
  it('du plus fragile au moins fragile, sans conclure trop vite', () => {
    const save = play({ 'forme/te': '0001', 'forme/nai': '00', heure: '1111101111', 'particule/に': '0110', nombres: '0000000000' });
    expect(weakest(lib, save).map((n) => n.key)).toEqual(['nombres', 'forme/te', 'particule/に']); expect(notions(lib, save)).toHaveLength(5);
  });
  it('disparaît quand on réussit à nouveau', () => {
    const save = play({ 'forme/te': '00000' }); expect(weakest(lib, save)).toHaveLength(1);
    for (let i = 0; i < KEPT; i++) record(save, 'forme/te', true, undefined, day);
    expect(weakest(lib, save)).toHaveLength(0); expect(isWeak({ right: 4, total: 5 })).toBe(false);
  });
  it('chaque notion a un nom et une page où la relire', () => {
    const at = (k: string) => [notionName(lib, k), notionPage(lib, k).href];
    expect(at('mots/riche/un')).toEqual(['Les mots, leçon 1', '#cours/riche/un/mots']);
    expect(at('regle/compte/un/nai')).toEqual(['〜ない : ne pas faire', '#cours/compte/un/grammaire/nai']);
    expect(at('forme/nai')).toEqual(['La forme en ない', '#formes/nai']); expect(at('forme/dictionary')).toEqual(['La forme du dictionnaire', '#formes/dictionnaire']);
    expect(at('forme/naidekudasai')[1]).toBe('#cours/compte/un/grammaire/naide'); expect(at('sens/te-imasu')).toEqual(['Le sens de て います', '#formes/te-imasu']);
    expect(at('compter/compte/un/hon')).toEqual(['Compter avec 〜本[ほん]', '#compter/compte/un/hon']); expect(at('particule/が')[0]).toBe('La particule が'); expect(at('kanji/ecriture')).toEqual(['Kanji : les écrire', '#kanji']);
  });
  it('durées et formes d’adjectif : un nom, et la règle quand une leçon l’enseigne', () => {
    const taught = new Library([dureesRaw()] as Pack[]), at = (l: Library, k: string) => [notionName(l, k), notionPage(l, k).href];
    expect(at(taught, 'adjectifs/passe')).toEqual(['Les adjectifs au passé', '#cours/durees/deux/grammaire/passe']); expect(at(taught, 'adjectifs/air')[1]).toBe('#cours/durees/deux/grammaire/air');
    expect(at(lib, 'adjectifs/passe')[1]).toBe('#adjectifs'); expect(at(taught, 'adjectifs/devenir')).toEqual(['« Devenir » avec un adjectif', '#adjectifs']);
    expect(at(lib, 'durees')).toEqual(['Compter une durée', '#calendrier']); expect(at(taught, 'sens/nom')).toEqual(['Verbe devant un nom', '#formes/nom']);
  });
  it('une carte de révision compte pour sa notion', () => {
    expect(['vocab:riche/un/a', 'grammar:compte/un/nai', 'counter:compte/un/hon', 'kanji:demo/gare/k1'].map(cardNotion)).toEqual(['mots/riche/un', 'regle/compte/un/nai', 'compter/compte/un/hon', 'kanji/lecture']);
  });
  it('propose la leçon qui réunit le plus de notions fragiles', () => {
    expect(lessonToReview(lib, play({ 'mots/riche/un': '000' }))).toBeNull(); // une seule notion ne suffit pas
    const found = lessonToReview(lib, play({ 'mots/riche/un': '000', 'regle/compte/un/nai': '000', 'mots/compte/un': '001', 'kana/hiragana': '000' }));
    expect(found!.lesson.key).toBe('compte/un'); expect(found!.count).toBe(2);
  });
  it('ignore une leçon retirée', () => { const save = play({ 'mots/ailleurs/un': '0000', 'regle/demo/gare/rien': '0000', 'compter/ailleurs/un/hon': '000' }); expect(notions(lib, save)).toEqual([]); });
});
