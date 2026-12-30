import { z } from 'zod';
import { GARMENT_IDS } from './clothes';
import { shuffle, type Choice, type Rng } from './exercises';
import { SCENES } from './pack';

/** Le défi à deux : ce que les téléphones s'échangent par le relais (deploy/defi/relais.mjs). Tout ce qui arrive est vérifié ici avant d'être affiché. */
const text = (max: number) => z.string().max(max);
const Question = z.object({
  ask: text(200), prompt: text(300), options: z.array(text(300)).min(2).max(6), answer: text(300), explain: text(500),
  scene: z.enum(SCENES).optional(), photo: z.enum(GARMENT_IDS).optional(), photos: z.array(z.enum(GARMENT_IDS)).max(6).optional(),
  clock: z.object({ h: z.int().min(0).max(23), m: z.int().min(0).max(59) }).optional(),
}).refine((q) => q.options.includes(q.answer), 'réponse absente des choix');
const Side = z.object({ score: z.int(), here: z.boolean(), answered: z.boolean(), again: z.boolean(), choice: text(300).optional(), ms: z.number().optional(), ok: z.boolean().optional(), gain: z.int().optional() });
export const ViewSchema = z.object({
  phase: z.enum(['attente', 'pret', 'question', 'reponse', 'fin', 'parti']), game: z.int(), index: z.int(), total: z.int(), left: z.number(), limit: z.number(),
  me: Side, them: Side.nullable(), question: Question.optional(),
});
export type DuelView = z.infer<typeof ViewSchema>;
export type DuelQuestion = z.infer<typeof Question>;
export const readView = (raw: string): DuelView | undefined => { try { return ViewSchema.safeParse(JSON.parse(raw)).data; } catch { return undefined; } };

export const DUEL_LENGTH = 10;
/** Les questions d'une partie : à choix seulement, jamais à l'oreille, jamais deux fois la même. */
export function duelQuestions(all: readonly Choice[], rng: Rng, count = DUEL_LENGTH): DuelQuestion[] {
  const kept = new Map<string, DuelQuestion>();
  for (const c of all) { const q = c.say ? undefined : Question.safeParse(c).data; if (q) kept.set(`${q.ask}|${q.prompt}|${q.scene ?? ''}|${q.photo ?? ''}`, q); }
  return shuffle([...kept.values()], rng).slice(0, count);
}

/** Un code tapé, collé ou venu d'un lien : quatre chiffres, sinon rien. */
export const codeIn = (typed: string): string | undefined => /(?:^|\D)(\d{4})\D*$/.exec(typed)?.[1];
export const seconds = (ms: number): string => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;

/** Ce que l'on dit de la manche : qui a répondu juste, et qui a été le plus rapide. */
export function roundLine({ me, them }: Pick<DuelView, 'me' | 'them'>): string {
  const [mine, theirs] = [me.ok, them?.ok], gap = seconds(Math.max(100, Math.abs((me.ms ?? 0) - (them?.ms ?? 0))));
  if (mine && theirs) return me.ms === them!.ms ? 'Juste tous les deux, exactement en même temps' : (me.gain ?? 0) > (them!.gain ?? 0) ? `Juste tous les deux, et tu as été plus rapide de ${gap}` : `Juste tous les deux, l’autre a été plus rapide de ${gap}`;
  if (mine) return `Juste en ${seconds(me.ms!)}, et l’autre ${them?.choice === undefined ? 'n’a pas répondu' : 's’est trompé'}`;
  const slip = me.choice === undefined ? 'Temps écoulé' : 'Pas encore';
  return theirs ? `${slip}. L’autre a trouvé en ${seconds(them!.ms!)}` : `${slip}. L’autre non plus`;
}
export const outcome = ({ me, them }: Pick<DuelView, 'me' | 'them'>): string => (me.score > (them?.score ?? 0) ? 'Gagné !' : me.score < (them?.score ?? 0) ? 'Perdu' : 'Égalité');
