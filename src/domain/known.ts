import type { Library } from './library';
import type { KanjiItem, LessonData } from './pack';
import type { Save } from './progress';
import { toHiragana } from './japanese';

/** Un kanji est connu trois leçons après celle qui l'enseigne : appris en leçon 5, il l'est à la leçon 8. */
export const AFTER = 3;
/** 来 seul se lit き, く ou こ selon la forme du verbe : rien d'autre ne le dit, sa lecture reste donc affichée. */
const SHIFTING = '来';
const SOFT: Record<string, string> = Object.fromEntries([...'かきくけこさしすせそたちつてとはひふへほ'].map((c, i) => [c, 'がぎぐげござじずぜぞだぢづでどばびぶべぼ'[i]!]));

/** Une lecture telle qu'on l'entend dans un mot : てがみ, にっぽん, がっこう. */
function heard(r: string): string[] {
  const first = r[0]!, rest = r.slice(1), hard = 'はひふへほ'.indexOf(first);
  const all = [r, ...(SOFT[first] ? [SOFT[first] + rest] : []), ...(hard < 0 ? [] : ['ぱぴぷぺぽ'[hard]! + rest])];
  return [...all, ...(/[くちつう]$/.test(rest) ? all.map((x) => `${x.slice(0, -1)}っ`) : [])];
}
/** « ひ(び) » et « た.べる » : les lectures du kanji seul, en hiragana. */
const readingsOf = (k: KanjiItem): string[] => [...k.on, ...k.kun].flatMap((r) => toHiragana(r.split('.')[0]!).match(/[ぁ-ゖー]+/g) ?? []);

/** Les kanji appris il y a au moins trois leçons, avec leurs lectures. */
function learnt(lib: Library): Map<string, string[]> {
  const known = new Map<string, string[]>(), last = new Map(lib.lessons.map((l) => [l.pack, l.lesson.order])); // rangées par numéro : la dernière l'emporte
  for (const { item, lesson } of lib.kanji) {
    if (last.get(lesson.pack)! - lesson.lesson.order >= AFTER) known.set(item.char, [...(known.get(item.char) ?? []), ...readingsOf(item).flatMap(heard)]);
  }
  return known;
}
const forgotten = (lib: Library, save: Save): string[] => save.forgot.flatMap((k) => (lib.get(k)?.item as KanjiItem | undefined)?.char ?? []);

/** Dit si ce mot se lit sans aide : tous ses kanji sont connus, et il se lit comme eux. 今日[きょう] garde donc ses furigana. */
export function reader(lib: Library, save: () => Save): (text: string, ruby: string) => boolean {
  const known = learnt(lib), seen = new Map<string, boolean>();
  const reads = (text: string, ruby: string): boolean => (text ? !!known.get(text[0]!)?.some((r) => ruby.startsWith(r) && reads(text.slice(1), ruby.slice(r.length))) : !ruby);
  return (text, ruby) => {
    const id = `${text}[${ruby}`;
    if (!seen.has(id)) seen.set(id, text !== SHIFTING && reads(text, ruby));
    return seen.get(id)! && !forgotten(lib, save()).some((c) => text.includes(c));
  };
}

/** Un tableau sans aucune phrase est une liste de mots : on y vérifie une lecture. Dans une phrase, les mots sont séparés par une espace. */
export const isWordList = (t: NonNullable<LessonData['tables']>[number]): boolean => t.rows.flat().every((c) => !c.jp?.split(/、\s*/).some((word) => word.includes(' ')));

export function knownCount(lib: Library, save: Save): { known: number; all: number } {
  const known = learnt(lib), lost = forgotten(lib, save);
  return { known: [...known.keys()].filter((c) => !lost.includes(c)).length, all: new Set(lib.kanji.map((e) => e.item.char)).size };
}
