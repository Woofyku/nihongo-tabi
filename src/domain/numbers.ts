import { shuffle, type Choice, type Rng } from './exercises';

const DIGITS = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
const HUNDREDS: Record<number, string> = { 1: 'ひゃく', 3: 'さんびゃく', 6: 'ろっぴゃく', 8: 'はっぴゃく' };
const THOUSANDS: Record<number, string> = { 1: 'せん', 3: 'さんぜん', 8: 'はっせん' };

/** Lecture courante d'un nombre entier, jusqu'à 99 999 999. */
export function numberKana(n: number): string {
  if (n === 0) return 'ゼロ';
  if (n >= 10_000) return `${numberKana(Math.floor(n / 10_000))}まん${n % 10_000 ? numberKana(n % 10_000) : ''}`;
  const [t, h, d, u] = [Math.floor(n / 1000), Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, n % 10];
  return (t ? THOUSANDS[t] ?? `${DIGITS[t]}せん` : '') + (h ? HUNDREDS[h] ?? `${DIGITS[h]}ひゃく` : '')
    + (d ? `${d === 1 ? '' : DIGITS[d]}じゅう` : '') + DIGITS[u];
}

export function makeNumberQuiz(n: number, max: number, rng: Rng): Choice {
  const swapped = Number([...String(n)].reverse().join(''));
  const near = shuffle([swapped, n + 1, n - 1, n + 10, n - 10, n + 2, n + 20, n - 2, n * 10], rng);
  const wrong = [...new Set(near)].filter((x) => x !== n && x > 0 && x <= Math.max(max, 20)).slice(0, 3);
  const answer = numberKana(n);
  return { ask: 'Comment se lit ce nombre ?', prompt: String(n), options: shuffle([answer, ...wrong.map(numberKana)], rng), answer, explain: `${n} : ${answer}.` };
}
