import { conjugate, isException, makesSense, type FormId, type Verb } from './conjugation';
import { shuffle, type Choice, type Rng } from './exercises';
import { toKana, toSurface } from './japanese';

export interface VerbWord extends Verb { fr: string }

/** Forme en て du groupe 1 : le son devant ます décide de tout. */
export const TE_ROWS = [
  { ends: ['い', 'ち', 'り'], sound: 'っ', te: 'て' }, { ends: ['み', 'び', 'に'], sound: 'ん', te: 'で' },
  { ends: ['し'], sound: 'し', te: 'て' }, { ends: ['き'], sound: 'い', te: 'て' }, { ends: ['ぎ'], sound: 'い', te: 'で' },
] as const;
export type TeRow = (typeof TE_ROWS)[number];

export const beforeMasu = (v: Verb): string => toKana(conjugate(v, 'masu').stem).at(-1) ?? '';
export const teRow = (v: Verb): TeRow | undefined => (v.group === 'godan' ? TE_ROWS.find((r) => (r.ends as readonly string[]).includes(beforeMasu(v))) : undefined);
export const isIku = (v: Verb): boolean => v.group === 'godan' && toKana(v.jp) === 'いく';

/** Verbes de même son en ます, mais dont la forme en て diffère : 起きます et 置きます. */
export function twins<T extends Verb>(v: Verb, all: readonly T[]): T[] {
  const say = (x: Verb, form: 'masu' | 'te'): string => toKana(conjugate(x, form).jp);
  return all.filter((x) => x.jp !== v.jp && say(x, 'masu') === say(v, 'masu') && say(x, 'te') !== say(v, 'te'));
}

export const groupNumber = (v: Verb): 1 | 2 | 3 => (v.group === 'godan' ? 1 : v.group === 'ichidan' ? 2 : 3);

/** De ます à て, parmi les erreurs les plus fréquentes. */
export function makeTeQuiz(v: VerbWord, rng: Rng): Choice {
  const { stem } = conjugate(v, 'masu');
  const { jp: answer, rule } = conjugate(v, 'te');
  // Ce que donnerait le groupe 1 : la base perd sa dernière syllabe, sauf si elle est dans la lecture du kanji.
  const cut = /[\]]$/.test(stem) || toKana(stem).length < 2 ? stem : stem.slice(0, -1);
  const row = TE_ROWS.find((r) => (r.ends as readonly string[]).includes(beforeMasu(v)));
  const classic = v.group === 'godan' ? [isIku(v) ? `${cut}いて` : `${stem}て`] : v.group === 'ichidan' && row ? [cut + row.sound + row.te] : [];
  const others = shuffle(['って', 'んで', 'いて', 'いで', 'きて', 'して'].map((x) => cut + x), rng);
  const wrong: string[] = [];
  for (const w of [...classic, ...others]) if (toKana(w) !== toKana(answer) && !wrong.some((x) => toKana(x) === toKana(w))) wrong.push(w);
  return { ask: 'Mets ce verbe à la forme en て.', prompt: conjugate(v, 'masu').jp, options: shuffle([answer, ...wrong.slice(0, 3)], rng), answer, explain: `${v.fr} : ${answer}. ${rule}` };
}

export function makeGroupQuiz(v: VerbWord): Choice {
  const masu = conjugate(v, 'masu').jp, end = beforeMasu(v), n = groupNumber(v);
  const why = n === 3 ? 'le groupe 3 ne contient que します, ses composés et 来[き]ます.'
    : n === 1 ? `le son devant ます est ${end}, de la famille de い.`
      : isException(v) ? `c’est une exception. Le son ${end} fait penser au groupe 1, il faut l’apprendre par cœur.` : `le son devant ます est ${end}, de la famille de え.`;
  return { ask: 'À quel groupe appartient ce verbe ?', prompt: masu, options: ['Groupe 1', 'Groupe 2', 'Groupe 3'], answer: `Groupe ${n}`, explain: `${masu}, ${v.fr} : groupe ${n}, ${why}` };
}

/**
 * Le verbe que les exemples emploient à cette forme, sinon le dernier de la liste. On suit l'ordre des phrases, d'abord avec les kanji (来て n'est pas 着て).
 * Le mot entier doit correspondre, espaces du cours mis à part : いに 行きます n'est pas dans 買いに 行きます.
 */
export function verbInExamples(verbs: readonly Verb[], form: FormId, examples: readonly string[]): Verb | undefined {
  const usable = verbs.filter((v) => makesSense(v, form));
  for (const write of [toSurface, toKana]) for (const x of examples) {
    const words = write(x).split(/[ 、。]/);
    const starts = words.map((_, i) => words.slice(i).join(''));
    const found = usable.find((v) => { const said = write(conjugate(v, form).jp).replaceAll(' ', ''); return starts.some((t) => t.startsWith(said)); });
    if (found) return found;
  }
  return verbs.at(-1);
}
