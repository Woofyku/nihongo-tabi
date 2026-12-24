import type { KanjiItem } from './pack';
import { shuffle, type Choice, type Rng } from './exercises';
import { toKana, toSurface } from './japanese';

export type KanjiAsk = 'sens' | 'lecture' | 'signe';

/** « た.べる » : la lecture du kanji, puis la partie qui reste en hiragana. */
export const splitReading = (r: string): [string, string] => { const [a, b = ''] = r.split('.'); return [a!, b]; };

/** Une question sur un kanji. Les mauvaises réponses viennent des autres kanji du cours. */
export function makeKanjiQuiz(k: KanjiItem, pool: readonly KanjiItem[], ask: KanjiAsk, rng: Rng): Choice {
  const others = shuffle(pool.filter((x) => x.char !== k.char && x.fr !== k.fr), rng);
  const pick = (answer: string, wrong: string[]): string[] => shuffle([answer, ...[...new Set(wrong)].filter((w) => w !== answer).slice(0, 3)], rng);
  const words = k.words ?? [];
  if (ask === 'lecture' && words.length) {
    const word = words[Math.floor(rng() * words.length)]!;
    const answer = toKana(word.jp), shown = toSurface(word.jp);
    // Des lectures de même fin et de longueur voisine : pour 火曜日, les autres jours. La réponse ne se devine pas à l'œil.
    const far = (r: string): number => (r.at(-1) === answer.at(-1) ? 0 : 3) + Math.abs(r.length - answer.length);
    const wrong = others.flatMap((x) => x.words ?? []).filter((w) => toSurface(w.jp) !== shown && toSurface(w.jp) !== toKana(w.jp)).map((w) => toKana(w.jp))
      .sort((a, b) => far(a) - far(b));
    return { ask: 'Comment se lit ce mot ?', prompt: shown, options: pick(answer, wrong), answer, explain: `${word.jp} : ${word.fr}.` };
  }
  const first = words[0];
  const explain = `${k.char} : ${k.fr}.${first ? ` Comme dans ${first.jp}, ${first.fr}.` : ''}`;
  return ask === 'signe'
    ? { ask: 'Quel kanji a ce sens ?', prompt: k.fr, options: pick(k.char, others.map((x) => x.char)), answer: k.char, explain }
    : { ask: 'Que veut dire ce kanji ?', prompt: k.char, options: pick(k.fr, others.map((x) => x.fr)), answer: k.fr, explain };
}
