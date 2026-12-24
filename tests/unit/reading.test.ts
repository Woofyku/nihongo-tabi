import { describe, expect, it } from 'vitest';
import { Library } from '../../src/domain/library';
import { parseFile, needsBackup, serializeBackup } from '../../src/domain/files';
import { SaveSchema, newSave } from '../../src/domain/progress';
import { finishedCount, mark, nextSection, readingOf, sectionsOf, toResume } from '../../src/domain/reading';
import type { Pack } from '../../src/domain/pack';
import { countRaw, demoPack, richRaw, signsRaw } from '../helpers';

const day = (n: number) => new Date(`2026-03-${String(n).padStart(2, '0')}T18:00:00Z`);
const library = () => new Library([demoPack(), richRaw(), signsRaw(), countRaw()] as Pack[]);
const setup = () => { const lib = library(); return { lib, save: newSave(day(1)), at: (k: string) => lib.lesson(k)! }; };

describe('parties d’une leçon', () => {
  it('seulement celles qui ont un contenu', () => {
    const { lib, at } = setup();
    expect(sectionsOf(lib, at('demo/gare'))).toEqual(['essentiel', 'grammaire', 'mots', 'kanji']);
    expect(sectionsOf(lib, at('signes/un'))).toEqual(['essentiel', 'kanji']);
    expect(sectionsOf(lib, at('compte/un'))).toEqual(['essentiel', 'grammaire', 'mots']);
  });
});

describe('suivi de lecture', () => {
  it('rien de lu au départ', () => {
    const { lib, save, at } = setup();
    expect(readingOf(lib, save, at('demo/gare'))).toEqual({ all: ['essentiel', 'grammaire', 'mots', 'kanji'], done: [], next: 'essentiel', finished: false });
  });
  it('coche une partie, une seule fois, et propose la suivante', () => {
    const { lib, save, at } = setup();
    mark(save, 'demo/gare', 'grammaire', true, day(2)); mark(save, 'demo/gare', 'grammaire', true, day(3));
    const r = readingOf(lib, save, at('demo/gare'));
    expect(r.done).toEqual(['grammaire']);
    expect(r.next).toBe('mots'); // la suite de ce qui vient d'être lu, pas le début
    expect(nextSection(r, 'kanji')).toBe('essentiel'); // après la dernière, ce qui reste à lire
  });
  it('la leçon est lue quand toutes ses parties le sont, à la date de la dernière', () => {
    const { lib, save, at } = setup();
    mark(save, 'signes/un', 'essentiel', true, day(2)); mark(save, 'signes/un', 'kanji', true, day(5));
    expect(readingOf(lib, save, at('signes/un'))).toMatchObject({ finished: true, at: day(5).toISOString() });
    expect(readingOf(lib, save, at('signes/un')).next).toBeUndefined();
    expect(finishedCount(lib, save)).toBe(1);
  });
  it('annuler retire la coche, et ne laisse rien derrière une leçon redevenue vierge', () => {
    const { lib, save, at } = setup();
    mark(save, 'demo/gare', 'mots', true, day(2)); mark(save, 'demo/gare', 'mots', false, day(2));
    expect(readingOf(lib, save, at('demo/gare')).done).toEqual([]);
    expect(save.read).toEqual({});
  });
  it('une partie disparue ou ajoutée par une mise à jour du cours ne fausse pas le compte', () => {
    const { lib, save, at } = setup();
    mark(save, 'signes/un', 'mots', true, day(2)); mark(save, 'signes/un', 'essentiel', true, day(2));
    expect(readingOf(lib, save, at('signes/un'))).toMatchObject({ done: ['essentiel'], next: 'kanji', finished: false });
  });
});

describe('leçon à reprendre', () => {
  it('sans lecture commencée : la dernière leçon', () => {
    const { lib, save } = setup();
    expect(toResume(lib, save)!.key).toBe('compte/un');
  });
  it('la lecture commencée le plus récemment', () => {
    const { lib, save } = setup();
    mark(save, 'demo/gare', 'essentiel', true, day(4)); mark(save, 'riche/un', 'essentiel', true, day(3));
    expect(toResume(lib, save)!.key).toBe('demo/gare');
  });
  it('une leçon finie laisse la place à la plus récente qui reste à lire', () => {
    const { lib, save } = setup();
    for (const p of ['essentiel', 'grammaire', 'mots'] as const) mark(save, 'compte/un', p, true, day(4));
    expect(toResume(lib, save)!.key).toBe('signes/intro');
  });
  it('tout est lu : la dernière leçon ; aucune leçon : rien', () => {
    const lib = new Library([signsRaw()] as Pack[]), save = newSave(day(1));
    for (const l of lib.lessons) for (const p of sectionsOf(lib, l)) mark(save, l.key, p, true, day(2));
    expect(toResume(lib, save)!.key).toBe('signes/intro');
    expect(toResume(new Library([]), save)).toBeUndefined();
  });
});

describe('sauvegarde de la lecture', () => {
  it('aller-retour par le fichier d’export', () => {
    const save = newSave(day(1)); mark(save, 'demo/gare', 'mots', true, day(2));
    const f = parseFile(serializeBackup(save, [demoPack()], day(3)));
    if (f.kind !== 'backup') throw new Error('mauvais type');
    expect(f.backup.save.read).toEqual({ 'demo/gare': { parts: ['mots'], at: day(2).toISOString() } });
  });
  it('une sauvegarde d’avant le suivi reste valable', () => {
    const old: any = newSave(day(1)); delete old.read;
    expect(SaveSchema.parse(old).read).toEqual({});
  });
  it('refuse une partie inconnue', () => {
    const bad: any = newSave(day(1)); bad.read = { 'demo/gare': { parts: ['bonus'], at: day(2).toISOString() } };
    expect(SaveSchema.safeParse(bad).success).toBe(false);
  });
  it('une lecture, même sans carte révisée, mérite un rappel d’export', () => {
    const save = newSave(day(1)); expect(needsBackup(save, day(20))).toBe(false);
    mark(save, 'demo/gare', 'mots', true, day(2));
    expect(needsBackup(save, day(20))).toBe(true);
  });
});
