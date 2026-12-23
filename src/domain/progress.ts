import { z } from 'zod';

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Key = z.string().min(1).max(220).regex(/^[\w:/-]+$/);

export const SaveSchema = z.strictObject({
  version: z.literal(1),
  createdAt: z.iso.datetime(),
  lastExport: z.iso.datetime().nullable(),
  cards: z.record(Key, z.strictObject({
    due: Day, interval: z.number().min(0).max(365), ease: z.number().min(1).max(5), reps: z.int().min(0), lapses: z.int().min(0),
  })),
  newCards: z.strictObject({ day: Day, count: z.int().min(0) }),
  settings: z.strictObject({ furigana: z.boolean(), romaji: z.boolean() }),
});
export type Save = z.infer<typeof SaveSchema>;

export const newSave = (now: Date): Save => ({
  version: 1, createdAt: now.toISOString(), lastExport: null, cards: {},
  newCards: { day: '2000-01-01', count: 0 }, settings: { furigana: true, romaji: false },
});
