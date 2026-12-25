import { describe, expect, it } from 'vitest';
import { Library } from '../../src/domain/library';
import { SaveSchema, newSave, type Word } from '../../src/domain/progress';
import { needsBackup, parseFile, serializeBackup } from '../../src/domain/files';
import { cardNotion } from '../../src/domain/answers';
import { toRomaji } from '../../src/domain/romaji';
import { WordError, fromRomaji, makeWord, withReading } from '../../src/domain/words';
import { demoPack } from '../helpers';

const at = new Date('2026-03-02T10:00:00Z');
const word = (id: string, jp: string, fr: string): Word => ({ id, jp, fr, at: at.toISOString() });

describe('écrire un mot sans clavier japonais', () => {
  it('le rōmaji devient des hiragana', () => {
    const all: [string, string][] = [['mochiron', 'もちろん'], ['konnichiha', 'こんにちは'], ['kitte', 'きって'], ['matcha', 'まっちゃ'], ['shashin', 'しゃしん'], ['sya', 'しゃ'], ['tukue', 'つくえ'], ['hon wo yomimasu', 'ほん を よみます'], ['kon’ya', 'こんや'], ['kon\'ya', 'こんや'], ['konya', 'こにゃ'], ['Densha', 'でんしゃ'], ['zyuu', 'じゅう'], ['pa-ti-', 'ぱーちー']];
    for (const [latin, kana] of all) expect(fromRomaji(latin), latin).toBe(kana);
  });
  it('fait l’aller-retour avec la recherche', () => { for (const k of ['きょう', 'がっこう', 'りょこう', 'ざっし', 'ひゃく', 'ぴんぽん']) expect(fromRomaji(toRomaji(k))).toBe(k); });
  it('un mot français ou déjà japonais n’est pas touché', () => { for (const s of ['bonjour', 'もちろん', '写真', 'x', '']) expect(fromRomaji(s)).toBe(s); });
});

describe('la lecture se pose sur les kanji', () => {
  it('chaque suite de kanji reçoit la sienne', () => {
    expect(withReading('食べ物', 'たべもの')).toBe('食[た]べ物[もの]');
    expect(withReading('写真', 'しゃしん')).toBe('写真[しゃしん]');
    expect(withReading('お金を 払います', 'おかねを はらいます')).toBe('お金[かね]を 払[はら]います');
    expect(withReading('窓を開ける', 'まどをあける')).toBe('窓[まど]を開[あ]ける');
    expect(withReading('ビール工場', 'びーるこうじょう')).toBe('ビール工場[こうじょう]');
  });
  it('sans kanji, rien à poser', () => expect(withReading('もちろん', '')).toBe('もちろん'));
  it('refuse une lecture qui ne correspond pas', () => { expect(withReading('食べ物', 'のみもの')).toBeNull(); expect(withReading('食べ物', 'たべ')).toBeNull(); expect(withReading('写真', '')).toBeNull(); expect(withReading('写真', 'photo')).toBeNull(); });
});

describe('un mot à soi', () => {
  it('se fabrique depuis ce que l’on tape', () => {
    expect(makeWord({ jp: ' mochiron ', reading: '', fr: ' bien sûr ' }, 'm1', at)).toEqual(word('m1', 'もちろん', 'bien sûr'));
    expect(makeWord({ jp: '写真', reading: 'shashin', fr: 'photo' }, 'm1', at).jp).toBe('写真[しゃしん]');
  });
  it('dit ce qui manque', () => {
    const fail = (jp: string, reading: string, fr: string) => { try { makeWord({ jp, reading, fr }, 'm1', at); return ''; } catch (e) { return e instanceof WordError ? `${e.field} : ${e.message}` : 'autre'; } };
    expect(fail('', '', 'x')).toMatch(/^jp/); expect(fail('bonjour', '', 'x')).toMatch(/^jp/); expect(fail('写真', '', 'photo')).toMatch(/^reading/); expect(fail('もち', '', ' ')).toMatch(/^fr/);
    expect(fail('もち\u202e', '', 'x')).toMatch(/^jp/); expect(fail('も'.repeat(200), '', 'x')).toMatch(/^jp/);
  });
});

describe('dans la bibliothèque', () => {
  const lib = new Library([demoPack()], [word('m1', 'もちろん', 'bien sûr'), word('m2', '写真機[しゃしんき]', 'appareil photo')]);
  it('se cherche en japonais, en rōmaji et en français', () => { for (const q of ['もちろん', 'mochiron', 'bien sur']) expect(lib.search(q)[0]?.key, q).toBe('vocab:moi/mots/m1'); });
  it('n’ajoute pas de leçon, mais passe en premier dans les cartes', () => {
    expect(lib.lessons).toHaveLength(1); expect(lib.lesson('moi/mots')).toBeUndefined();
    expect(lib.own?.lesson.vocab).toHaveLength(2); expect(lib.source('moi/mots')).toBe(lib.own); expect(lib.source('demo/gare')).toBe(lib.lessons[0]);
    expect(lib.cardIds().slice(0, 2)).toEqual(['vocab:moi/mots/m1', 'vocab:moi/mots/m2']);
    expect(cardNotion('vocab:moi/mots/m1')).toBe('mots/moi/mots');
  });
  it('sans mot à soi, rien ne change', () => expect(new Library([demoPack()]).own).toBeUndefined());
});

describe('dans la sauvegarde', () => {
  it('fait l’aller-retour, et mérite un rappel d’export', () => {
    const save = newSave(at); expect(needsBackup(save, new Date('2026-04-02T10:00:00Z'))).toBe(false);
    save.words = [word('m1', 'もちろん', 'bien sûr')];
    expect(needsBackup(save, new Date('2026-04-02T10:00:00Z'))).toBe(true);
    const f = parseFile(serializeBackup(save, [], at)); if (f.kind !== 'backup') throw new Error();
    expect(f.backup.save.words).toEqual(save.words);
  });
  it('une ancienne sauvegarde n’en a pas ; un mot abîmé est refusé', () => {
    const old: any = newSave(at); delete old.words; expect(SaveSchema.parse(old).words).toEqual([]);
    for (const bad of [{ ...word('m1', 'も', 'x'), extra: 1 }, word('../x', 'も', 'x'), word('m1', '', 'x'), word('m1', 'も\u200b', 'x')]) expect(SaveSchema.safeParse({ ...newSave(at), words: [bad] }).success).toBe(false);
    expect(SaveSchema.safeParse({ ...newSave(at), words: [word('m1', 'も', 'x'), word('m1', 'か', 'y')] }).success).toBe(false);
  });
});
