import type { Library, LessonRef } from './library';
import { pointsOf } from './plan';
import type { Save } from './progress';

/** Une étape de lecture : `point:<id>`, `dialogue` (ou les phrases), `mots`, `kanji`. */
export type Step = string;
/** Où en est la lecture d'une leçon. `at` : date de la dernière étape lue. */
export interface Reading { all: Step[]; done: Step[]; next?: Step; finished: boolean; at?: string }

export const stepOf = (point: { id: string }): Step => `point:${point.id}`;

/** L'adresse d'une étape, après celle de la leçon. */
export const pathOf = (step: Step): string => step.replace('point:', 'grammaire/');
/** « point 4 », « les mots » : le nom d'une étape dans une phrase. */
export const nameOf = (l: LessonRef['lesson'], all: readonly Step[], step: Step): string =>
  ({ dialogue: l.dialogue?.length ? 'le dialogue' : 'les phrases', mots: 'les mots', kanji: 'les kanji' }[step] ?? `point ${all.indexOf(step) + 1}`);

/** Les étapes d'une leçon, dans l'ordre du plan, sans celles qui seraient vides. */
export function stepsOf(lib: Library, ref: LessonRef): Step[] {
  const l = ref.lesson, all: [Step, unknown][] = [['dialogue', l.dialogue?.length || l.sentences.length], ['mots', l.vocab.length + (l.counters?.length ?? 0)], ['kanji', lib.kanjiOf(ref).length]];
  return [...pointsOf(l).map(stepOf), ...all.flatMap(([step, shown]) => (shown ? [step] : []))];
}

/** Avant le plan, une leçon se cochait en quatre parties : la grammaire valait toutes les règles, l'essentiel le reste. */
function expand(ref: LessonRef, part: string): Step[] {
  if (part === 'grammaire') return pointsOf(ref.lesson).filter((p) => p.rule).map(stepOf);
  return part === 'essentiel' ? [...pointsOf(ref.lesson).filter((p) => !p.rule).map(stepOf), 'dialogue'] : [part];
}

/** Première étape non lue après celle-ci, en revenant au début s'il le faut. */
export function nextStep({ all, done }: Pick<Reading, 'all' | 'done'>, from?: Step): Step | undefined {
  const i = from ? all.indexOf(from) + 1 : 0;
  return [...all.slice(i), ...all.slice(0, i)].find((s) => s !== from && !done.includes(s));
}

export function readingOf(lib: Library, save: Save, ref: LessonRef): Reading {
  const all = stepsOf(lib, ref), mine = save.read[ref.key];
  const done = [...new Set((mine?.parts ?? []).flatMap((p) => expand(ref, p)))].filter((s) => all.includes(s));
  const next = nextStep({ all, done }, done.at(-1));
  return { all, done, ...(next ? { next } : {}), finished: !next && all.length > 0, ...(done.length ? { at: mine!.at } : {}) };
}

/** Coche des étapes, ou retire leur coche. Elles gardent l'ordre dans lequel elles ont été lues. */
export function mark(lib: Library, save: Save, ref: LessonRef, steps: readonly Step[], read: boolean, now: Date): void {
  const { done, at } = readingOf(lib, save, ref);
  if (steps.every((s) => done.includes(s) === read)) return;
  const parts = [...done.filter((s) => read || !steps.includes(s)), ...(read ? steps.filter((s) => !done.includes(s)) : [])];
  if (parts.length) save.read[ref.key] = { parts, at: read ? now.toISOString() : at! }; else delete save.read[ref.key];
}

/** La lecture commencée le plus récemment, sinon la leçon la plus récente à lire, sinon la dernière. */
export function toResume(lib: Library, save: Save): LessonRef | undefined {
  const all = [...lib.lessons].reverse().map((ref) => ({ ref, r: readingOf(lib, save, ref) }));
  const left = all.filter((x) => x.r.next);
  const begun = left.filter((x) => x.r.at).sort((a, b) => b.r.at!.localeCompare(a.r.at!));
  return (begun[0] ?? left[0] ?? all[0])?.ref;
}

export const finishedCount = (lib: Library, save: Save): number => lib.lessons.filter((l) => readingOf(lib, save, l).finished).length;
