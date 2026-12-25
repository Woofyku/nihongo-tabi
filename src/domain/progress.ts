import { z } from 'zod';

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Key = z.string().min(1).max(220).regex(/^[\w:/-]+$/);

/** Les parties d'une leçon, dans l'ordre de lecture. */
export const SECTIONS = ['essentiel', 'grammaire', 'mots', 'kanji'] as const;
export type Section = (typeof SECTIONS)[number];

export const SaveSchema = z.strictObject({
  version: z.literal(1),
  createdAt: z.iso.datetime(),
  lastExport: z.iso.datetime().nullable(),
  cards: z.record(Key, z.strictObject({
    due: Day, interval: z.number().min(0).max(365), ease: z.number().min(1).max(5), reps: z.int().min(0), lapses: z.int().min(0),
  })),
  newCards: z.strictObject({ day: Day, count: z.int().min(0) }),
  /** Parties lues, par leçon, dans l'ordre où elles l'ont été. Absent des sauvegardes d'avant le suivi. */
  read: z.record(Key, z.strictObject({ parts: z.array(z.enum(SECTIONS)).min(1).max(SECTIONS.length), at: z.iso.datetime() })).default({}),
  /** Les dernières réponses de chaque notion, « 1 » juste et « 0 » fausse, et ce qui a été manqué. Sert aux points à retravailler. */
  answers: z.record(z.string().min(1).max(260).regex(/^[\p{L}\p{N}_/-]+$/u), z.strictObject({ log: z.string().max(40).regex(/^[01]+$/), missed: z.array(Key).max(20), at: z.iso.datetime() })).default({}),
  /** Kanji manqués à un exercice : leurs furigana restent affichés jusqu'à la bonne réponse suivante. */
  forgot: z.array(Key).max(2000).default([]),
  /** `fade` : les kanji connus n'ont plus de furigana. `romaji` : ancien réglage, accepté pour les sauvegardes déjà faites, puis oublié. */
  settings: z.strictObject({ furigana: z.boolean(), romaji: z.boolean().optional(), slow: z.boolean().default(false), fade: z.boolean().default(true) }).transform(({ furigana, slow, fade }) => ({ furigana, slow, fade })),
});
export type Save = z.infer<typeof SaveSchema>;

export const newSave = (now: Date): Save => ({
  version: 1, createdAt: now.toISOString(), lastExport: null, cards: {},
  newCards: { day: '2000-01-01', count: 0 }, read: {}, answers: {}, forgot: [], settings: { furigana: true, slow: false, fade: true },
});
