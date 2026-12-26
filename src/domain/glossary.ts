import { taught, type Entry, type Library } from './library';
import type { VocabItem } from './pack';
import type { Save } from './progress';
import { toKana } from './japanese';

export type Word = Entry<VocabItem>;

/** Le mot comme on l'écrit d'habitude : 駅 avec sa lecture, même s'il a été appris en hiragana. */
export const written = (v: VocabItem): string => v.gloss?.jp ?? taught(v);
/** Son sens, en un ou deux mots. */
export const brief = (v: VocabItem): string => v.gloss?.fr ?? v.fr;

const same = (v: VocabItem): string => `${toKana(v.jp)}|${brief(v)}`;
/** Entre deux fois le même mot : celui qui a une carte, puis celui dont on connaît les formes. */
const rank = (v: VocabItem): number => (v.card === false ? 0 : 2) + (v.group ? 1 : 0);
const firsts = new WeakMap<Library, Map<string, Word>>();
/** Un mot revu dans une autre leçon reste un seul mot : le plus complet, sinon le premier appris. */
export function twin(lib: Library, e: Word): Word {
  if (e.lesson === lib.own) return e;
  let known = firsts.get(lib);
  if (!known) {
    firsts.set(lib, known = new Map<string, Word>());
    for (const x of lib.vocab) { const key = same(x.item), first = known.get(key); if (x.lesson !== lib.own && (!first || rank(x.item) > rank(first.item))) known.set(key, x); }
  }
  return known.get(same(e.item)) ?? e;
}

/** « Mes mots » : ceux que l'élève a écrits, et ceux de ses leçons qu'il a ajoutés. Vide au départ. */
export function isKept(lib: Library, save: Save, word: Word): boolean {
  const e = twin(lib, word);
  return e.lesson === lib.own || save.glossary[e.key] === true;
}
export function choose(lib: Library, save: Save, word: Word, kept: boolean): void {
  const { key } = twin(lib, word);
  if (kept) save.glossary[key] = true; else delete save.glossary[key];
}
export const everyWord = (lib: Library): Word[] => lib.vocab.filter((e) => twin(lib, e) === e);
export const mine = (lib: Library, save: Save): Word[] => everyWord(lib).filter((e) => isKept(lib, save, e));

/** Ce qui compte pour classer un sens : ni accent, ni article, ni « se », ni ce qui précède la première lettre. */
const sortKey = (fr: string): string => fr.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/^[^a-z]+/, '')
  .replace(/^(?:(?:se|les?|la|une?|des) +|(?:l|s(?!['’]il\b))['’])(?=[a-z])/, '');
/** La lettre où l'on cherche un sens : « se lever » à L, « école » à E. `#` : aucune lettre. */
export const letterOf = (fr: string): string => sortKey(fr).charAt(0).toUpperCase() || '#';

/** Une ligne de la liste. `fr` commence par le sens qui la place là : « sortir, partir » à S. */
export interface Line { word: Word; fr: string }
/** Trois sens au plus : au-delà, le reste se lit sur la ligne. */
const SENSES = 3;
/** Les mots rangés de A à Z d'après leur sens en français. Un mot à deux sens est à chacune de ses lettres. */
export function alphabet(words: readonly Word[]): { letter: string; rows: Line[] }[] {
  const lines = words.flatMap((word) => {
    const all = brief(word.item).split(/\s*[,;/]\s*(?![^(]*\))/).filter(Boolean), seen = new Set<string>();
    return (all.length ? all : [brief(word.item)]).slice(0, SENSES).flatMap((sense, i) => {
      const key = sortKey(sense);
      if (seen.has(key)) return [];
      seen.add(key);
      return [{ word, key, fr: all.length > 1 ? [...all.slice(i), ...all.slice(0, i)].join(', ') : sense, sound: toKana(word.item.jp) }];
    });
  });
  const order = new Intl.Collator('fr'), byLetter = new Map<string, Line[]>();
  lines.sort((a, b) => Number(!a.key) - Number(!b.key) || order.compare(a.key, b.key) || (a.sound < b.sound ? -1 : a.sound > b.sound ? 1 : 0));
  for (const { word, fr, key } of lines) {
    const letter = key.charAt(0).toUpperCase() || '#', rows = byLetter.get(letter);
    if (rows) rows.push({ word, fr }); else byLetter.set(letter, [{ word, fr }]);
  }
  return [...byLetter].map(([letter, rows]) => ({ letter, rows }));
}
