import { z } from 'zod';
import { Id, Short } from './pack';

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Key = z.string().min(1).max(220).regex(/^[\w:/-]+$/);

/** Une étape de lecture : un point du plan (`point:naru`), le dialogue, les mots ou les kanji. */
const Step = z.string().regex(/^(?:dialogue|mots|kanji|essentiel|grammaire|point:[A-Za-z0-9_-]{1,64})$/);

/** Un mot noté par l'élève, avec ses furigana comme dans une leçon. */
const WordSchema = z.strictObject({ id: Id, jp: Short, fr: Short, at: z.iso.datetime() });
export type Word = z.infer<typeof WordSchema>;

/** Les chartes au choix. `base` : celle d'origine ; les autres sont dans src/themes. */
export const THEMES = ['base', 'indigo', 'cafe'] as const;
export type Theme = (typeof THEMES)[number];

export const SaveSchema = z.strictObject({
  version: z.literal(1),
  createdAt: z.iso.datetime(),
  lastExport: z.iso.datetime().nullable(),
  cards: z.record(Key, z.strictObject({
    due: Day, interval: z.number().min(0).max(365), ease: z.number().min(1).max(5), reps: z.int().min(0), lapses: z.int().min(0),
  })),
  /** Cartes nouvelles du jour. `back` : celles du français au japonais, comptées à part. */
  newCards: z.strictObject({ day: Day, count: z.int().min(0), back: z.int().min(0).default(0) }),
  /** Étapes lues, par leçon, dans l'ordre où elles l'ont été. `essentiel` et `grammaire` : les parties d'avant le plan, encore comprises (reading.ts). */
  read: z.record(Key, z.strictObject({ parts: z.array(Step).min(1).max(90), at: z.iso.datetime() })).default({}),
  /** Les dernières réponses de chaque notion, « 1 » juste et « 0 » fausse, et ce qui a été manqué. Sert aux points à retravailler. */
  answers: z.record(z.string().min(1).max(260).regex(/^[\p{L}\p{N}_/-]+$/u), z.strictObject({ log: z.string().max(40).regex(/^[01]+$/), missed: z.array(Key).max(20), at: z.iso.datetime() })).default({}),
  /** Kanji manqués à un exercice : leurs furigana restent affichés jusqu'à la bonne réponse suivante. */
  forgot: z.array(Key).max(2000).default([]),
  /** Les mots de l'élève. Absent des sauvegardes d'avant. */
  words: z.array(WordSchema).max(2000).refine((all) => new Set(all.map((w) => w.id)).size === all.length, 'mot en double').default([]),
  /** Les mots des leçons ajoutés à « Mes mots » (glossary.ts). `false`, laissé par une version d'avant, ne compte pas. */
  glossary: z.record(Key, z.boolean()).default({}),
  /** `fade` : les kanji connus n'ont plus de furigana. `romaji` : ancien réglage, accepté pour les sauvegardes déjà faites, puis oublié. */
  settings: z.strictObject({ furigana: z.boolean(), romaji: z.boolean().optional(), slow: z.boolean().default(false), fade: z.boolean().default(true), theme: z.enum(THEMES).default('base') }).transform(({ furigana, slow, fade, theme }) => ({ furigana, slow, fade, theme })),
});
export type Save = z.infer<typeof SaveSchema>;

export const newSave = (now: Date): Save => ({
  version: 1, createdAt: now.toISOString(), lastExport: null, cards: {},
  newCards: { day: '2000-01-01', count: 0, back: 0 }, read: {}, answers: {}, forgot: [], words: [], glossary: {}, settings: { furigana: true, slow: false, fade: true, theme: 'base' },
});
