import { readFileSync } from 'node:fs';
import type { Pack } from '../src/domain/pack';

export const demoText = readFileSync(new URL('../content/demo.tabi.json', import.meta.url), 'utf8');
export const demoRaw = (): any => JSON.parse(demoText);
export const demoPack = (): Pack => demoRaw() as Pack;
/** Leçon de test avec toutes les rubriques facultatives (contenu inventé). */
export const richRaw = (): any => {
  const p = demoRaw(); p.id = 'riche'; p.title = 'Lot riche';
  const l = p.lessons[0];
  const hon = ['いっぽん', 'にほん', 'さんぼん', 'よんほん', 'ごほん', 'ろっぽん', 'ななほん', 'はっぽん', 'きゅうほん', 'じゅっぽん'];
  Object.assign(l, {
    numbers: 100,
    quiz: [{ id: 'q1', ask: 'Où est la balle ?', prompt: 'ボールは つくえの ＿＿に あります。', answer: 'うえ', wrong: ['した', 'いす'], explain: 'うえ : dessus.', scene: 'ue' }],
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
