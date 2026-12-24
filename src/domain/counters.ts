import type { CounterItem } from './pack';
import { shuffle, type Choice, type Rng } from './exercises';
import { toKana } from './japanese';

type Form = CounterItem['forms'][number];
const NUMBERS: Record<string, string> = { 1: 'いち', 2: 'に', 3: 'さん', 4: 'よん', 5: 'ご', 6: 'ろく', 7: 'なな', 8: 'はち', 9: 'きゅう', 10: 'じゅう' };
/** Sons qui se remplacent dans les classificateurs : ほん, ぼん, ぽん. */
const ROWS = 'かが きぎ くぐ けげ こご さざ しじ すず せぜ そぞ ただ ちぢ つづ てで とど はばぱ ひびぴ ふぶぷ へべぺ ほぼぽ'.split(' ');

const base = (c: CounterItem): string => toKana(c.jp).replace(/^[〜～]/, '');
const regular = (c: CounterItem, f: Form): string | null => (NUMBERS[f.n] ? NUMBERS[f.n] + base(c) : null);

/** Vrai si la lecture n'est pas simplement « nombre + classificateur ». */
export const changesSound = (c: CounterItem, f: Form): boolean => regular(c, f) !== toKana(f.jp);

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
