import { describe, expect, it } from 'vitest';
import { japaneseVoice, speakable, speakableSign } from '../../src/domain/speech';
import { makeListenKana, makeListenPhrase, makeListenWord, soundPool } from '../../src/domain/listening';
import { toKana } from '../../src/domain/japanese';

const rng = (): number => 0.42;

describe('ce que la voix doit lire', () => {
  it('garde les kanji, qui donnent l’accent naturel, et retire les furigana', () => {
    expect(speakable('飲[の]みます')).toBe('飲みます');
    expect(speakable('学校[がっこう]に 行[い]きます。')).toBe('学校に 行きます。');
  });
  it('préfère la lecture quand un kanji en a plusieurs', () => {
    expect(speakable('四人[よにん]')).toBe('よにん');
    expect(speakable('三本[さんぼん] ください。')).toBe('さんぼん ください。');
    expect(speakable('何[なに]を しますか。')).toBe('なにを しますか。');
    expect(speakable('日本[にほん]の 本[ほん]')).toBe('にほんの 本');
    expect(speakable('明日[あした]は 休[やす]みです。')).toBe('あしたは 休みです。');
    expect(speakable('辛[から]い')).toBe('からい');
    expect(speakable('きっさ店[てん]')).toBe('きっさてん');
    expect(speakable('店[みせ]')).toBe('店');
  });
  it('一か月 : aucun signe ne reste seul, coupé de sa lecture', () => {
    expect(speakable('一[いっ]か月[げつ]')).toBe('いっかげつ');
  });
  it('行った se lit いった, et pas おこなった', () => {
    expect(speakable('京都[きょうと]に 行[い]った ことが あります。')).toBe('京都に いった ことが あります。');
    expect(speakable('行[い]って ください。')).toBe('いって ください。');
    expect(speakable('行[い]きます')).toBe('行きます');
  });
  it('laisse les nombres en chiffres, avec leur classificateur', () => {
    expect(speakable('2時[じ] 10分[ぷん]')).toBe('2時 10分');
    expect(speakable('10歳[じゅっさい]に なります。')).toBe('10歳に なります。');
  });
  it('ne lit ni les signes de présentation, ni les crochets', () => {
    expect(speakable('〜前[まえ]に')).toBe('前に');
    expect(speakable('しずか [な]')).toBe('しずか');
    expect(speakable('いいですか。…はい。')).toBe('いいですか。はい。');
    expect(speakable('食[た]べて → 食[た]べた')).toBe('食べて、食べた');
    expect(speakable('い･な')).toBe('い、な');
  });
  it('un kana seul passe en katakana : は se dirait sinon わ', () => {
    expect(speakableSign('は')).toBe('ハ');
    expect(speakableSign('へ')).toBe('ヘ');
    expect(speakableSign('きゃ')).toBe('キャ');
    expect(speakableSign('ア')).toBe('ア');
    expect(speakableSign('を')).toBe('オ');
  });
});

describe('choisir la voix', () => {
  const v = (lang: string, localService = true, name = lang) => ({ lang, localService, name });
  it('accepte ja-JP, ja_JP (Android) et ja', () => {
    for (const lang of ['ja-JP', 'ja_JP', 'ja', 'JA-jp']) expect(japaneseVoice([v('fr-FR'), v(lang)])?.lang).toBe(lang);
  });
  it('préfère une voix installée sur le téléphone : elle marche hors ligne', () => {
    expect(japaneseVoice([v('ja-JP', false, 'réseau'), v('ja-JP', true, 'locale')])?.name).toBe('locale');
    expect(japaneseVoice([v('ja-JP', false, 'réseau')])?.name).toBe('réseau');
  });
  it('ne confond pas avec une autre langue', () => {
    expect(japaneseVoice([v('jam-JM'), v('fr-FR')])).toBeUndefined();
    expect(japaneseVoice([])).toBeUndefined();
  });
});

describe('questions d’écoute', () => {
  const pool = [['病院[びょういん]', 'hôpital'], ['美容院[びよういん]', 'coiffeur'], ['学校[がっこう]', 'école'], ['高校[こうこう]', 'lycée'], ['切手[きって]', 'timbre'], ['来[き]て', 'viens'], ['箸[はし]', 'baguettes'], ['橋[はし]', 'pont'], ['水[みず]', 'eau'], ['耳[みみ]', 'oreille']].map(([jp, fr]) => ({ jp: jp!, fr: fr! }));
  const word = (fr: string) => pool.find((w) => w.fr === fr)!;

  it('un son, quatre signes, jamais deux qui se prononcent pareil', () => {
    for (const k of soundPool()) {
      const c = makeListenKana(k, rng);
      expect(c.say).toBe(speakableSign(k));
      expect(c.options).toContain(k);
      expect(new Set(c.options).size).toBe(4);
      expect(c.options.filter((o) => 'をぢづ'.includes(o))).toEqual([]);
      expect(c.answer).toBe(k);
      expect(c.ask + c.prompt).not.toContain(k);
    }
  });
  it('les pièges sont des sons voisins : か et が, し et ち', () => {
    expect(makeListenKana('か', rng).options).toContain('が');
    expect(makeListenKana('し', rng).options).toContain('ち');
    expect(makeListenKana('つ', rng).options).toContain('す');
  });
  it('écrire ce que l’on entend : les mots proches d’abord, en kana', () => {
    const c = makeListenWord(word('hôpital'), pool, 'kana', rng);
    expect(c.answer).toBe('びょういん');
    expect(c.options).toContain('びよういん');
    expect(c.options.every((o) => o === toKana(o))).toBe(true);
    expect(c.explain).toContain('病院');
  });
  it('le sens d’un mot entendu : jamais un homonyme parmi les pièges', () => {
    const c = makeListenWord(word('pont'), pool, 'fr', rng);
    expect(c.answer).toBe('pont');
    expect(c.options).not.toContain('baguettes');
    expect(c.options).toHaveLength(4);
    expect(c.say).toBe('橋');
  });
  it('une phrase entendue, sa traduction parmi quatre', () => {
    const all = [['行[い]きます。', 'J’y vais.'], ['来[き]ます。', 'Il vient.'], ['帰[かえ]ります。', 'Je rentre.'], ['食[た]べます。', 'Je mange.'], ['読[よ]みます。', 'Je lis.']].map(([jp, fr]) => ({ jp: jp!, fr: fr! }));
    const c = makeListenPhrase(all[1]!, all, rng);
    expect(c.answer).toBe('Il vient.');
    expect(c.options).toHaveLength(4);
    expect(c.say).toBe('来ます。');
    expect(c.explain).toContain('来[き]ます。');
  });
});
