import { describe, expect, it } from 'vitest';
import { FileError, needsBackup, parseFile, serializeBackup } from '../../src/domain/files';
import { completeQuest, currentLesson, newSave } from '../../src/domain/progress';
import { Library } from '../../src/domain/library';
import { newCard } from '../../src/domain/srs';
import { demoPack } from '../helpers';

const now = new Date('2026-01-05T10:00:00');

describe('export de la sauvegarde', () => {
  it('aller-retour sans aucune perte, cours compris', () => {
    const save = newSave(now); const lib = new Library([demoPack()]);
    const l = currentLesson(lib, save)!;
    completeQuest(save, l, l.lesson.quests[0]!);
    save.cards['vocab:demo/gare/iku'] = newCard('2026-01-05');
    const f = parseFile(serializeBackup(save, [demoPack()], now));
    if (f.kind !== 'backup') throw new Error('mauvais type');
    expect(f.backup.save).toEqual(save);
    expect(f.backup.packs).toEqual([demoPack()]);
  });
  it('refuse une sauvegarde tronquée ou incohérente', () => {
    const text = serializeBackup(newSave(now), [], now);
    expect(() => parseFile(text.slice(0, -20))).toThrow(FileError);
    const bad = JSON.parse(text); bad.save.cards.x = { due: 'demain', interval: -1, ease: 1, reps: 0, lapses: 0 };
    expect(() => parseFile(JSON.stringify(bad))).toThrow(FileError);
  });
  it('rappelle d’exporter après 7 jours, mais seulement s’il y a quelque chose à perdre', () => {
    const save = newSave(now);
    const later = (d: number) => new Date(now.getTime() + d * 864e5);
    expect(needsBackup(save, later(30))).toBe(false);
    save.done.push('demo/gare/guichet');
    expect(needsBackup(save, later(6))).toBe(false);
    expect(needsBackup(save, later(8))).toBe(true);
    save.lastExport = later(8).toISOString();
    expect(needsBackup(save, later(9))).toBe(false);
  });
});
