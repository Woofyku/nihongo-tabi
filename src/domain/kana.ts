import { shuffle, type Choice, type Rng } from './exercises';
import { toRomaji } from './romaji';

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
/** を s'écrit « wo » dans les tableaux, même s'il se prononce « o ». */
export const kanaRomaji = (k: string): string => (k === 'を' || k === 'ヲ' ? 'wo' : toRomaji(k));

export function kanaPool(set: KanaSet): string[] {
  const all = [...BASIC, ...VOICED].flat().filter((k) => k && k !== 'を');
  return set === 'hiragana' ? all : all.map(toKatakana);
}

const GROUPS = 'さきち はほけ ぬめ ねれわ るろ うつ いりこ あお たな くへ シツ ソンリ クケタ ウワフ アマ コユロ チテ ナメ スヌ ルレ セヤ'.split(' ');
export const lookalikes = (k: string): string[] => GROUPS.flatMap((g) => (g.includes(k) ? [...g].filter((x) => x !== k) : []));

export function makeKanaQuiz(kana: string, set: KanaSet, rng: Rng): Choice {
  const answer = toRomaji(kana);
  const alike = lookalikes(kana);
  const options = [...new Set([answer, ...shuffle(alike, rng), ...shuffle(kanaPool(set), rng)].map((k) => toRomaji(k)))].slice(0, 4);
  const warn = alike.length ? ` À ne pas confondre avec ${alike.map((k) => `${k} (${toRomaji(k)})`).join(', ')}.` : '';
  return { ask: 'Comment se lit ce signe ?', prompt: kana, options: shuffle(options, rng), answer, explain: `${kana} se lit « ${answer} ».${warn}` };
}
