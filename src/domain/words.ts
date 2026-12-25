import { toHiragana } from './japanese';
import { Short } from './pack';
import type { Word } from './progress';
import { SMALL, T } from './romaji';

/** Un champ à corriger, avec un message à montrer tel quel. */
export class WordError extends Error { constructor(readonly field: 'jp' | 'reading' | 'fr', message: string) { super(message); } }

const KANJI = /([0-9０-９々〆ヶ\u3400-\u9fff]+)/;
export const hasKanji = (s: string): boolean => /[々〆\u3400-\u9fff]/.test(s);

/** Pose une lecture sur les kanji d'un mot : 食べ物 et たべもの donnent 食[た]べ物[もの]. Rien si elle ne correspond pas. */
export function withReading(surface: string, reading: string): string | null {
  if (!hasKanji(surface)) return surface;
  const parts = surface.split(KANJI);
  const pattern = parts.map((p, i) => (i % 2 ? '([ぁ-ゖー]+?)' : toHiragana(p).replace(/\s+/g, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('');
  const found = new RegExp(`^${pattern}$`).exec(toHiragana(reading).replace(/\s+/g, ''));
  return found && parts.map((p, i) => (i % 2 ? `${p}[${found[(i + 1) / 2]!}]` : p)).join('');
}

/** Le mot tel qu'il sera gardé, à partir de ce qui est tapé. */
export function makeWord(typed: { jp: string; reading: string; fr: string }, id: string, now: Date): Word {
  const clean = (field: WordError['field'], text: string, empty: string): string => {
    const r = Short.safeParse(text);
    if (!text.trim()) throw new WordError(field, empty);
    if (!r.success) throw new WordError(field, 'Ce texte est trop long, ou contient un caractère invisible.');
    return r.data;
  };
  const surface = fromRomaji(clean('jp', typed.jp, 'Écris le mot en japonais.'));
  if (!/[\u3041-\u30ff\u3400-\u9fff]/.test(surface)) throw new WordError('jp', 'Écris-le en kana, en kanji, ou le son en lettres.');
  const jp = withReading(surface, fromRomaji(typed.reading.trim()));
  if (!jp) throw new WordError('reading', typed.reading.trim() ? 'Cette lecture ne correspond pas au mot.' : 'Donne la lecture des kanji.');
  return { id, jp: clean('jp', jp, ''), fr: clean('fr', typed.fr, 'Écris le sens en français.'), at: now.toISOString() };
}

/** Autres façons d'écrire un son au clavier : si, tu, zya… */
const ALSO: Record<string, string> = { si: 'し', ti: 'ち', tu: 'つ', hu: 'ふ', zi: 'じ', wo: 'を' };
/** Du rōmaji aux hiragana, pour qui n'a pas de clavier japonais. Un texte qui n'en est pas revient tel quel. */
export function fromRomaji(text: string): string {
  const back = new Map([...Object.entries(T).filter(([k]) => !/[ぁぃぅぇぉをぢづ]/.test(k)).map(([k, r]) => [r, k] as const), ...Object.entries(ALSO)]);
  for (const [k, r] of Object.entries(T)) if (/[きぎしじちにひびぴみり]/.test(k)) for (const [y, v] of Object.entries(SMALL)) {
    const start = r.slice(0, -1);
    back.set(start + (/^(sh|ch|j)$/.test(start) ? '' : 'y') + v, k + y);
    if (start in SAME) back.set(`${SAME[start]!}y${v}`, k + y);
  }
  const s = text.toLowerCase().replace(/’/g, "'").replace(/[āīūēō]/g, (c) => `${'aiueo'['āīūēō'.indexOf(c)]!}-`);
  if (!/^[a-z' -]+$/.test(s)) return text;
  let out = '';
  for (let i = 0; i < s.length;) {
    const c = s[i]!, next = s[i + 1] ?? '', size = [4, 3, 2, 1].find((n) => back.has(s.slice(i, i + n)) && s.slice(i, i + n) !== 'n');
    if (c === ' ' || c === '-') { out += c === ' ' ? c : 'ー'; i++; }
    else if (size) { out += back.get(s.slice(i, i + size))!; i += size; }
    else if (c === 'n' && !/[aiueoy]/.test(next)) { out += 'ん'; i += next === "'" ? 2 : 1; }
    else if ((c === next && /[a-z]/.test(c)) || s.startsWith('tch', i)) { out += 'っ'; i++; }
    else return text;
  }
  return out;
}
const SAME: Record<string, string> = { sh: 's', ch: 't', j: 'z' };
