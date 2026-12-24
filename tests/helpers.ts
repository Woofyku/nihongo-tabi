import { readFileSync } from 'node:fs';
import type { Pack } from '../src/domain/pack';

export const demoText = readFileSync(new URL('../content/demo.tabi.json', import.meta.url), 'utf8');
export const demoRaw = (): any => JSON.parse(demoText);
export const demoPack = (): Pack => demoRaw() as Pack;
/** Leçon de test avec des adjectifs, des parties du corps et une échelle (contenu inventé). */
export const traitsRaw = (): any => {
  const p = demoRaw(); p.id = 'traits'; p.title = 'Lot traits';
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
  const p = demoRaw(); p.id = 'riche'; p.title = 'Lot riche';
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
