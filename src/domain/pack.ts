import { z } from 'zod';
import { FORM_IDS, assertVerb } from './conjugation';

// Le mode « jit » de zod utilise new Function, interdit par notre politique de sécurité.
z.config({ jitless: true });

export const PACK_FORMAT = 'nihongo-tabi-pack';
export const SLOTS = 4;

export const Id = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
/** Refuse les caractères de contrôle et ceux qui inversent ou cachent du texte. */
// eslint-disable-next-line no-control-regex
const HIDDEN = /[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/;
const text = (max: number) => z.string().trim().min(1).max(max).refine((s) => !HIDDEN.test(s), 'caractère invisible interdit');
const Short = text(120);
const Long = text(2000);
const list = <T extends z.ZodType>(item: T, max: number) => z.array(item).max(max);

const Vocab = z.strictObject({
  id: Id, jp: Short, fr: Short, group: z.enum(['godan', 'ichidan', 'suru', 'kuru']).optional(), note: Long.optional(),
});
const Kanji = z.strictObject({ id: Id, char: text(4), on: list(Short, 12), kun: list(Short, 12), fr: Short, note: Long.optional() });
const Example = z.strictObject({ jp: Short, fr: text(300) });
const Grammar = z.strictObject({
  id: Id, title: Short, summary: Long, form: z.enum(FORM_IDS).optional(), examples: list(Example, 20), note: Long.optional(),
});
const SentenceSchema = z.strictObject({
  id: Id, tokens: z.array(Short).min(2).max(16), fr: text(300), particle: z.int().min(0).optional(),
  distractors: list(Short, 6).optional(), alternatives: list(text(300), 8).optional(), note: Long.optional(),
});
const Line = z.strictObject({ jp: text(300).optional(), fr: text(500) });
const Step = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('conjugate'), vocab: Id, form: z.enum(FORM_IDS), prompt: text(300) }),
  z.strictObject({ type: z.literal('order'), sentence: Id }),
  z.strictObject({ type: z.literal('particle'), sentence: Id }),
  z.strictObject({ type: z.literal('choice'), prompt: text(300), options: z.array(Short).min(2).max(6), answer: z.int().min(0), explain: text(500) }),
]);
const Quest = z.strictObject({
  id: Id, slot: z.int().min(1).max(SLOTS), speaker: Short, goal: Short, teaches: Id.optional(),
  intro: z.array(Line).min(1).max(10), steps: z.array(Step).min(1).max(10), outro: z.array(Line).min(1).max(10),
});
const Lesson = z.strictObject({
  id: Id, order: z.int().min(0).max(9999), title: Short, summary: Long,
  vocab: list(Vocab, 400), kanji: list(Kanji, 200), grammar: list(Grammar, 60), sentences: list(SentenceSchema, 200), quests: list(Quest, SLOTS),
}).superRefine((lesson, ctx) => {
  const bad = (path: (string | number)[], message: string): void => { ctx.addIssue({ code: 'custom', path, message }); };
  for (const key of ['vocab', 'kanji', 'grammar', 'sentences', 'quests'] as const) {
    const seen = new Set<string>();
    lesson[key].forEach((item, i) => {
      if (seen.has(item.id)) bad([key, i, 'id'], `identifiant en double : ${item.id}`);
      seen.add(item.id);
    });
  }
  lesson.vocab.forEach((v, i) => {
    if (!v.group) return;
    try { assertVerb({ jp: v.jp, group: v.group }); } catch (e) { bad(['vocab', i, 'group'], (e as Error).message); }
  });
  lesson.sentences.forEach((s, i) => {
    if (s.particle !== undefined && s.particle >= s.tokens.length) bad(['sentences', i, 'particle'], 'position hors de la phrase');
  });
  const slots = new Set<number>();
  lesson.quests.forEach((q, i) => {
    if (slots.has(q.slot)) bad(['quests', i, 'slot'], 'deux quêtes au même endroit');
    slots.add(q.slot);
    if (q.teaches && !lesson.grammar.some((g) => g.id === q.teaches)) bad(['quests', i, 'teaches'], `notion absente : ${q.teaches}`);
    q.steps.forEach((step, j) => {
      const at = ['quests', i, 'steps', j];
      if (step.type === 'conjugate') {
        if (!lesson.vocab.find((v) => v.id === step.vocab)?.group) bad(at, `verbe absent : ${step.vocab}`);
      } else if (step.type === 'choice') {
        if (step.answer >= step.options.length) bad(at, 'bonne réponse hors des choix');
      } else {
        const s = lesson.sentences.find((x) => x.id === step.sentence);
        if (!s) bad(at, `phrase absente : ${step.sentence}`);
        else if (step.type === 'particle' && s.particle === undefined) bad(at, 'cette phrase n’indique pas de particule');
      }
    });
  });
});

export const PackSchema = z.strictObject({
  format: z.literal(PACK_FORMAT), version: z.literal(1), id: Id, title: Short, lessons: z.array(Lesson).min(1).max(100),
}).superRefine((p, ctx) => {
  if (new Set(p.lessons.map((l) => l.id)).size !== p.lessons.length) ctx.addIssue({ code: 'custom', path: ['lessons'], message: 'leçon en double' });
});

export type Pack = z.infer<typeof PackSchema>;
export type LessonData = Pack['lessons'][number];
export type VocabItem = LessonData['vocab'][number];
export type KanjiItem = LessonData['kanji'][number];
export type GrammarItem = LessonData['grammar'][number];
export type QuestData = LessonData['quests'][number];
export type StepData = QuestData['steps'][number];
export type LineData = QuestData['intro'][number];
