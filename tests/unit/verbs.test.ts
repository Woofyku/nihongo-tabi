import { describe, expect, it } from 'vitest';
import { conjugate, isException, makesSense, type FormId, type Verb } from '../../src/domain/conjugation';
import { seededRng } from '../../src/domain/exercises';
import { toKana } from '../../src/domain/japanese';
import { SOUND_ROWS, beforeMasu, makeGroupQuiz, makeSoundQuiz, soundRow, twins, type VerbWord, sheetOf } from '../../src/domain/verbs';

const v = (jp: string, group: Verb['group'], fr = 'verbe'): VerbWord => ({ jp, group, fr });
const te = (x: Verb): string => toKana(conjugate(x, 'te').jp);
const EIGHT = ['起[お]きる', '見[み]る', '借[か]りる', 'いる', '降[お]りる', '浴[あ]びる', '着[き]る', 'できる'].map((jp) => v(jp, 'ichidan'));

describe('les 8 exceptions du groupe 2', () => {
  it('se reconnaissent au son い devant ます', () => {
    expect(EIGHT.every(isException)).toBe(true);
    for (const x of [v('食[た]べる', 'ichidan'), v('寝[ね]る', 'ichidan'), v('帰[かえ]る', 'godan'), v('切[き]る', 'godan'), v('する', 'suru'), v('来[く]る', 'kuru')]) expect(isException(x), x.jp).toBe(false);
  });
  it('gardent leur base à toutes les formes, négation comprise', () => {
    const all = (form: FormId) => EIGHT.map((x) => toKana(conjugate(x, form).jp));
    expect(all('te')).toEqual(['おきて', 'みて', 'かりて', 'いて', 'おりて', 'あびて', 'きて', 'できて']);
    expect(all('nai')).toEqual(['おきない', 'みない', 'かりない', 'いない', 'おりない', 'あびない', 'きない', 'できない']);
    for (const x of EIGHT) for (const f of ['te', 'nai', 'ta'] as const) expect(conjugate(x, f).rule).toMatch(/^Exception/);
  });
  it('signale les verbes qui se prononcent pareil mais se conjuguent autrement', () => {
    const oku = v('置[お]く', 'godan', 'poser'), okiru = EIGHT[0]!, kiru = EIGHT[6]!, cut = v('切[き]る', 'godan', 'couper');
    expect(twins(okiru, [oku, okiru, kiru, cut])).toEqual([oku]);
    expect(twins(kiru, [oku, okiru, kiru, cut])).toEqual([]); // きます et きります s’entendent
  });
});

describe('tableau de la forme en て', () => {
  it.each([
    ['吸[す]う', 'い', 'すって'], ['待[ま]つ', 'ち', 'まって'], ['終[お]わる', 'り', 'おわって'], ['休[やす]む', 'み', 'やすんで'], ['呼[よ]ぶ', 'び', 'よんで'], ['死[し]ぬ', 'に', 'しんで'],
    ['貸[か]す', 'し', 'かして'], ['働[はたら]く', 'き', 'はたらいて'], ['急[いそ]ぐ', 'ぎ', 'いそいで'],
  ])('%s', (jp, end, expected) => {
    const x = v(jp, 'godan'), row = soundRow(x, 'te')!;
    expect(beforeMasu(x)).toBe(end);
    expect(row.ends).toContain(end);
    expect(te(x)).toBe(expected);
    expect(expected.endsWith(row.sound + row.tail)).toBe(true);
  });
  it('couvre les neuf sons du groupe 1, sans doublon', () => { expect(SOUND_ROWS.te.flatMap((r) => r.ends).sort()).toEqual([...'いちりみびにしきぎ'].sort()); });
  it('ne range ni le groupe 2 ni le groupe 3 dans les sons', () => { expect(soundRow(EIGHT[0]!, 'te')).toBeUndefined(); expect(soundRow(v('する', 'suru'), 'te')).toBeUndefined(); });
});

describe('exercices', () => {
  const verbs = [...EIGHT, v('行[い]く', 'godan'), v('置[お]く', 'godan'), v('買[か]う', 'godan'), v('泳[およ]ぐ', 'godan'), v('話[はな]す', 'godan'), v('飲[の]む', 'godan'), v('食[た]べる', 'ichidan'), v('する', 'suru'), v('散歩[さんぽ]する', 'suru'), v('来[く]る', 'kuru')];
  it('forme en て : quatre réponses, une seule juste, partant de ます', () => {
    for (const x of verbs) for (let i = 0; i < 6; i++) {
      const q = makeSoundQuiz(x, 'te', seededRng(i));
      expect(q.prompt).toBe(conjugate(x, 'masu').jp);
      expect(q.answer).toBe(conjugate(x, 'te').jp);
      expect(new Set(q.options.map(toKana)).size, x.jp).toBe(4);
      expect(q.options).toContain(q.answer);
    }
  });
  it('propose l’erreur classique', () => {
    const all = (x: VerbWord) => makeSoundQuiz(x, 'te', seededRng(3)).options;
    expect(all(v('行[い]く', 'godan'))).toContain('行[い]いて');
    expect(all(v('起[お]きる', 'ichidan'))).toContain('起[お]いて');
    expect(all(v('飲[の]む', 'godan'))).toContain('飲[の]みて');
  });
  it('groupes : trois réponses toujours dans l’ordre, et l’exception est expliquée', () => {
    const q = makeGroupQuiz(EIGHT[0]!);
    expect(q.options).toEqual(['Groupe 1', 'Groupe 2', 'Groupe 3']);
    expect(q.answer).toBe('Groupe 2'); expect(q.explain).toContain('xception');
    expect(makeGroupQuiz(v('買[か]う', 'godan')).answer).toBe('Groupe 1');
    expect(makeGroupQuiz(v('食[た]べる', 'ichidan')).explain).toContain('べ');
    expect(makeGroupQuiz(v('散歩[さんぽ]する', 'suru')).answer).toBe('Groupe 3');
  });
});

describe('formes des leçons 9 et 10', () => {
  it('en même temps, aller faire, envie', () => {
    const nomu = v('飲[の]む', 'godan');
    expect((['nagara', 'niiku', 'tai', 'takunai'] as const).map((f) => toKana(conjugate(nomu, f).jp))).toEqual(['のみながら', 'のみに いきます', 'のみたいです', 'のみたくないです']);
  });
  it('n’invente pas de phrase absurde', () => {
    expect(makesSense(v('行[い]く', 'godan'), 'niiku')).toBe(false);
    for (const x of [v('できる', 'ichidan'), v('死[し]ぬ', 'godan'), v('疲[つか]れる', 'ichidan')]) for (const f of ['tekudasai', 'tai', 'niiku', 'mashou'] as const) expect(makesSense(x, f), `${x.jp} ${f}`).toBe(false);
    expect(makesSense(v('できる', 'ichidan'), 'te')).toBe(true);
  });
  it('aucune règle n’utilise de lettres pour un son japonais', () => {
    for (const x of [...EIGHT, v('買[か]う', 'godan'), v('する', 'suru'), v('来[く]る', 'kuru')]) for (const f of ['te', 'nai', 'masu', 'tai', 'dictionary'] as const) expect(conjugate(x, f).rule).not.toMatch(/« ?[a-z]{1,3} ?»|\bTE\b/);
  });
});

describe('tableau de la forme en ない', () => {
  const nai = (x: Verb): string => toKana(conjugate(x, 'nai').jp);
  it.each([
    ['聞[き]く', 'き', 'きかない'], ['急[いそ]ぐ', 'ぎ', 'いそがない'], ['貸[か]す', 'し', 'かさない'], ['持[も]つ', 'ち', 'もたない'], ['死[し]ぬ', 'に', 'しなない'],
    ['呼[よ]ぶ', 'び', 'よばない'], ['飲[の]む', 'み', 'のまない'], ['撮[と]る', 'り', 'とらない'], ['吸[す]う', 'い', 'すわない'],
  ])('%s', (jp, end, expected) => {
    const x = v(jp, 'godan'), row = soundRow(x, 'nai')!;
    expect(row.ends).toEqual([end]);
    expect(nai(x)).toBe(expected);
    expect(expected.endsWith(row.sound + row.tail)).toBe(true);
  });
  it('couvre les neuf sons, chacun sur sa ligne', () => { expect(SOUND_ROWS.nai.flatMap((r) => r.ends).sort()).toEqual([...'いちりみびにしきぎ'].sort()); });
  it('quatre réponses, une seule juste, et l’erreur classique est proposée', () => {
    const verbs = [...EIGHT, v('買[か]う', 'godan'), v('行[い]く', 'godan'), v('飲[の]む', 'godan'), v('ある', 'godan'), v('食[た]べる', 'ichidan'), v('寝[ね]る', 'ichidan'), v('する', 'suru'), v('心配[しんぱい]する', 'suru'), v('来[く]る', 'kuru')];
    for (const x of verbs) for (let i = 0; i < 8; i++) {
      const q = makeSoundQuiz(x, 'nai', seededRng(i));
      expect(q.ask).toContain('ない'); expect(q.prompt).toBe(conjugate(x, 'masu').jp); expect(q.answer).toBe(conjugate(x, 'nai').jp);
      expect(new Set(q.options.map(toKana)).size, x.jp).toBe(4); expect(q.options).toContain(q.answer);
    }
    const all = (x: VerbWord) => makeSoundQuiz(x, 'nai', seededRng(5)).options;
    expect(all(v('買[か]う', 'godan'))).toContain('買[か]あない');
    expect(all(v('飲[の]む', 'godan'))).toContain('飲[の]みない');
    expect(all(v('起[お]きる', 'ichidan'))).toContain('起[お]かない');
    expect(all(v('食[た]べる', 'ichidan'))).toContain('食[た]べらない');
    expect(all(v('来[く]る', 'kuru'))).toContain('来[き]ない');
    expect(all(v('ある', 'godan'))).toContain('あらない');
  });
});

describe('verbes de la leçon 12', () => {
  const broken = v('壊[こわ]れる', 'ichidan'), enough = v('足[た]りる', 'ichidan'), worry = v('心配[しんぱい]する', 'suru'), forget = v('忘[わす]れる', 'ichidan');
  it('un état se dit en ています, mais ne se demande pas', () => {
    expect(makesSense(broken, 'teimasu')).toBe(true); expect(makesSense(v('疲[つか]れる', 'ichidan'), 'teimasu')).toBe(true);
    for (const x of [broken, enough]) for (const f of ['tekudasai', 'naidekudasai', 'tai', 'niiku', 'mashou'] as const) expect(makesSense(x, f), `${x.jp} ${f}`).toBe(false);
    expect(makesSense(enough, 'teimasu')).toBe(false); expect(makesSense(enough, 'nai')).toBe(true);
  });
  it('« ne t’inquiète pas », « n’oublie pas », sans « aller oublier »', () => {
    expect(toKana(conjugate(worry, 'naidekudasai').jp)).toBe('しんぱいしないでください');
    for (const x of [worry, forget]) { expect(makesSense(x, 'naidekudasai')).toBe(true); expect(makesSense(x, 'niiku')).toBe(false); }
  });
  it('足ります suit le groupe 2 malgré son り', () => { expect(isException(enough)).toBe(true); expect(toKana(conjugate(enough, 'nai').jp)).toBe('たりない'); });
});

describe('forme du dictionnaire (leçon 13)', () => {
  const dict = (x: Verb): string => toKana(conjugate(x, 'dictionary').jp);
  it.each([
    ['弾[ひ]く', 'き', 'ひく'], ['急[いそ]ぐ', 'ぎ', 'いそぐ'], ['返[かえ]す', 'し', 'かえす'], ['待[ま]つ', 'ち', 'まつ'], ['死[し]ぬ', 'に', 'しぬ'],
    ['遊[あそ]ぶ', 'び', 'あそぶ'], ['休[やす]む', 'み', 'やすむ'], ['作[つく]る', 'り', 'つくる'], ['歌[うた]う', 'い', 'うたう'],
  ])('%s', (jp, end, expected) => {
    const x = v(jp, 'godan'), row = soundRow(x, 'dictionary')!;
    expect(row.ends).toEqual([end]); expect(dict(x)).toBe(expected); expect(expected.endsWith(row.sound + row.tail)).toBe(true);
  });
  it('couvre les neuf sons, chacun sur sa ligne', () => { expect(SOUND_ROWS.dictionary.flatMap((r) => r.ends).sort()).toEqual([...'いちりみびにしきぎ'].sort()); });
  it('quatre réponses, une seule juste, et l’erreur classique est proposée', () => {
    const verbs = [...EIGHT, v('買[か]う', 'godan'), v('返[かえ]す', 'godan'), v('待[ま]つ', 'godan'), v('ある', 'godan'), v('なる', 'godan'), v('食[た]べる', 'ichidan'), v('寝[ね]る', 'ichidan'), v('換[か]える', 'ichidan'), v('する', 'suru'), v('料理[りょうり]する', 'suru'), v('来[く]る', 'kuru')];
    for (const x of verbs) for (let i = 0; i < 8; i++) {
      const q = makeSoundQuiz(x, 'dictionary', seededRng(i));
      expect(q.ask).toContain('dictionnaire'); expect(q.prompt).toBe(conjugate(x, 'masu').jp); expect(q.answer).toBe(x.jp);
      expect(new Set(q.options.map(toKana)).size, x.jp).toBe(4); expect(q.options).toContain(q.answer);
    }
    const all = (x: VerbWord) => makeSoundQuiz(x, 'dictionary', seededRng(5)).options.map(toKana);
    expect(all(v('待[ま]つ', 'godan'))).toContain('まちる');
    expect(all(v('浴[あ]びる', 'ichidan'))).toContain('あぶ');
    expect(all(v('来[く]る', 'kuru'))).toContain('きる');
  });
  it('conseiller : た ou ない, puis ほうが いいです', () => {
    const say = (x: VerbWord) => (['tahouga', 'naihouga'] as const).map((f) => toKana(conjugate(x, f).jp));
    expect(say(v('来[く]る', 'kuru'))).toEqual(['きた ほうが いいです', 'こない ほうが いいです']); expect(say(v('買[か]う', 'godan'))).toEqual(['かった ほうが いいです', 'かわない ほうが いいです']);
    expect(makesSense(v('できる', 'ichidan'), 'tahouga')).toBe(false); expect(makesSense(v('行[い]く', 'godan'), 'naihouga')).toBe(true);
    expect(makesSense(v('いる', 'ichidan'), 'teiru')).toBe(false); expect(makesSense(v('壊[こわ]れる', 'ichidan'), 'teiru')).toBe(true);
  });
  it('avant de, savoir faire, essayer, façon de : même verbe, autre suite', () => {
    const nomu = v('飲[の]む', 'godan');
    expect((['maeni', 'kotoga', 'temimasu', 'kata', 'takoto', 'tari'] as const).map((f) => toKana(conjugate(nomu, f).jp))).toEqual(['のむ まえに', 'のむ ことが できます', 'のんで みます', 'のみかた', 'のんだ ことが あります', 'のんだり']);
    expect(conjugate(nomu, 'maeni').rule).toContain('まえに');
    expect(makesSense(v('ある', 'godan'), 'kotoga')).toBe(false); expect(makesSense(v('死[し]ぬ', 'godan'), 'takoto')).toBe(false); expect(makesSense(v('できる', 'ichidan'), 'takoto')).toBe(true);
  });
});

describe('forme en た', () => {
  it('suit la forme en て, son par son', () => {
    const pairs: [string, string][] = [['飲[の]む', 'のんだ'], ['書[か]く', 'かいた'], ['泳[およ]ぐ', 'およいだ'], ['待[ま]つ', 'まった'], ['話[はな]す', 'はなした'], ['行[い]く', 'いった']];
    for (const [jp, expected] of pairs) { const x = v(jp, 'godan'), row = soundRow(x, 'ta')!; expect(toKana(conjugate(x, 'ta').jp)).toBe(expected); if (jp !== '行[い]く') expect(expected.endsWith(row.sound + row.tail)).toBe(true); }
    for (const x of [v('行[い]く', 'godan'), v('飲[の]む', 'godan'), ...EIGHT, v('する', 'suru'), v('来[く]る', 'kuru')]) for (let i = 0; i < 6; i++) {
      const q = makeSoundQuiz(x, 'ta', seededRng(i)); expect(new Set(q.options.map(toKana)).size, x.jp).toBe(4); expect(q.options).toContain(q.answer); expect(q.options.every((o) => /[ただ]$/.test(o)), q.options.join()).toBe(true);
    }
  });
});

describe('la feuille de classement', () => {
  const v = (jp: string, group: 'godan' | 'ichidan' | 'suru' | 'kuru') => ({ jp, group });
  it('groupe 1 son par son, groupe 2, exceptions, groupe 3 : chaque verbe une seule fois', () => {
    const all = [v('来[く]る', 'kuru'), v('飲[の]む', 'godan'), v('起[お]きる', 'ichidan'), v('書[か]く', 'godan'), v('食[た]べる', 'ichidan'), v('行[い]く', 'godan'), v('する', 'suru'), v('買[か]う', 'godan')];
    const parts = sheetOf(all);
    expect(parts.map((p) => [p.group, p.sound ?? (p.odd ? 'exceptions' : ''), p.verbs.map((x) => x.jp)])).toEqual([
      [1, 'き', ['書[か]く', '行[い]く']], [1, 'み', ['飲[の]む']], [1, 'い', ['買[か]う']], [2, '', ['食[た]べる']], [2, 'exceptions', ['起[お]きる']], [3, '', ['来[く]る', 'する']]]);
    expect(parts.flatMap((p) => p.verbs)).toHaveLength(all.length);
  });
  it('rien à classer, rien à montrer', () => expect(sheetOf([])).toEqual([]));
});
