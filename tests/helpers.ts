import { readFileSync } from 'node:fs';
import type { Pack } from '../src/domain/pack';

export const demoText = readFileSync(new URL('../content/demo.tabi.json', import.meta.url), 'utf8');
export const demoRaw = (): any => JSON.parse(demoText);
export const demoPack = (): Pack => demoRaw() as Pack;
/** La leçon d'essai sans son résumé, dont les liens visent ses propres règles : base des leçons inventées. */
const bareRaw = (): any => { const p = demoRaw(); delete p.lessons[0].goals; return p; };
/** Leçon de test avec des adjectifs, des parties du corps et une échelle (contenu inventé). */
export const traitsRaw = (): any => {
  const p = bareRaw(); p.id = 'traits'; p.title = 'Lot traits';
  const pair = (a: string[], b: string[], theme: string) => [a, b].map(([id, jp, fr, adj, about], i) => ({ id, jp, fr, adj, scene: id, theme, ...(about ? { about } : {}), ...(i ? {} : { opposite: b[0] }) }));
  Object.assign(p.lessons[0], {
    id: 'un', order: 2, title: 'Décrire en い', emblem: '大', grammar: [], kanji: [], sentences: [],
    scales: richRaw().lessons[0].scales,
    vocab: [
      ...pair(['ookii', '大[おお]きい', 'grand', 'i'], ['chiisai', '小[ちい]さい', 'petit', 'i'], 'Taille'), ...pair(['takai', '高[たか]い', 'cher', 'i', 'prix'], ['yasui', '安[やす]い', 'bon marché', 'i'], 'Prix'),
      ...pair(['samui', '寒[さむ]い', 'froid', 'i'], ['atsui', '暑[あつ]い', 'chaud', 'i'], 'Temps'), ...pair(['ii', 'いい', 'bon', 'i'], ['warui', '悪[わる]い', 'mauvais', 'i'], 'Valeur'),
      ...pair(['shizuka', '静[しず]か', 'calme', 'na'], ['nigiyaka', 'にぎやか', 'animé', 'na'], 'Lieux'), { id: 'yuumei', jp: '有名[ゆうめい]', fr: 'célèbre', adj: 'na', scene: 'yuumei', theme: 'Lieux' },
      ...[['te', '手[て]', 'main'], ['senaka', '背中[せなか]', 'dos'], ['hiza', 'ひざ', 'genou'], ['me', '目[め]', 'œil'], ['mimi', '耳[みみ]', 'oreille']].map(([id, jp, fr]) => ({ id, jp, fr, part: id, theme: 'Corps' })),
    ],
  });
  return p;
};
/** Leçon de test avec toutes les rubriques facultatives (contenu inventé). */
export const richRaw = (): any => {
  const p = bareRaw(); p.id = 'riche'; p.title = 'Lot riche';
  const l = p.lessons[0];
  const hon = ['いっぽん', 'にほん', 'さんぼん', 'よんほん', 'ごほん', 'ろっぽん', 'ななほん', 'はっぽん', 'きゅうほん', 'じゅっぽん'];
  Object.assign(l, {
    numbers: 100,
    quiz: [{ id: 'q1', ask: 'Où est la balle ?', prompt: 'ボールは つくえの ＿＿に あります。', answer: 'うえ', wrong: ['した', 'いす'], explain: 'うえ : dessus.', scene: 'ue' }],
    scales: [{ id: 'degre', title: 'Le degré', jp: '程度[ていど]', start: 'これは', note: 'あまり demande la négation.', rows: [
      { word: 'とても', end: 'おおきいです。', fr: 'C’est très grand.' }, { end: 'おおきいです。', fr: 'C’est grand.' }, { word: 'すこし', end: 'おおきいです。', fr: 'C’est un peu grand.' },
      { word: 'あまり', end: 'おおきくないです。', fr: 'Ce n’est pas très grand.' }, { word: 'ぜんぜん', end: 'おおきくないです。', fr: 'Ce n’est pas grand du tout.' }] }],
    counters: [{
      id: 'hon', jp: '〜本[ほん]', fr: 'objets longs et fins', ask: '何本[なんぼん]',
      forms: hon.map((k, i) => ({ n: String(i + 1), jp: `${'一二三四五六七八九十'[i]}本[${k}]`, ...(i === 7 ? { also: ['はちほん'] } : {}) })),
      examples: [{ jp: 'ペンが 三本[さんぼん] あります。', fr: 'Il y a trois stylos.' }],
    }],
    id: 'un', order: 1, title: 'Au marché', emblem: '市', kana: true,
    dialogue: [
      { who: 'みせ', jp: 'こんにちは。', fr: 'Bonjour.' }, { who: 'アナ', jp: 'これは りんごですか。', fr: 'C’est une pomme ?' },
      { who: 'みせ', jp: 'はい、りんごです。', fr: 'Oui, c’est une pomme.' },
    ],
    tables: [{ title: 'Long ou court', intro: 'La durée change le mot.', head: ['Court', 'Long'], rows: [[{ jp: 'ビル', fr: 'immeuble' }, { jp: 'ビール', fr: 'bière' }]] }],
    vocab: [
      { id: 'ringo', jp: 'りんご', fr: 'pomme', theme: 'Fruits', scene: 'ue' }, { id: 'momo', jp: 'もも', fr: 'pêche', theme: 'Fruits' },
      { id: 'nashi', jp: 'なし', fr: 'poire', theme: 'Fruits' }, { id: 'kaki', jp: 'かき', fr: 'kaki', theme: 'Fruits' },
      { id: 'hai', jp: 'はい', fr: 'oui', theme: 'Répondre' }, { id: 'ee', jp: 'ええ', fr: 'oui (plus doux)', theme: 'Répondre' },
      { id: 'biru', jp: 'ビル', fr: 'immeuble', theme: 'Répondre', card: false },
    ],
  });
  return p;
};
/** Leçon de test : forme en て, exceptions du groupe 2, dessins de verbes et horloge (contenu inventé). */
export const gestesRaw = (): any => {
  const p = bareRaw(); p.id = 'gestes'; p.title = 'Lot gestes';
  const verbs = [['okiru', '起[お]きる', 'se lever', 'ichidan'], ['oku', '置[お]く', 'poser', 'godan'], ['kariru', '借[か]りる', 'emprunter', 'ichidan'], ['kasu', '貸[か]す', 'prêter', 'godan'], ['oyogu', '泳[およ]ぐ', 'nager', 'godan'],
    ['asobu', '遊[あそ]ぶ', 's’amuser', 'godan'], ['neru', '寝[ね]る', 'se coucher', 'ichidan'], ['iku', '行[い]く', 'aller', 'godan'], ['souji', '掃除[そうじ]する', 'faire le ménage', 'suru']];
  Object.assign(p.lessons[0], {
    id: 'un', order: 3, title: 'Enchaîner en て', emblem: 'て', clock: true, kanji: [], sentences: [],
    grammar: [{ id: 'te', title: '〜て : puis', summary: 'On enchaîne.', form: 'te', examples: [{ jp: '泳[およ]いで、寝[ね]ます。', fr: 'Je nage, puis je me couche.' }] }],
    vocab: verbs.map(([id, jp, fr, group]) => ({ id, jp, fr, group, polite: true, scene: id, theme: 'Gestes', ...(id === 'oyogu' ? { phrase: 'プールで 泳[およ]ぎます' } : {}) })),
  });
  return p;
};
/** Deux leçons de test pour les fiches de kanji : la seconde reprend ceux de la première (contenu inventé). */
export const signsRaw = (): any => {
  const p = bareRaw(); p.id = 'signes'; p.title = 'Lot signes';
  const kanji = (char: string, fr: string, on: string[], kun: string[], words: [string, string][], strokes: string[]) => ({ id: `k${char.codePointAt(0)!.toString(16)}`, char, fr, on, kun, words: words.map(([jp, f]) => ({ jp, fr: f })), strokes });
  const base = { ...p.lessons[0], vocab: [], grammar: [], sentences: [], points: ['Un trait se trace de gauche à droite.'] };
  p.lessons = [
    { ...base, id: 'un', order: 4, title: 'Premiers signes', emblem: '日', kanji: [
      kanji('日', 'soleil, jour', ['ニチ', 'ジツ'], ['ひ', 'か'], [['日[ひ]', 'jour'], ['日曜日[にちようび]', 'dimanche']], ['M30,20v70', 'M30,20h50v70', 'M30,55h50', 'M30,88h50']),
      kanji('水', 'eau', ['スイ'], ['みず'], [['水[みず]', 'eau'], ['水曜日[すいようび]', 'mercredi']], ['M54,12v80l-10-8', 'M18,38h26l-28,40', 'M84,28l-24,20', 'M56,44l34,38']),
      kanji('火', 'feu', ['カ'], ['ひ'], [['火曜日[かようび]', 'mardi']], ['M26,36l6,18', 'M82,32l-10,18', 'M54,14l-36,78', 'M54,50l34,40']),
    ] },
    { ...base, id: 'intro', order: 5, label: 'Kanji', title: 'Les premiers kanji', emblem: '字', sheets: '日一水', kanji: [kanji('一', 'un', ['イチ'], [], [['一[いち]', 'un'], ['一人[ひとり]', 'une personne']], ['M14,54h80'])],
      tables: [{ title: 'Deux lectures', head: ['Lecture', 'Quand'], rows: [[{ jp: 'ひと' }, { fr: 'seul' }]] }] },
  ];
  return p;
};
/** Cinq classificateurs avec leurs dessins et ce qu'ils comptent, et la négation (contenu inventé). */
export const countRaw = (): any => {
  const p = bareRaw(); p.id = 'compte'; p.title = 'Lot compte';
  const read: [string, string, string, string, string[], [string, string]][] = [
    ['tsu', '〜つ', 'choses en général', 'いくつ', ['ひとつ', 'ふたつ', 'みっつ', 'よっつ', 'いつつ', 'むっつ', 'ななつ', 'やっつ', 'ここのつ', 'とお'], ['かぎ', 'clé']],
    ['nin', '〜人[にん]', 'personnes', '何人[なんにん]', ['ひとり', 'ふたり', 'さんにん', 'よにん', 'ごにん', 'ろくにん', 'ななにん', 'はちにん', 'きゅうにん', 'じゅうにん'], ['せんせい', 'professeur']],
    ['mai', '〜枚[まい]', 'choses plates', '何枚[なんまい]', ['いちまい', 'にまい', 'さんまい', 'よんまい', 'ごまい', 'ろくまい', 'ななまい', 'はちまい', 'きゅうまい', 'じゅうまい'], ['かみ', 'papier']],
    ['hai', '〜杯[はい]', 'verres et tasses', '何杯[なんばい]', ['いっぱい', 'にはい', 'さんばい', 'よんはい', 'ごはい', 'ろっぱい', 'ななはい', 'はっぱい', 'きゅうはい', 'じゅっぱい'], ['おちゃ', 'thé']],
    ['hon', '〜本[ほん]', 'choses longues', '何本[なんぼん]', ['いっぽん', 'にほん', 'さんぼん', 'よんほん', 'ごほん', 'ろっぽん', 'ななほん', 'はっぽん', 'きゅうほん', 'じゅっぽん'], ['えんぴつ', 'crayon']],
  ];
  p.lessons = [{ ...p.lessons[0], id: 'un', order: 12, title: 'Compter', sentences: [], kanji: [], points: ['いくつ : combien.'],
    counters: read.map(([id, jp, fr, ask, forms, thing]) => ({ id, jp, fr, ask, scene: `c-${id}`, things: [{ jp: thing[0], fr: thing[1] }], forms: forms.map((x, i) => ({ n: String(i + 1), jp: x })) })),
    grammar: [{ id: 'nai', title: '〜ない : ne pas faire', summary: 'Le son い devient あ.', form: 'nai', examples: [{ jp: '飲[の]まない', fr: 'Ne pas boire.' }] }, { id: 'naide', title: '〜ないで ください : ne faites pas', summary: 'Négation, puis で ください.', form: 'naidekudasai', examples: [{ jp: '飲[の]まないで ください。', fr: 'Ne bois pas.' }] }],
    vocab: [{ id: 'aru', jp: 'ある', fr: 'être là', group: 'godan', polite: true }, { id: 'nomu', jp: '飲[の]む', fr: 'boire', group: 'godan', polite: true }, { id: 'kau', jp: '買[か]う', fr: 'acheter', group: 'godan', polite: true },
      { id: 'kiku', jp: '聞[き]く', fr: 'écouter', group: 'godan', polite: true }, { id: 'taberu', jp: '食[た]べる', fr: 'manger', group: 'ichidan', polite: true }, { id: 'miru', jp: '見[み]る', fr: 'voir', group: 'ichidan', polite: true }, { id: 'kuru', jp: '来[く]る', fr: 'venir', group: 'kuru', polite: true }] }];
  return p;
};
/** Une leçon qui enseigne le passé et « avoir l'air », le verbe devant un nom, le conseil et les durées (contenu inventé). */
export const dureesRaw = (): any => {
  const p = traitsRaw(); p.id = 'durees'; p.title = 'Lot durées';
  const rule = (id: string, title: string, jp: string, fr: string, more: object) => ({ id, title, summary: 'Une règle de test.', examples: [{ jp, fr }], ...more });
  const verbs = [['taberu', '食[た]べる', 'manger', 'ichidan'], ['kaeru', '帰[かえ]る', 'rentrer', 'godan'], ['yasumu', '休[やす]む', 'se reposer', 'godan'], ['yomu', '読[よ]む', 'lire', 'godan']];
  p.lessons.push({ ...p.lessons[0], id: 'deux', order: 15, title: 'Combien de temps', emblem: '間', spans: true, see: ['calendrier', 'formes'], scales: undefined,
    vocab: verbs.map(([id, jp, fr, group]) => ({ id, jp, fr, group, scene: id === 'taberu' || id === 'yomu' ? id : undefined })),
    grammar: [rule('passe', 'L’adjectif au passé', '昨日[きのう]は 暑[あつ]かったです。', 'Il faisait chaud hier.', { adj: 'katta' }), rule('air', '〜そうです : avoir l’air', 'この 店[みせ]は 高[たか]そうです。', 'Ce magasin a l’air cher.', { adj: 'sou' }),
      rule('devant', 'Verbe + nom', '読[よ]む 本[ほん]です。', 'C’est un livre à lire.', { form: 'teiru' }), rule('conseil', '〜た ほうが いいです', '休[やす]んだ ほうが いいです。', 'Il vaut mieux se reposer.', { form: 'tahouga' })] });
  return p;
};

/** Une leçon dont chaque règle montre une animation. */
export const scenesRaw = (): any => {
  const p = bareRaw(); p.id = 'scenes'; p.title = 'Lot animé';
  const [l] = p.lessons, [g] = l.grammar;
  l.id = 'un'; l.order = 1; l.title = 'Des règles en images'; l.short = 'En images';
  l.grammar = ['positions', 'distance', 'aller', 'voyage', 'cadeau', 'duree', 'machine-nai', 'moment', 'comparer', 'devenir', 'air'].map((demo, i) => ({ ...g, id: `r${i}`, title: `〜て : règle ${i + 1}`, demo }));
  l.quiz = [];
  return p;
};
/** Cinq leçons : les kanji de la première et de la deuxième sont connus à la cinquième (contenu inventé). */
export const knownRaw = (): any => {
  const p = bareRaw(); p.id = 'connus'; p.title = 'Lot connus';
  const kanji = (char: string, on: string[], kun: string[] = [], fr = char) => ({ id: `k${char.codePointAt(0)!.toString(16)}`, char, fr, on, kun });
  const one = [kanji('飲', ['イン'], ['の.む'], 'boire'), kanji('食', ['ショク'], ['た.べる'], 'manger'), kanji('日', ['ニチ(ニ)', 'ジツ'], ['ひ(び)'], 'jour'), kanji('本', ['ホン'], [], 'livre'), kanji('手', ['シュ'], ['て'], 'main'), kanji('紙', ['シ'], ['かみ'], 'papier'),
    kanji('一', ['イチ'], [], 'un'), kanji('三', ['サン'], [], 'trois'), kanji('人', ['ジン', 'ニン'], ['ひと'], 'personne'), kanji('今', ['コン'], ['いま'], 'maintenant'), kanji('来', ['ライ'], ['き.ます', 'く.る', 'こ.ない'], 'venir'), kanji('月', ['ゲツ', 'ガツ'], ['つき'], 'mois'), kanji('曜', ['ヨウ'], [], 'jour de la semaine')];
  const words = [{ id: 'nomu', jp: '飲[の]む', fr: 'boire', group: 'godan', polite: true, phrase: 'お茶[ちゃ]を 飲[の]みます。' }, { id: 'hon', jp: '本[ほん]', fr: 'livre' }, { id: 'kyou', jp: '今日[きょう]', fr: 'aujourd’hui' }, { id: 'kuru', jp: '来[く]る', fr: 'venir', group: 'kuru', polite: true }];
  const lesson = (n: number, more: object) => ({ ...p.lessons[0], id: ['un', 'deux', 'trois', 'quatre', 'cinq'][n - 1], order: n, title: `Étape ${n}`, emblem: '本', grammar: [], kanji: [], sentences: [], quiz: [], vocab: [], points: ['Un point.'], ...more });
  p.lessons = [lesson(1, { kanji: one, vocab: words }), lesson(2, { kanji: [kanji('学', ['ガク']), kanji('校', ['コウ']), kanji('店', ['テン'], ['みせ'])].map((k, i) => ({ ...k, fr: ['étude', 'école', 'magasin'][i] })).slice(0, 3) }), lesson(3, {}), lesson(4, {}),
    lesson(5, {
      goals: [{ say: 'Dire où tu bois', jp: '店[みせ]で お茶[ちゃ]を 飲[の]みます。', key: '飲[の]みます', sign: '〜で 飲[の]みます', fr: 'Je bois du thé au café.', rule: 'de' }],
      grammar: [{ id: 'de', title: '〜で : le lieu', summary: 'で marque le lieu de l’action.', examples: [{ jp: '学校[がっこう]で 本[ほん]を 読[よ]みます。', fr: 'Je lis à l’école.' }] }],
      dialogue: [{ who: 'アナ', jp: '今日[きょう] 店[みせ]で 飲[の]みますか。', fr: 'On boit au café aujourd’hui ?' }, { who: 'レオ', jp: 'はい、来[き]てください。紅茶[こうちゃ]も あります。', fr: 'Oui, viens. Il y a aussi du thé noir.' }],
      sentences: [{ id: 's1', tokens: ['店[みせ]', 'で', '飲[の]みます'], fr: 'Je bois au café.', particle: 1 }],
    })];
  return p;
};
