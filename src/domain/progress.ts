import { z } from 'zod';
import type { GrammarItem, QuestData } from './pack';
import type { Entry, LessonRef, Library } from './library';

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Key = z.string().min(1).max(220).regex(/^[\w:/-]+$/);

export const SaveSchema = z.strictObject({
  version: z.literal(1),
  createdAt: z.iso.datetime(),
  lastExport: z.iso.datetime().nullable(),
  done: z.array(Key).max(10_000),
  /** Étape atteinte dans une quête commencée. */
  steps: z.record(Key, z.int().min(0).max(20)),
  cards: z.record(Key, z.strictObject({
    due: Day, interval: z.number().min(0).max(365), ease: z.number().min(1).max(5), reps: z.int().min(0), lapses: z.int().min(0),
  })),
  newCards: z.strictObject({ day: Day, count: z.int().min(0) }),
  position: z.strictObject({ x: z.int().min(0).max(200), y: z.int().min(0).max(200) }).nullable(),
  settings: z.strictObject({ furigana: z.boolean(), romaji: z.boolean() }),
});
export type Save = z.infer<typeof SaveSchema>;

export const newSave = (now: Date): Save => ({
  version: 1, createdAt: now.toISOString(), lastExport: null, done: [], steps: {}, cards: {},
  newCards: { day: '2000-01-01', count: 0 }, position: null, settings: { furigana: true, romaji: false },
});

export const questKey = (l: LessonRef, q: QuestData): string => `${l.key}/${q.id}`;
const bySlot = (l: LessonRef): QuestData[] => [...l.lesson.quests].sort((a, b) => a.slot - b.slot);

export const currentQuest = (l: LessonRef, save: Save): QuestData | null =>
  bySlot(l).find((q) => !save.done.includes(questKey(l, q))) ?? null;

/** Première leçon jouable non terminée, sinon la dernière jouable. */
export function currentLesson(lib: Library, save: Save): LessonRef | null {
  const playable = lib.lessons.filter((l) => l.lesson.quests.length > 0);
  return playable.find((l) => currentQuest(l, save)) ?? playable.at(-1) ?? null;
}

/** Une porte est ouverte si aucune quête restante ne se trouve avant elle. */
export function openGates(l: LessonRef, save: Save): number[] {
  const next = currentQuest(l, save)?.slot ?? Infinity;
  return [1, 2, 3].filter((g) => g < next);
}

export function completeQuest(save: Save, l: LessonRef, q: QuestData): void {
  const key = questKey(l, q);
  if (!save.done.includes(key)) save.done.push(key);
  delete save.steps[key];
}

/** Notions débloquées par les quêtes : la boîte à outils du joueur. */
export function tools(lib: Library, save: Save): Entry<GrammarItem>[] {
  return lib.lessons.flatMap((l) => bySlot(l)
    .filter((q) => q.teaches && save.done.includes(questKey(l, q)))
    .flatMap((q) => lib.grammar.filter((g) => g.lesson.key === l.key && g.item.id === q.teaches)));
}
