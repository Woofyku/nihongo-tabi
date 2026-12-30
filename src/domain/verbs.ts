import { conjugate, isException, makesSense, type FormId, type Verb } from './conjugation';
import { shuffle, type Choice, type Rng } from './exercises';
import { toKana, toSurface } from './japanese';

export interface VerbWord extends Verb { fr: string }

/** Une ligne de tableau du groupe 1 : les sons devant ます, celui qui les remplace, la terminaison. */
export interface SoundRow { ends: readonly string[]; sound: string; tail: string }
export type SoundForm = 'te' | 'ta' | 'nai' | 'dictionary';
const TE_ROWS: readonly SoundRow[] = [
  { ends: ['い', 'ち', 'り'], sound: 'っ', tail: 'て' }, { ends: ['み', 'び', 'に'], sound: 'ん', tail: 'で' },
  { ends: ['し'], sound: 'し', tail: 'て' }, { ends: ['き'], sound: 'い', tail: 'て' }, { ends: ['ぎ'], sound: 'い', tail: 'で' },
];
/** Le passé se construit comme la forme en て : て devient た, で devient だ. */
const toPast = (s: string): string => s.replace(/て$/, 'た').replace(/で$/, 'だ');
/** Groupe 1 : le son devant ます décide de tout. En ない, chaque son en い passe en あ, et い devient わ ; dans le dictionnaire, il passe en う. */
export const SOUND_ROWS: Record<SoundForm, readonly SoundRow[]> = {
  te: TE_ROWS, ta: TE_ROWS.map((r) => ({ ...r, tail: toPast(r.tail) })),
  nai: [...'きか ぎが しさ ちた にな びば みま りら いわ'.split(' ')].map(([end, sound]) => ({ ends: [end!], sound: sound!, tail: 'ない' })),
  dictionary: [...'きく ぎぐ しす ちつ にぬ びぶ みむ りる いう'.split(' ')].map(([end, sound]) => ({ ends: [end!], sound: sound!, tail: '' })),
};

export const beforeMasu = (v: Verb): string => toKana(conjugate(v, 'masu').stem).at(-1) ?? '';
export const soundRow = (v: Verb, form: SoundForm): SoundRow | undefined => (v.group === 'godan' ? SOUND_ROWS[form].find((r) => r.ends.includes(beforeMasu(v))) : undefined);
export const isIku = (v: Verb): boolean => v.group === 'godan' && toKana(v.jp) === 'いく';

/** Verbes de même son en ます, mais dont la forme en て diffère : 起きます et 置きます. */
export function twins<T extends Verb>(v: Verb, all: readonly T[]): T[] {
  const say = (x: Verb, form: 'masu' | 'te'): string => toKana(conjugate(x, form).jp);
  return all.filter((x) => x.jp !== v.jp && say(x, 'masu') === say(v, 'masu') && say(x, 'te') !== say(v, 'te'));
}

export const groupNumber = (v: Verb): 1 | 2 | 3 => (v.group === 'godan' ? 1 : v.group === 'ichidan' ? 2 : 3);

/** Une part de la feuille « classement des verbes ». `sound` : le son devant ます, au groupe 1. `odd` : les exceptions du groupe 2. */
export interface SheetPart<T> { group: 1 | 2 | 3; sound?: string; odd?: true; verbs: T[] }
/** La feuille du cours : le groupe 1 son par son, le groupe 2, ses exceptions, puis le groupe 3. Chaque verbe y est une fois, dans l'ordre des leçons. */
export function sheetOf<T extends Verb>(verbs: readonly T[]): SheetPart<T>[] {
  const two = verbs.filter((v) => v.group === 'ichidan');
  return [
    ...[...'きぎみびりちいしに'].map((sound) => ({ group: 1 as const, sound, verbs: verbs.filter((v) => v.group === 'godan' && beforeMasu(v) === sound) })),
    { group: 2 as const, verbs: two.filter((v) => !isException(v)) }, { group: 2 as const, odd: true as const, verbs: two.filter(isException) },
    { group: 3 as const, verbs: verbs.filter((v) => groupNumber(v) === 3) },
  ].filter((p) => p.verbs.length);
}

export const isAru = (v: Verb): boolean => v.group === 'godan' && toKana(v.jp) === 'ある';
/** Verbe du groupe 1 qui ne suit pas la ligne de son tableau. */
export const breaksRow = (v: Verb, form: SoundForm): boolean => (form === 'nai' ? isAru(v) : form !== 'dictionary' && isIku(v));

/** De ます à て, à ない ou à la forme du dictionnaire, parmi les erreurs les plus fréquentes. */
export function makeSoundQuiz(v: VerbWord, form: SoundForm, rng: Rng): Choice {
  const { stem } = conjugate(v, 'masu');
  const { jp: answer, rule } = conjugate(v, form);
  // Ce que donnerait le groupe 1 : la base perd sa dernière syllabe, sauf si elle est dans la lecture du kanji.
  const cut = /[\]]$/.test(stem) || toKana(stem).length < 2 ? stem : stem.slice(0, -1);
  const end = beforeMasu(v), row = SOUND_ROWS[form].find((r) => r.ends.includes(end));
  const same = (): string[] => (v.group === 'godan' ? [isIku(v) ? `${cut}いて` : `${stem}て`] : v.group === 'ichidan' && row ? [cut + row.sound + row.tail] : []).map((x) => (form === 'ta' ? toPast(x) : x));
  const classic = {
    te: same, ta: same,
    nai: () => ({
      godan: isAru(v) ? ['あらない', 'ありない'] : end === 'い' ? [`${cut}あない`] : [`${stem}ない`],
      ichidan: row ? [cut + row.sound + row.tail] : [`${stem}らない`],
      suru: [`${v.jp.slice(0, -2)}さない`, `${v.jp}ない`], kuru: ['来[き]ない', '来[く]ない'],
    })[v.group],
    dictionary: () => ({
      godan: [`${stem}る`], ichidan: row ? [cut + row.sound, `${cut}る`] : [`${stem}う`, `${cut}う`], suru: [`${v.jp.slice(0, -2)}しる`, `${v.jp.slice(0, -2)}す`], kuru: ['来[き]る', '来[こ]る'],
    })[v.group],
  }[form]();
  const others = shuffle({ te: ['って', 'んで', 'いて', 'いで', 'きて', 'して'], ta: ['った', 'んだ', 'いた', 'いだ', 'きた', 'した'], nai: ['かない', 'らない', 'まない', 'わない', 'さない', 'たない'], dictionary: ['む', 'す', 'く', 'う', 'ぶ', 'つ'] }[form].map((x) => cut + x), rng);
  const wrong: string[] = [];
  for (const w of [...classic, ...others]) if (toKana(w) !== toKana(answer) && !wrong.some((x) => toKana(x) === toKana(w))) wrong.push(w);
  return { ask: `Mets ce verbe à la forme ${{ te: 'en て', ta: 'en た', nai: 'en ない', dictionary: 'du dictionnaire' }[form]}.`, prompt: conjugate(v, 'masu').jp, options: shuffle([answer, ...wrong.slice(0, 3)], rng), answer, explain: `${v.fr} : ${answer}. ${rule}` };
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
