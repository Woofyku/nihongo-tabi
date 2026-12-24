import type { Library, LessonRef } from './library';
import { SECTIONS, type Save, type Section } from './progress';

/** Où en est la lecture d'une leçon. `at` : date de la dernière partie lue. */
export interface Reading { all: Section[]; done: Section[]; next?: Section; finished: boolean; at?: string }

/** Les parties d'une leçon, dans l'ordre, sans celles qui seraient vides. */
export function sectionsOf(lib: Library, ref: LessonRef): Section[] {
  const l = ref.lesson;
  const has: Record<Section, boolean> = {
    essentiel: true, grammaire: l.grammar.length > 0, mots: l.vocab.length + (l.counters?.length ?? 0) > 0 || !!l.clock || !!l.kana, kanji: lib.kanjiOf(ref).length > 0,
  };
  return SECTIONS.filter((s) => has[s]);
}

/** Première partie non lue après celle-ci, en revenant au début s'il le faut. */
export function nextSection({ all, done }: Pick<Reading, 'all' | 'done'>, from?: Section): Section | undefined {
  const i = from ? all.indexOf(from) + 1 : 0;
  return [...all.slice(i), ...all.slice(0, i)].find((s) => s !== from && !done.includes(s));
}

export function readingOf(lib: Library, save: Save, ref: LessonRef): Reading {
  const all = sectionsOf(lib, ref), mine = save.read[ref.key];
  const done = (mine?.parts ?? []).filter((s) => all.includes(s));
  const next = nextSection({ all, done }, done.at(-1));
  return { all, done, ...(next ? { next } : {}), finished: done.length === all.length, ...(done.length ? { at: mine!.at } : {}) };
}

/** Coche une partie, ou retire sa coche. Les parties gardent l'ordre dans lequel elles ont été lues. */
export function mark(save: Save, key: string, part: Section, read: boolean, now: Date): void {
  const old = save.read[key];
  if (read === !!old?.parts.includes(part)) return;
  const parts = [...(old?.parts ?? []).filter((p) => p !== part), ...(read ? [part] : [])];
  if (parts.length) save.read[key] = { parts, at: read ? now.toISOString() : old!.at }; else delete save.read[key];
}

/** La lecture commencée le plus récemment, sinon la leçon la plus récente à lire, sinon la dernière. */
export function toResume(lib: Library, save: Save): LessonRef | undefined {
  const all = [...lib.lessons].reverse().map((ref) => ({ ref, r: readingOf(lib, save, ref) }));
  const left = all.filter((x) => !x.r.finished);
  const begun = left.filter((x) => x.r.at).sort((a, b) => b.r.at!.localeCompare(a.r.at!));
  return (begun[0] ?? left[0] ?? all[0])?.ref;
}

export const finishedCount = (lib: Library, save: Save): number => lib.lessons.filter((l) => readingOf(lib, save, l).finished).length;
