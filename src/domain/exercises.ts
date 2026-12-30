import type { GarmentId } from './clothes';
import { FORMS, FORM_IDS, conjugate, decoyStems, identifyForm, type FormId, type Verb } from './conjugation';
import type { Time } from './clock';
import { toKana, toSurface } from './japanese';
import type { QuizItem, ScaleItem, Scene } from './pack';

export type Rng = () => number;
export interface Result { ok: boolean; explain: string }

export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Mélange où un élément de poids 10 sort dix fois plus souvent en tête qu'un élément de poids 1. */
export const favour = <T>(items: readonly T[], weight: (item: T) => number, rng: Rng): T[] =>
  items.map((item) => ({ item, key: -Math.log(1 - rng()) / weight(item) })).sort((a, b) => a.key - b.key).map((x) => x.item);

const uniq = <T>(xs: T[]): T[] => [...new Set(xs)];

// ---------- Conjugaison ----------
export interface ConjugationExercise {
  verb: Verb; form: FormId; stems: string[]; endings: string[]; answer: { stem: string; ending: string; jp: string; rule: string };
}

export function makeConjugation(verb: Verb, form: FormId, rng: Rng): ConjugationExercise {
  const answer = conjugate(verb, form);
  const stems = uniq([answer.stem, ...shuffle(decoyStems(verb), rng)]).slice(0, 4);
  // L'erreur classique : て au lieu de で (et た / だ).
  const flip: Record<string, string> = { て: 'で', で: 'て', た: 'だ', だ: 'た' };
  const voiced = ['te', 'ta'].includes(FORMS[form].base) ? (flip[answer.ending[0]!] ?? '') + answer.ending.slice(1) : answer.ending;
  const others = shuffle(FORM_IDS.map((f) => conjugate(verb, f).ending), rng);
  const endings = uniq([answer.ending, voiced, ...others]).slice(0, 4);
  return { verb, form, stems: shuffle(stems, rng), endings: shuffle(endings, rng), answer };
}

export function checkConjugation(ex: ConjugationExercise, stem: string, ending: string): Result {
  const built = stem + ending;
  if (built === ex.answer.jp) return { ok: true, explain: ex.answer.rule };
  const other = identifyForm(ex.verb, built);
  const start = other ? `Tu as construit : ${FORMS[other].label} (${FORMS[other].use}). ` : `${built} n’existe pas. `;
  return { ok: false, explain: start + ex.answer.rule };
}

// ---------- Choix multiple ----------
export interface Choice { ask: string; prompt: string; options: string[]; answer: string; explain: string; scene?: Scene | undefined; clock?: Time | undefined; /** Un vêtement à montrer, ou un par réponse. */ photo?: GarmentId | undefined; photos?: GarmentId[] | undefined; /** À écouter : le texte confié à la voix. */ say?: string }
export const checkChoice = (c: Choice, picked: string): Result => ({ ok: picked === c.answer, explain: c.explain });

export const makeCourseQuiz = (q: QuizItem, rng: Rng): Choice =>
  ({ ask: q.ask, prompt: q.prompt, options: shuffle([q.answer, ...shuffle(q.wrong, rng).slice(0, 3)], rng), answer: q.answer, explain: q.explain, scene: q.scene });

/** Retrouver le mot de nuance : le français donne l'intensité. */
export function makeScaleQuiz(s: ScaleItem, row: number, rng: Rng): Choice {
  const { word = '', end, fr } = s.rows[row]!;
  const others = shuffle([...new Set([...s.rows.flatMap((r) => r.word ?? []), 'とても', 'すこし', 'あまり', 'ぜんぜん'])].filter((w) => w !== word), rng);
  return { ask: `Dis : « ${fr} »`, prompt: `${s.start} ＿＿ ${end}`, options: shuffle([word, ...others.slice(0, 3)], rng), answer: word, explain: `${s.start} ${word} ${end}${s.note ? ` ${s.note}` : ''}` };
}

interface Word { jp: string; fr: string; theme?: string | undefined }
/** Sens d'un mot, sans les précisions entre parenthèses. */
export const senses = (fr: string): string[] => fr.toLowerCase().replace(/\(.*?\)/g, '').split(/[,/]/).map((s) => s.trim()).filter(Boolean);

/** `jp` : trouver le sens d'un mot japonais. `fr` : trouver le mot japonais. */
export function makeWordQuiz(word: Word, pool: readonly Word[], from: 'jp' | 'fr', rng: Rng): Choice {
  const mine = senses(word.fr);
  const others = shuffle(pool.filter((w) => toKana(w.jp) !== toKana(word.jp) && !senses(w.fr).some((s) => mine.includes(s))), rng);
  const near = [...others.filter((w) => w.theme === word.theme), ...others.filter((w) => w.theme !== word.theme)];
  const show = (w: Word): string => (from === 'jp' ? w.fr : w.jp);
  return {
    ask: from === 'jp' ? 'Que veut dire ce mot ?' : 'Comment dit-on en japonais ?', prompt: from === 'jp' ? word.jp : word.fr,
    options: shuffle(uniq([word, ...near].map(show)).slice(0, 4), rng), answer: show(word), explain: `${word.jp} : ${word.fr}.`,
  };
}

// ---------- Phrases ----------
export interface Sentence {
  id: string; tokens: string[]; fr: string;
  /** Position de la particule à deviner. */
  particle?: number | undefined; distractors?: string[] | undefined; alternatives?: string[] | undefined; note?: string | undefined;
}
export interface OrderExercise { tiles: string[] }
export interface ParticleExercise { before: string[]; after: string[]; options: string[] }

export function makeOrder(s: Sentence, rng: Rng): OrderExercise {
  const all = [...s.tokens, ...(s.distractors ?? [])];
  let tiles = shuffle(all, rng);
  // Jamais déjà dans le bon ordre.
  if (s.tokens.every((t, i) => tiles[i] === t)) tiles = [...tiles.slice(1), tiles[0]!];
  return { tiles };
}

export function checkOrder(s: Sentence, picked: string[]): Result {
  const got = toSurface(picked.join(''));
  const ok = [s.tokens.join(''), ...(s.alternatives ?? [])].some((a) => toSurface(a) === got);
  return { ok, explain: s.note ?? 'En japonais, le verbe vient à la fin et chaque particule suit le mot qu’elle marque.' };
}

export const PARTICLES: Record<string, string> = {
  は: 'annonce le thème : « quant à… »', が: 'marque le sujet', を: 'marque l’objet de l’action',
  に: 'marque la destination, le moment ou le lieu où l’on se trouve', で: 'marque le lieu de l’action ou le moyen',
  へ: 'marque la direction', と: 'veut dire « avec » ou « et »', も: 'veut dire « aussi »',
  の: 'relie deux noms : « de »', から: 'veut dire « depuis »', まで: 'veut dire « jusqu’à »', や: 'veut dire « et, entre autres »', より: 'marque ce à quoi l’on compare : « plus… que »',
};
/** Particules parfois justes à la place de l'autre : ne jamais les opposer dans un même exercice. */
const AMBIGUOUS: Record<string, string> = {
  に: 'へはもまで', へ: 'にはもまで', は: 'がもをに', が: 'はもを', を: 'はもが', で: 'はもの', と: 'やもに', や: 'ともの', も: 'はがを', の: 'とや', から: 'はもをより', まで: 'にへはも', より: 'からもまでの',
};

export function makeParticle(s: Sentence, rng: Rng): ParticleExercise {
  if (s.particle === undefined) throw new Error('Phrase sans particule à deviner');
  const answer = s.tokens[s.particle]!;
  const banned = AMBIGUOUS[answer] ?? '';
  const pool = shuffle(Object.keys(PARTICLES).filter((p) => p !== answer && !banned.includes(p)), rng);
  return {
    before: s.tokens.slice(0, s.particle), after: s.tokens.slice(s.particle + 1),
    options: shuffle([answer, ...pool.slice(0, 3)], rng),
  };
}

export function checkParticle(s: Sentence, picked: string): Result {
  const answer = s.tokens[s.particle ?? -1] ?? '';
  return { ok: picked === answer, explain: `${answer} ${PARTICLES[answer] ?? 'est la particule attendue ici'}.` };
}
