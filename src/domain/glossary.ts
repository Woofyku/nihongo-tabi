import { taught, type Entry, type Library } from './library';
import type { VocabItem } from './pack';
import type { Save } from './progress';
import { toKana } from './japanese';

/** Les familles du glossaire, dans l'ordre de ses tuiles. Verbes et adjectifs s'y rangent d'eux-mêmes ; pour le reste, la leçon le dit. */
export const FAMILIES = [['verbes', 'Verbes'], ['adjectifs', 'Adjectifs'], ['temps', 'Temps'], ['lieux', 'Lieux'], ['gens', 'Gens'], ['repas', 'Repas'], ['objets', 'Objets'], ['petits', 'Petits mots']] as const;
export type Family = (typeof FAMILIES)[number][0];
export type Word = Entry<VocabItem>;

/** Le mot comme on l'écrit d'habitude : 駅 avec sa lecture, même s'il a été appris en hiragana. */
export const written = (v: VocabItem): string => v.gloss?.jp ?? taught(v);
/** Son sens, en un ou deux mots. */
export const brief = (v: VocabItem): string => v.gloss?.fr ?? v.fr;
export const familyOf = (v: VocabItem): Family => (v.group ? 'verbes' : v.adj ? 'adjectifs' : v.gloss?.family ?? 'objets');

/** Un mot revu dans une autre leçon n'a pas de carte : c'est le premier qui compte. */
export function twin(lib: Library, e: Word): Word {
  if (e.item.card !== false) return e;
  const kana = toKana(e.item.jp), sense = brief(e.item);
  return lib.vocab.find((x) => x.item.card !== false && toKana(x.item.jp) === kana && brief(x.item) === sense) ?? e;
}

const isOwn = (lib: Library, e: Word): boolean => e.lesson === lib.own;
/** Les mots importants y sont dès le départ, ceux de l'élève toujours ; `save.glossary` ne retient que ce qui a été changé. */
export function isKept(lib: Library, save: Save, word: Word): boolean {
  const e = twin(lib, word);
  return isOwn(lib, e) || (save.glossary[e.key] ?? !!e.item.gloss?.core);
}
export function choose(lib: Library, save: Save, word: Word, kept: boolean): void {
  const e = twin(lib, word);
  if (kept === !!e.item.gloss?.core) delete save.glossary[e.key]; else save.glossary[e.key] = kept;
}

/** Tout le glossaire : les dernières leçons d'abord, chacune dans son ordre. */
export function glossary(lib: Library, save: Save): Word[] {
  const last = [...(lib.own ? [lib.own] : []), ...[...lib.lessons].reverse()], place = new Map(last.map((l, i) => [l, i]));
  return lib.vocab.filter((e) => twin(lib, e) === e && isKept(lib, save, e)).sort((a, b) => place.get(a.lesson)! - place.get(b.lesson)!);
}
/** Les mots d'une famille. On ne sait pas où ranger un mot écrit par l'élève : il reste dans ses ajouts. */
export const ofFamily = (lib: Library, save: Save, family: Family): Word[] => glossary(lib, save).filter((e) => !isOwn(lib, e) && familyOf(e.item) === family);
/** Ce que l'élève a ajouté : ses propres mots, puis ceux de ses leçons, le dernier en premier. */
export function added(lib: Library, save: Save): Word[] {
  const chosen = Object.entries(save.glossary).flatMap(([key, kept]) => (kept ? lib.get(key) ?? [] : [])) as Word[];
  return [...lib.vocab.filter((e) => isOwn(lib, e)).reverse(), ...chosen.reverse()];
}

/** Une recherche parmi les mots : ceux du glossaire, et ceux qui peuvent y entrer. */
export function lookUp(lib: Library, save: Save, query: string): { kept: Word[]; others: Word[] } {
  const found = [...new Set((lib.search(query).filter((e) => e.kind === 'vocab') as Word[]).map((e) => twin(lib, e)))];
  return { kept: found.filter((e) => isKept(lib, save, e)), others: found.filter((e) => !isKept(lib, save, e)) };
}
