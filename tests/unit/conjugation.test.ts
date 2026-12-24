import { describe, expect, it } from 'vitest';
import { FAMILIES, FORMS, FORM_IDS, conjugate, identifyForm, type FormId, type Verb } from '../../src/domain/conjugation';
import { toKana, toSurface } from '../../src/domain/japanese';

const v = (jp: string, group: Verb['group']): Verb => ({ jp, group });
const kana = (verb: Verb, form: FormId) => toKana(conjugate(verb, form).jp);

describe('groupe 1 (godan)', () => {
  // [verbe, polie, négation, forme en TE, passé]
  it.each([
    ['買[か]う', 'かいます', 'かわない', 'かって', 'かった'],
    ['待[ま]つ', 'まちます', 'またない', 'まって', 'まった'],
    ['帰[かえ]る', 'かえります', 'かえらない', 'かえって', 'かえった'],
    ['飲[の]む', 'のみます', 'のまない', 'のんで', 'のんだ'],
    ['遊[あそ]ぶ', 'あそびます', 'あそばない', 'あそんで', 'あそんだ'],
    ['死[し]ぬ', 'しにます', 'しなない', 'しんで', 'しんだ'],
    ['書[か]く', 'かきます', 'かかない', 'かいて', 'かいた'],
    ['泳[およ]ぐ', 'およぎます', 'およがない', 'およいで', 'およいだ'],
    ['話[はな]す', 'はなします', 'はなさない', 'はなして', 'はなした'],
  ])('%s', (jp, masu, nai, te, ta) => {
    const verb = v(jp, 'godan');
    expect([kana(verb, 'masu'), kana(verb, 'nai'), kana(verb, 'te'), kana(verb, 'ta')]).toEqual([masu, nai, te, ta]);
  });
});

describe('groupe 2 (ichidan)', () => {
  it.each([
    ['食[た]べる', 'たべます', 'たべない', 'たべて', 'たべた'],
    ['見[み]る', 'みます', 'みない', 'みて', 'みた'],
  ])('%s', (jp, masu, nai, te, ta) => {
    const verb = v(jp, 'ichidan');
    expect([kana(verb, 'masu'), kana(verb, 'nai'), kana(verb, 'te'), kana(verb, 'ta')]).toEqual([masu, nai, te, ta]);
  });
});

describe('exceptions', () => {
  it('する et ses composés', () => {
    expect(kana(v('する', 'suru'), 'masu')).toBe('します');
    expect(kana(v('勉強[べんきょう]する', 'suru'), 'te')).toBe('べんきょうして');
    expect(toSurface(conjugate(v('勉強[べんきょう]する', 'suru'), 'tai').jp)).toBe('勉強したいです');
  });
  it('来る change de lecture', () => {
    const kuru = v('来[く]る', 'kuru');
    expect(kana(kuru, 'dictionary')).toBe('くる');
    expect(kana(kuru, 'masu')).toBe('きます');
    expect(kana(kuru, 'nai')).toBe('こない');
    expect(kana(kuru, 'te')).toBe('きて');
    expect(toSurface(conjugate(kuru, 'nai').jp)).toBe('来ない');
  });
  it('来る écrit en kana ou composé', () => {
    expect(kana(v('くる', 'kuru'), 'nai')).toBe('こない');
    expect(kana(v('持[も]って来[く]る', 'kuru'), 'ta')).toBe('もってきた');
  });
  it('行く fait 行って et non 行いて', () => {
    expect(kana(v('行[い]く', 'godan'), 'te')).toBe('いって');
    expect(kana(v('行[い]く', 'godan'), 'ta')).toBe('いった');
    expect(kana(v('行[い]く', 'godan'), 'nai')).toBe('いかない');
    expect(kana(v('歩[ある]く', 'godan'), 'te')).toBe('あるいて');
  });
  it('ある fait ない', () => {
    expect(kana(v('ある', 'godan'), 'nai')).toBe('ない');
    expect(kana(v('ある', 'godan'), 'nakatta')).toBe('なかった');
    expect(kana(v('ある', 'godan'), 'ta')).toBe('あった');
  });
  it('くださる et いらっしゃる font い devant ます', () => {
    expect(kana(v('いらっしゃる', 'godan'), 'masu')).toBe('いらっしゃいます');
    expect(kana(v('くださる', 'godan'), 'masu')).toBe('くださいます');
  });
});

describe('toutes les formes', () => {
  it('飲む : table complète', () => {
    const nomu = v('飲[の]む', 'godan');
    const table = Object.fromEntries(FORM_IDS.map((f) => [f, kana(nomu, f)]));
    expect(table).toEqual({
      nagara: 'のみながら', niiku: 'のみに いきます',
      temimasu: 'のんで みます', kata: 'のみかた', maeni: 'のむ まえに', kotoga: 'のむ ことが できます', takoto: 'のんだ ことが あります', tari: 'のんだり',
      tahouga: 'のんだ ほうが いいです', naihouga: 'のまない ほうが いいです', teiru: 'のんで いる',
      dictionary: 'のむ', masu: 'のみます', masen: 'のみません', mashita: 'のみました',
      masendeshita: 'のみませんでした', mashou: 'のみましょう', nai: 'のまない', ta: 'のんだ', nakatta: 'のまなかった',
      te: 'のんで', tekudasai: 'のんでください', teimasu: 'のんでいます', temoii: 'のんでもいいです',
      tewaikemasen: 'のんではいけません', naidekudasai: 'のまないでください', tai: 'のみたいです', takunai: 'のみたくないです',
    });
  });
  it('base + terminaison redonne toujours la forme, avec une règle expliquée', () => {
    for (const verb of [v('飲[の]む', 'godan'), v('食[た]べる', 'ichidan'), v('来[く]る', 'kuru'), v('する', 'suru')]) {
      for (const f of FORM_IDS) {
        const c = conjugate(verb, f);
        expect(c.stem + c.ending).toBe(c.jp);
        expect(c.rule.length).toBeGreaterThan(10);
        expect(FORMS[f].label).toBeTruthy();
      }
    }
  });
  it('chaque forme appartient à une seule famille', () => {
    expect(FAMILIES.flatMap((f) => f.forms).sort()).toEqual([...FORM_IDS].sort());
  });
  it('reconnaît une forme pour expliquer une erreur', () => {
    const nomu = v('飲[の]む', 'godan');
    expect(identifyForm(nomu, '飲んだ')).toBe('ta');
    expect(identifyForm(nomu, '飲みで')).toBeNull();
  });
  it('refuse un verbe incohérent avec son groupe', () => {
    expect(() => conjugate(v('水[みず]', 'godan'), 'te')).toThrow();
    expect(() => conjugate(v('飲[の]む', 'ichidan'), 'te')).toThrow();
    expect(() => conjugate(v('飲[の]む', 'suru'), 'te')).toThrow();
  });
});
