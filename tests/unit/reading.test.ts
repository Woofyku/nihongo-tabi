import { describe, expect, it } from 'vitest';
import { Library } from '../../src/domain/library';
import { parseFile, needsBackup, serializeBackup } from '../../src/domain/files';
import { SaveSchema, newSave } from '../../src/domain/progress';
import { finishedCount, mark, nextStep, readingOf, stepsOf, toResume } from '../../src/domain/reading';
import type { Pack } from '../../src/domain/pack';
import { countRaw, demoPack, richRaw, signsRaw } from '../helpers';

const day = (n: number) => new Date(`2026-03-${String(n).padStart(2, '0')}T18:00:00Z`);
const library = () => new Library([demoPack(), richRaw(), signsRaw(), countRaw()] as Pack[]);
const setup = () => { const lib = library(); return { lib, save: newSave(day(1)), at: (k: string) => lib.lesson(k)! }; };

const PLAN = ['point:tai', 'point:tekudasai', 'point:tewaikemasen', 'point:mashita', 'dialogue', 'mots', 'kanji'];
describe('étapes d’une leçon', () => {
  it('ses points un par un, puis seulement ce qui a un contenu', () => {
    const { lib, at } = setup();
    expect(stepsOf(lib, at('demo/gare'))).toEqual(PLAN);
    expect(stepsOf(lib, at('signes/un'))).toEqual(['kanji']);
    expect(stepsOf(lib, at('compte/un'))).toEqual(['point:nai', 'point:naide', 'mots']);
  });
});

describe('suivi de lecture', () => {
  it('rien de lu au départ', () => {
    const { lib, save, at } = setup();
    expect(readingOf(lib, save, at('demo/gare'))).toEqual({ all: PLAN, done: [], next: 'point:tai', finished: false });
  });
  it('coche une étape, une seule fois, et propose la suivante', () => {
    const { lib, save, at } = setup(), gare = at('demo/gare');
    mark(lib, save, gare, ['point:tekudasai'], true, day(2)); mark(lib, save, gare, ['point:tekudasai'], true, day(3));
    const r = readingOf(lib, save, gare);
    expect(r).toMatchObject({ done: ['point:tekudasai'], at: day(2).toISOString() });
    expect(r.next).toBe('point:tewaikemasen'); // la suite de ce qui vient d'être lu, pas le début
    expect(nextStep(r, 'kanji')).toBe('point:tai'); // après la dernière, ce qui reste à lire
  });
  it('la leçon est lue quand toutes ses étapes le sont, à la date de la dernière', () => {
    const { lib, save, at } = setup(), ref = at('compte/un');
    mark(lib, save, ref, ['point:nai', 'point:naide'], true, day(2)); expect(readingOf(lib, save, ref).finished).toBe(false);
    mark(lib, save, ref, ['mots'], true, day(5));
    expect(readingOf(lib, save, ref)).toMatchObject({ finished: true, at: day(5).toISOString() });
    expect(readingOf(lib, save, ref).next).toBeUndefined();
    expect(finishedCount(lib, save)).toBe(1);
  });
  it('annuler retire la coche, et ne laisse rien derrière une leçon redevenue vierge', () => {
    const { lib, save, at } = setup(), gare = at('demo/gare');
    mark(lib, save, gare, ['mots', 'kanji'], true, day(2)); mark(lib, save, gare, ['mots'], false, day(4));
    expect(readingOf(lib, save, gare)).toMatchObject({ done: ['kanji'], at: day(2).toISOString() });
    mark(lib, save, gare, PLAN, false, day(4));
    expect(save.read).toEqual({});
  });
  it('toute la leçon d’un coup garde ce qui était déjà lu, dans l’ordre', () => {
    const { lib, save, at } = setup(), gare = at('demo/gare');
    mark(lib, save, gare, ['mots'], true, day(2)); mark(lib, save, gare, PLAN, true, day(3));
    expect(readingOf(lib, save, gare)).toMatchObject({ finished: true, at: day(3).toISOString() });
    expect(save.read['demo/gare']!.parts).toEqual(['mots', ...PLAN.filter((s) => s !== 'mots')]);
  });
  it('une étape disparue ou ajoutée par une mise à jour du cours ne fausse pas le compte', () => {
    const { lib, save, at } = setup();
    save.read['demo/gare'] = { parts: ['point:ancienne', 'mots'], at: day(2).toISOString() };
    expect(readingOf(lib, save, at('demo/gare'))).toMatchObject({ done: ['mots'], next: 'kanji', finished: false });
  });
});

describe('lecture cochée avant le plan, en quatre parties', () => {
  const old = (key: string, ...parts: string[]) => { const s = setup(); s.save.read[key] = { parts, at: day(2).toISOString() }; return { ...s, r: readingOf(s.lib, s.save, s.at(key)) }; };
  it('la grammaire vaut toutes les règles, l’essentiel vaut le dialogue', () => {
    expect(old('demo/gare', 'grammaire').r).toMatchObject({ done: PLAN.slice(0, 4), next: 'dialogue' });
    expect(old('demo/gare', 'essentiel').r).toMatchObject({ done: ['dialogue'], next: 'mots' });
  });
  it('une leçon finie le reste, et garde sa date', () => {
    expect(old('demo/gare', 'essentiel', 'grammaire', 'mots', 'kanji').r).toMatchObject({ finished: true, at: day(2).toISOString() });
    expect(old('signes/un', 'essentiel', 'kanji').r.finished).toBe(true);
  });
  it('décocher un seul point garde les autres', () => {
    const { lib, save, at } = old('demo/gare', 'grammaire', 'mots');
    mark(lib, save, at('demo/gare'), ['point:tai'], false, day(5));
    expect(save.read['demo/gare']!.parts).toEqual(['point:tekudasai', 'point:tewaikemasen', 'point:mashita', 'mots']);
  });
});

describe('leçon à reprendre', () => {
  it('sans lecture commencée : la dernière leçon', () => {
    const { lib, save } = setup();
    expect(toResume(lib, save)!.key).toBe('compte/un');
  });
  it('la lecture commencée le plus récemment', () => {
    const { lib, save, at } = setup();
    mark(lib, save, at('demo/gare'), ['mots'], true, day(4)); mark(lib, save, at('riche/un'), ['mots'], true, day(3));
    expect(toResume(lib, save)!.key).toBe('demo/gare');
  });
  it('une leçon finie laisse la place à la plus récente qui reste à lire', () => {
    const { lib, save, at } = setup();
    mark(lib, save, at('compte/un'), stepsOf(lib, at('compte/un')), true, day(4));
    expect(toResume(lib, save)!.key).toBe('signes/intro');
  });
  it('tout est lu : la dernière leçon ; aucune leçon : rien', () => {
    const lib = new Library([signsRaw()] as Pack[]), save = newSave(day(1));
    for (const l of lib.lessons) mark(lib, save, l, stepsOf(lib, l), true, day(2));
    expect(toResume(lib, save)!.key).toBe('signes/intro');
    expect(toResume(new Library([]), save)).toBeUndefined();
  });
});

it('une leçon sans rien à cocher n’est jamais lue, et ne retient pas la reprise', () => {
  const pack = signsRaw() as Pack, lib = new Library([{ ...pack, lessons: [...pack.lessons, { ...pack.lessons[0]!, id: 'vide', order: 9, kanji: [] }] }]), save = newSave(day(1));
  expect(readingOf(lib, save, lib.lesson('signes/vide')!)).toEqual({ all: [], done: [], finished: false });
  expect(toResume(lib, save)!.key).toBe('signes/intro');
});

describe('sauvegarde de la lecture', () => {
  it('aller-retour par le fichier d’export', () => {
    const { lib, save, at } = setup(); mark(lib, save, at('demo/gare'), ['mots'], true, day(2));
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
    const { lib, save, at } = setup(); expect(needsBackup(save, day(20))).toBe(false);
    mark(lib, save, at('demo/gare'), ['mots'], true, day(2));
    expect(needsBackup(save, day(20))).toBe(true);
  });
});
