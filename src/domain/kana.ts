import { shuffle, type Choice, type Rng } from './exercises';

const rows = (s: string): string[][] => s.trim().split('\n').map((r) => r.trim().split(' ').map((k) => (k === '-' ? '' : k)));

export const BASIC = rows(`あ い う え お
か き く け こ
さ し す せ そ
た ち つ て と
な に ぬ ね の
は ひ ふ へ ほ
ま み む め も
や - ゆ - よ
ら り る れ ろ
わ - - - を
ん - - - -`);
export const VOICED = rows(`が ぎ ぐ げ ご
ざ じ ず ぜ ぞ
だ ぢ づ で ど
ば び ぶ べ ぼ
ぱ ぴ ぷ ぺ ぽ`);
export const COMBINED = rows([...'きしちにひみりぎじびぴ'].map((k) => `${k}ゃ ${k}ゅ ${k}ょ`).join('\n'));
/** Sons étrangers, en katakana seulement. */
export const EXTENDED = 'ウィ ウェ ウォ シェ チェ ジェ ツァ ツェ ツォ ティ トゥ ディ ドゥ デュ ファ フィ フェ フォ'.split(' ');

export type KanaSet = 'hiragana' | 'katakana';
export const toKatakana = (s: string): string => s.replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
export const toHiragana = (s: string): string => s.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
/** Le même son dans l'autre écriture : c'est la seule aide à la lecture du site. */
export const otherScript = (s: string): string => (/[\u30a1-\u30f6]/.test(s) ? toHiragana(s) : toKatakana(s));

export function kanaPool(set: KanaSet): string[] {
  const all = [...BASIC, ...VOICED].flat().filter((k) => k && k !== 'を');
  return set === 'hiragana' ? all : all.map(toKatakana);
}

const GROUPS = 'さきち はほけ ぬめ ねれわ るろ うつ いりこ あお たな くへ シツ ソンリ クケタ ウワフ アマ コユロ チテ ナメ スヌ ルレ セヤ'.split(' ');
export const lookalikes = (k: string): string[] => GROUPS.flatMap((g) => (g.includes(k) ? [...g].filter((x) => x !== k) : []));

/** Lire un katakana, ou retrouver celui d'un hiragana. */
export function makeKanaQuiz(kana: string, set: KanaSet, rng: Rng): Choice {
  const answer = otherScript(kana);
  // Les pièges viennent du signe montré et du signe cherché.
  const alike = [...new Set([...lookalikes(kana).map(otherScript), ...lookalikes(answer)])].filter((k) => k !== answer);
  const pool = kanaPool(set).map(otherScript);
  const options = [...new Set([answer, ...shuffle(alike.filter((k) => pool.includes(k)), rng), ...shuffle(pool, rng)])].slice(0, 4);
  const near = lookalikes(set === 'katakana' ? kana : answer);
  const warn = near.length ? ` À ne pas confondre avec ${near.map((k) => `${k} (${otherScript(k)})`).join(', ')}.` : '';
  return { ask: set === 'katakana' ? 'Comment se lit ce katakana ?' : 'Quel est le katakana de ce signe ?', prompt: kana, options: shuffle(options, rng), answer, explain: `${kana} et ${answer} : le même son.${warn}` };
}
