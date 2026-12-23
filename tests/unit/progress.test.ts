import { describe, expect, it } from 'vitest';
import { Library } from '../../src/domain/library';
import { completeQuest, currentLesson, currentQuest, newSave, openGates, tools } from '../../src/domain/progress';
import { toRomaji } from '../../src/domain/romaji';
import { demoPack } from '../helpers';

const now = new Date('2026-01-05T10:00:00');

describe('progression', () => {
  const lib = new Library([demoPack()]);
  it('ouvre les portes dans l’ordre des quêtes et débloque les outils', () => {
    const save = newSave(now);
    const lesson = currentLesson(lib, save)!;
    expect(currentQuest(lesson, save)?.id).toBe('guichet');
    expect(openGates(lesson, save)).toEqual([]);
    completeQuest(save, lesson, currentQuest(lesson, save)!);
    expect(openGates(lesson, save)).toEqual([1]);
    expect(tools(lib, save).map((g) => g.item.id)).toEqual(['tai']);
    expect(currentQuest(lesson, save)?.id).toBe('ascenseur');
  });
  it('une leçon avec moins de quêtes ne bloque jamais le joueur', () => {
    const p = demoPack(); p.lessons[0]!.quests = p.lessons[0]!.quests.filter((q) => q.slot !== 2);
    const l2 = new Library([p]); const save = newSave(now); const lesson = currentLesson(l2, save)!;
    completeQuest(save, lesson, currentQuest(lesson, save)!);
    expect(openGates(lesson, save)).toEqual([1, 2]);
  });
  it('passe à la leçon suivante quand la première est finie', () => {
    const p2 = demoPack(); p2.id = 'cours'; p2.lessons[0]!.order = 1; p2.lessons[0]!.title = 'Suite';
    const l2 = new Library([p2, demoPack()]); const save = newSave(now);
    const first = currentLesson(l2, save)!;
    expect(first.key).toBe('demo/gare');
    for (const q of first.lesson.quests) completeQuest(save, first, q);
    expect(currentLesson(l2, save)!.key).toBe('cours/gare');
  });
  it('sans leçon, il n’y a pas de quête mais pas de plantage', () => {
    expect(currentLesson(new Library([]), newSave(now))).toBeNull();
  });
});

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
  it('crée une carte par mot, kanji et notion', () => {
    expect(lib.cardIds()).toHaveLength(15 + 4 + 4);
    expect(new Set(lib.cardIds()).size).toBe(23);
  });
});

it('rōmaji : longues, doublées, petits kana', () => {
  expect(['きっぷ', 'しゃしん', 'コーヒー', 'まって', 'マッチ', 'つづく'].map(toRomaji)).toEqual(['kippu', 'shashin', 'kōhī', 'matte', 'matchi', 'tsuzuku']);
});
