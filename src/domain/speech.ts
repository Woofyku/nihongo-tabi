import { toKatakana } from './kana';

const RUBY = /([0-9０-９々〆ヶ\u3400-\u9fff]+)\[([\u3041-\u309fー\u30a0-\u30ff]+)\](って|った)?/g;
/** Lectures que les voix confondent : nombres écrits en kanji, 何, et quelques mots. */
const NUMBER = /[一二三四五六七八九十百千万何]/;
const MANY = new Set(['日本', '日本人', '明日', '辛', '間', '年', '土', '月', '弾', '清水寺', '富士山']);
const uncertain = (text: string, ruby: string): boolean => NUMBER.test(text) || MANY.has(text) || (text === '店' && ruby === 'てん');

/**
 * Le texte à confier à la voix. Les kanji restent : ils donnent l'accent et la coupe des mots.
 * Quand un kanji a plusieurs lectures possibles, c'est le furigana qui est envoyé.
 */
export const speakable = (jp: string): string => jp
  .replace(RUBY, (_, text: string, ruby: string, past = '') => (/[0-9０-９]/.test(text) ? text : uncertain(text, ruby) || (text === '行' && past) ? ruby : text) + past)
  .replace(/\s*\[[^\]]*\]/g, '').replace(/[〜～…]/g, '').replace(/\s*(?:→|･|・|\/)\s*/g, '、').trim();

/** Un signe seul : en katakana, sinon は et へ se diraient わ et え, comme des particules. */
export const speakableSign = (kana: string): string => toKatakana(kana).replace('ヲ', 'オ');

interface Voice { lang: string; localService: boolean }
/** La voix japonaise du téléphone, installée de préférence. Android écrit ja_JP. */
export function japaneseVoice<T extends Voice>(all: readonly T[]): T | undefined {
  const mine = all.filter((v) => /^ja([-_]|$)/i.test(v.lang));
  return mine.find((v) => v.localService) ?? mine[0];
}
