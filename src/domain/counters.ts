import type { CounterItem, Example } from './pack';
import { shuffle, type Choice, type Rng } from './exercises';
import { toKana } from './japanese';
import { numberKana } from './numbers';

type Form = CounterItem['forms'][number];
/** Sons qui se remplacent dans les classificateurs : ほん, ぼん, ぽん. */
const ROWS = 'かが きぎ くぐ けげ こご さざ しじ すず せぜ そぞ ただ ちぢ つづ てで とど はばぱ ひびぴ ふぶぷ へべぺ ほぼぽ'.split(' ');

const base = (c: CounterItem): string => toKana(c.jp).replace(/^[〜～]/, '');
const regular = (c: CounterItem, f: Form): string | null => (/^[1-9]\d{0,4}$/.test(f.n) ? numberKana(Number(f.n)) + base(c) : null);

/** Vrai si la lecture n'est pas simplement « nombre + classificateur ». */
export const changesSound = (c: CounterItem, f: Form): boolean => regular(c, f) !== toKana(f.jp);

/** 〜つ compte presque tout et a ses propres nombres, ひとつ, ふたつ… : rien à signaler ligne par ligne. */
export const isGeneric = (c: CounterItem): boolean => base(c) === 'つ';

export function makeCounterQuiz(c: CounterItem, f: Form, rng: Rng): Choice {
  const answer = toKana(f.jp);
  const at = answer.length - base(c).length;
  const row = ROWS.find((r) => r.includes(base(c)[0]!) && r.includes(answer[at] ?? ' ')) ?? '';
  const slips = [...row].map((k) => answer.slice(0, at) + k + answer.slice(at + 1));
  const others = shuffle(c.forms.map((x) => toKana(x.jp)), rng);
  const right = [answer, ...(f.also ?? []).map(toKana)];
  const wrong = [...new Set([regular(c, f) ?? answer, ...slips, ...others])].filter((x) => !right.includes(x)).slice(0, 3);
  return { ask: `Comment dit-on ${f.n} avec ${c.jp} ?`, prompt: `${f.n} · ${c.fr}`, options: shuffle([answer, ...wrong], rng), answer, explain: `${f.jp} : ${f.n}, ${c.fr}.` };
}

/** Trouver le classificateur d'après la chose comptée. 〜つ se dit de presque tout : il n'est jamais proposé comme erreur. */
export function makeThingQuiz(c: CounterItem, thing: Example, all: readonly CounterItem[], rng: Rng): Choice {
  const rivals = shuffle(all.filter((x) => x.jp !== c.jp && x.things?.length && !isGeneric(x)), rng).slice(0, 3);
  const read = (x: CounterItem, n: string): string | undefined => x.forms.find((f) => f.n === n)?.jp;
  // Un même nombre pour toutes les réponses : seul le classificateur les distingue.
  const n = shuffle(c.forms.map((f) => f.n).filter((k) => rivals.every((x) => read(x, k))), rng)[0]!;
  const answer = read(c, n)!;
  return { ask: `Quel mot pour compter : ${thing.fr} ?`, prompt: `${thing.jp} · ${n}`, options: shuffle([answer, ...rivals.map((x) => read(x, n)!)], rng), answer, explain: `${thing.jp}, ${thing.fr} : on prend ${c.jp}, ${c.fr}.` };
}
