import { shuffle, type Choice, type Rng } from './exercises';

export interface Time { h: number; m: number }
const HOURS = ['', 'いち', 'に', 'さん', 'よ', 'ご', 'ろく', 'しち', 'はち', 'く', 'じゅう', 'じゅういち', 'じゅうに'];
/** Les trois heures irrégulières, dites à tort comme un nombre ordinaire. */
const SLIPS: Record<number, string> = { 4: 'よんじ', 7: 'ななじ', 9: 'きゅうじ' };
const UNITS = ['', 'いっぷん', 'にふん', 'さんぷん', 'よんぷん', 'ごふん', 'ろっぷん', 'ななふん', 'はっぷん', 'きゅうふん'];
const TENS = ['', 'じゅう', 'にじゅう', 'さんじゅう', 'よんじゅう', 'ごじゅう'];

export const hourKana = (h: number): string => `${HOURS[h]!}じ`;
export function minuteKana(m: number): string {
  const ten = TENS[Math.floor(m / 10)]!;
  // じゅう perd son う devant ぷん : じゅっぷん.
  return m % 10 ? ten + UNITS[m % 10]! : `${ten.slice(0, -1)}っぷん`;
}
const say = (hour: string, m: number, minute = m ? minuteKana(m) : ''): string => (m ? `${hour} ${minute}` : hour);
export const timeKana = (h: number, m: number): string => say(hourKana(h), m);
export const digits = ({ h, m }: Time): string => `${h}:${String(m).padStart(2, '0')}`;

/** Autre façon courante : la demie, ou l'heure suivante « moins ». */
export const otherWay = (h: number, m: number): string | null =>
  (m === 30 ? `${hourKana(h)} はん` : m >= 45 ? `${hourKana((h % 12) + 1)} ${minuteKana(60 - m)}まえ` : null);

/** Un multiple de cinq trois fois sur quatre, comme sur une vraie montre. */
export function pickTime(rng: Rng): Time {
  const h = 1 + Math.floor(rng() * 12);
  return { h, m: rng() < 0.75 ? 5 * Math.floor(rng() * 12) : Math.floor(rng() * 60) };
}

/** ふん à la place de ぷん, et じゅうぷん au lieu de じゅっぷん. */
const slip = (m: number): string => {
  const right = minuteKana(m);
  if (m % 10 === 0) return right.replace('じゅっぷん', 'じゅうぷん');
  return right.endsWith('ぷん') ? right.replace('ぷん', 'ふん') : right.replace('ふん', 'ぷん');
};

export function makeClockQuiz(h: number, m: number, rng: Rng): Choice {
  const answer = timeKana(h, m);
  const classic = [...(SLIPS[h] ? [say(SLIPS[h], m)] : []), ...(m ? [say(hourKana(h), m, slip(m))] : [])];
  const near = shuffle([1, 2, 11, 10].map((d) => timeKana(((h + d - 1) % 12) + 1, m)), rng);
  const wrong = [...new Set([...classic, ...(m ? [timeKana(h, m >= 10 ? m - 5 : m + 5)] : []), ...near])].filter((x) => x !== answer).slice(0, 3);
  const why = [SLIPS[h] ? '4, 7 et 9 heures sont irrégulières : よじ, しちじ, くじ.' : '', m && m % 10 === 0 ? 'Les dizaines donnent じゅっぷん.' : ''].filter(Boolean).join(' ');
  const other = otherWay(h, m);
  return { ask: 'Quelle heure est-il ?', prompt: '', clock: { h, m }, options: shuffle([answer, ...wrong], rng), answer, explain: `${digits({ h, m })} : ${answer}.${other ? ` On dit aussi ${other}.` : ''}${why ? ` ${why}` : ''}` };
}
