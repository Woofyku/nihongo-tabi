import { shuffle, type Choice, type Rng } from './exercises';
import { toKana } from './japanese';
import { BASIC, VOICED, otherScript } from './kana';
import { speakable, speakableSign } from './speech';

interface Heard { jp: string; fr: string }
export type Listen = Choice & { say: string };
const uniq = <T>(a: T[]): T[] => [...new Set(a)];

/** Les sons à reconnaître. を se dit お, ぢ comme じ, づ comme ず : ils n'ont pas de son à eux. */
export const soundPool = (): string[] => [...BASIC, ...VOICED].flat().filter((k) => k && !'をぢづ'.includes(k));

/** Sons que l'oreille française mélange. */
const NEAR = 'かが きぎ くぐ けげ こご さざ しじち すずつ せぜ そぞ ただ ちしじ つすず てで とど はばぱ ひびぴ ふぶぷ へべぺ ほぼぽ らだ りに るうぬ れで ろど んむ やあ ゆよ よお わあ'.split(' ');

/** Un son, et le signe à retrouver. */
export function makeListenKana(kana: string, rng: Rng): Listen {
  const at = [...BASIC, ...VOICED].find((r) => r.includes(kana))!;
  const near = uniq([...NEAR.flatMap((g) => (g.includes(kana) ? [...g] : [])), ...shuffle(at.filter((k) => soundPool().includes(k)), rng), ...shuffle(soundPool(), rng)]).filter((k) => k !== kana);
  return { ask: 'Quel son entends-tu ?', prompt: '', say: speakableSign(kana), options: shuffle([kana, ...near.slice(0, 3)], rng), answer: kana, explain: `${kana}, ${otherScript(kana)} en katakana.` };
}

/** Plus deux mots partagent de sons à la même place, plus ils se confondent à l'oreille. */
function likeness(a: string, b: string): number {
  const pairs = (s: string): string[] => [...s].map((c, i) => c + (s[i + 1] ?? ''));
  const other = [...pairs(b), ...b];
  return [...pairs(a), ...a].filter((p) => { const i = other.indexOf(p); if (i >= 0) other.splice(i, 1); return i >= 0; }).length - Math.abs(a.length - b.length);
}

/** Un mot entendu : retrouver comment il s'écrit, ou ce qu'il veut dire. */
export function makeListenWord(word: Heard, pool: readonly Heard[], to: 'kana' | 'fr', rng: Rng): Listen {
  const sound = toKana(word.jp), others = shuffle(pool.filter((w) => toKana(w.jp) !== sound && w.fr !== word.fr), rng);
  const near = to === 'kana' ? [...others].sort((a, b) => likeness(toKana(b.jp), sound) - likeness(toKana(a.jp), sound)) : others;
  const show = (w: Heard): string => (to === 'kana' ? toKana(w.jp) : w.fr);
  return { ask: to === 'kana' ? 'Quel mot entends-tu ?' : 'Que veut dire ce mot ?', prompt: '', say: speakable(word.jp), options: shuffle(uniq([word, ...near].map(show)).slice(0, 4), rng), answer: show(word), explain: `${word.jp} : ${word.fr}.` };
}

/** Une phrase entendue, et sa traduction. */
export function makeListenPhrase(phrase: Heard, pool: readonly Heard[], rng: Rng): Listen {
  const others = shuffle(uniq(pool.map((p) => p.fr)).filter((fr) => fr !== phrase.fr), rng);
  return { ask: 'Que dit cette phrase ?', prompt: '', say: speakable(phrase.jp), options: shuffle([phrase.fr, ...others.slice(0, 3)], rng), answer: phrase.fr, explain: `${phrase.jp} ${phrase.fr}` };
}
