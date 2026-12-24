import { shuffle, type Choice, type Rng } from './exercises';
import { toKana } from './japanese';
import { numberKana } from './numbers';

/** Les jours, dimanche en premier comme sur un calendrier japonais. Chacun porte un élément. */
export const DAYS = [
  { jp: '日曜日[にちようび]', sign: '日', fr: 'dimanche', of: 'soleil' }, { jp: '月曜日[げつようび]', sign: '月', fr: 'lundi', of: 'lune' }, { jp: '火曜日[かようび]', sign: '火', fr: 'mardi', of: 'feu' },
  { jp: '水曜日[すいようび]', sign: '水', fr: 'mercredi', of: 'eau' }, { jp: '木曜日[もくようび]', sign: '木', fr: 'jeudi', of: 'arbre' }, { jp: '金曜日[きんようび]', sign: '金', fr: 'vendredi', of: 'or, argent' },
  { jp: '土曜日[どようび]', sign: '土', fr: 'samedi', of: 'terre' },
] as const;
export const MONTHS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MONTHS = ['いち', 'に', 'さん', 'し', 'ご', 'ろく', 'しち', 'はち', 'く', 'じゅう', 'じゅういち', 'じゅうに'];
/** Avril, juillet et septembre : la lecture qu'on oublie. */
export const ODD_MONTHS = [4, 7, 9];
/** `m` de 1 à 12. */
export const monthJp = (m: number): string => `${m}月[${MONTHS[m - 1]!}がつ]`;

const OWN: Record<number, string> = { 1: 'ついたち', 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか', 14: 'じゅうよっか', 20: 'はつか', 24: 'にじゅうよっか' };
/** 17 et 19, 27 et 29 : しち et く, comme pour l'heure. */
const unit = (n: number): string => { const u = n % 10, ten = numberKana(n - u || 10); return n > 10 && u === 7 ? `${ten}しち` : n > 10 && u === 9 ? `${ten}く` : numberKana(n); };
export const dayKana = (n: number): string => OWN[n] ?? `${unit(n)}にち`;
export const dayJp = (n: number): string => `${n}日[${dayKana(n)}]`;
/** Le jour porte son propre nom, au lieu de nombre + にち. */
export const isOddDay = (n: number): boolean => n in OWN;
export const yearJp = (y: number): string => `${y}年[${numberKana(y).replace(/よん$/, 'よ')}ねん]`;
export const dateJp = (d: Date): string => `${yearJp(d.getFullYear())} ${monthJp(d.getMonth() + 1)} ${dayJp(d.getDate())} ${DAYS[d.getDay()]!.jp}`;

/** Avant, maintenant, après : le même modèle pour la semaine et le mois. */
export interface Around { name: string; before2: string; before: string; now: string; after: string; after2: string; every: string }
export const AROUND: readonly Around[] = [
  { name: 'Jour', before2: 'おととい', before: '昨日[きのう]', now: '今日[きょう]', after: '明日[あした]', after2: 'あさって', every: '毎日[まいにち]' },
  { name: 'Semaine', before2: '先々週[せんせんしゅう]', before: '先週[せんしゅう]', now: '今週[こんしゅう]', after: '来週[らいしゅう]', after2: '再来週[さらいしゅう]', every: '毎週[まいしゅう]' },
  { name: 'Mois', before2: '先々月[せんせんげつ]', before: '先月[せんげつ]', now: '今月[こんげつ]', after: '来月[らいげつ]', after2: '再来月[さらいげつ]', every: '毎月[まいつき]' },
  { name: 'Année', before2: 'おととし', before: '去年[きょねん]', now: '今年[ことし]', after: '来年[らいねん]', after2: '再来年[さらいねん]', every: '毎年[まいとし]' },
];
const WHEN: Record<string, Record<Exclude<keyof Around, 'name'>, string>> = {
  Jour: { before2: 'avant-hier', before: 'hier', now: 'aujourd’hui', after: 'demain', after2: 'après-demain', every: 'tous les jours' },
  Semaine: { before2: 'il y a deux semaines', before: 'la semaine dernière', now: 'cette semaine', after: 'la semaine prochaine', after2: 'dans deux semaines', every: 'toutes les semaines' },
  Mois: { before2: 'il y a deux mois', before: 'le mois dernier', now: 'ce mois-ci', after: 'le mois prochain', after2: 'dans deux mois', every: 'tous les mois' },
  Année: { before2: 'il y a deux ans', before: 'l’année dernière', now: 'cette année', after: 'l’année prochaine', after2: 'dans deux ans', every: 'tous les ans' },
};
export const STEPS = ['before2', 'before', 'now', 'after', 'after2', 'every'] as const;
export const aroundFr = (row: Around, step: (typeof STEPS)[number]): string => WHEN[row.name]![step];

/** Compter une durée, de la plus longue à la plus courte. Avec la semaine et le mois, 1, 6, 8 et 10 se contractent. */
const small = (list: string, tail: string): string[] => list.split(' ').map((x) => x + tail);
export interface Span { name: string; sign: string; ask: string; forms: string[]; note: string; example: [jp: string, fr: string]; /** Un an, deux ans. */ fr: [string, string] }
export const SPANS: readonly Span[] = [
  { name: 'Années', sign: '年間', ask: '何年間[なんねんかん]', forms: small('いち に さん よ ご ろく なな はち きゅう じゅう', 'ねん'), note: 'Avec 間[かん], on insiste sur la durée : 三年間[さんねんかん], pendant trois ans. Quatre ans : よねん, comme よじ et よにん.', example: ['二年間[にねんかん] ピアノを 習[なら]いました。', 'J’ai appris le piano pendant deux ans'], fr: ['an', 'ans'] },
  { name: 'Mois', sign: 'か月', ask: '何か月[なんかげつ]', forms: small('いっ に さん よん ご ろっ なな はっ きゅう じゅっ', 'かげつ'), note: 'À ne pas confondre : 1月[いちがつ] est janvier, いっかげつ dure un mois. Six mois se dit aussi 半年間[はんとしかん].', example: ['三[さん]か月[げつ] 休[やす]みました。', 'Je me suis arrêté·e trois mois'], fr: ['mois', 'mois'] },
  { name: 'Semaines', sign: '週間', ask: '何週間[なんしゅうかん]', forms: small('いっ に さん よん ご ろく なな はっ きゅう じゅっ', 'しゅうかん'), note: 'Toujours avec 間[かん]. 1, 8 et 10 se contractent : いっしゅうかん, はっしゅうかん, じゅっしゅうかん.', example: ['二週間[にしゅうかん] 待[ま]って ください。', 'Attendez deux semaines, s’il vous plaît'], fr: ['semaine', 'semaines'] },
  { name: 'Jours', sign: '日間', ask: '何日間[なんにちかん]', forms: ['いちにち', ...Array.from({ length: 9 }, (_, i) => `${OWN[i + 2]!}かん`)], note: 'Un jour se dit いちにち, sans 間[かん], et pas ついたち, qui est le premier du mois. Ensuite, on reprend le nom du jour et on ajoute 間[かん].', example: ['三日間[みっかかん] 雨[あめ]が 降[ふ]りました。', 'Il a plu pendant trois jours'], fr: ['jour', 'jours'] },
  { name: 'Heures', sign: '時間', ask: '何時間[なんじかん]', forms: small('いち に さん よ ご ろく しち はち く じゅう', 'じかん'), note: 'Sans 間[かん], c’est l’heure de la pendule : 二時[にじ], deux heures du matin ; 二時間[にじかん], pendant deux heures. Et demie : 一時間半[いちじかんはん].', example: ['バスで 四時間[よじかん] かかります。', 'Cela prend quatre heures en bus'], fr: ['heure', 'heures'] },
  { name: 'Minutes', sign: '分', ask: '何分[なんぷん]', forms: small('いっぷん にふん さんぷん よんぷん ごふん ろっぷん ななふん はっぷん きゅうふん じゅっぷん', ''), note: 'La durée et l’heure se disent pareil, 間[かん] n’est pas nécessaire. ふん devient ぷん avec 1, 3, 4, 6, 8 et 10.', example: ['駅[えき]まで 十分[じゅっぷん] 歩[ある]きます。', 'Je marche dix minutes jusqu’à la gare'], fr: ['minute', 'minutes'] },
];

export const spanFr = (s: Span, n: number): string => `${n} ${s.fr[n > 1 ? 1 : 0]}`;
/** Combien de fois : la période, に, puis le nombre de fois. */
export const OFTEN: readonly [jp: string, fr: string][] = [
  ['一日[いちにち]に 三回[さんかい]', 'trois fois par jour'], ['一週間[いっしゅうかん]に 一回[いっかい]', 'une fois par semaine'], ['一[いっ]か月[げつ]に 二回[にかい]', 'deux fois par mois'], ['一年[いちねん]に 四回[よんかい]', 'quatre fois par an'],
];

/** Six semaines au plus, qui commencent le dimanche. `null` avant le 1er et après le dernier jour. `month` de 1 à 12. */
export function monthGrid(year: number, month: number): (number | null)[] {
  const first = new Date(year, month - 1, 1).getDay(), last = new Date(year, month, 0).getDate();
  const cells: (number | null)[] = [...Array<null>(first).fill(null), ...Array.from({ length: last }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return cells;
}

// ---------- Exercices ----------
const options = (answer: string, wrong: string[], rng: Rng): string[] => shuffle([answer, ...[...new Set(wrong)].filter((w) => w !== answer).slice(0, 3)], rng);
/** Le jour dit comme un simple nombre, et les jours que l'oreille confond. */
const MIXED: Record<number, number[]> = { 2: [20, 3], 3: [8, 2], 4: [8, 14], 5: [6, 9], 6: [3, 5], 7: [9, 5], 8: [4, 3], 9: [5, 7], 1: [2, 10], 10: [1, 20], 14: [4, 24], 20: [2, 10], 24: [14, 4] };
export function makeDayQuiz(n: number, rng: Rng): Choice {
  const answer = dayKana(n), odd = isOddDay(n);
  const near = shuffle([n + 1, n - 1, n + 10, n - 10].filter((x) => x > 0 && x < 32), rng).map(dayKana);
  const wrong = [...(odd ? [`${numberKana(n)}にち`] : n % 10 === 7 || n % 10 === 9 ? [`${numberKana(n)}にち`] : [`${numberKana(n)}か`]), ...(MIXED[n] ?? []).map(dayKana), ...near];
  return { ask: 'Comment se lit ce jour du mois ?', prompt: `le ${n === 1 ? '1er' : n}`, options: options(answer, wrong, rng), answer, explain: `Le ${n === 1 ? '1er' : n} : ${answer}.${odd ? ' Ce jour a son propre nom.' : ''}` };
}
export function makeMonthQuiz(m: number, rng: Rng): Choice {
  const answer = toKana(monthJp(m)), slip: Record<number, string[]> = { 4: ['よんがつ', 'よがつ'], 7: ['なながつ'], 9: ['きゅうがつ'] };
  const wrong = [...(slip[m] ?? []), ...shuffle([1, 2, 11, 10, 3].map((d) => toKana(monthJp(((m + d - 1) % 12) + 1))), rng)];
  return { ask: 'Comment se dit ce mois ?', prompt: MONTHS_FR[m - 1]!, options: options(answer, wrong, rng), answer, explain: `${MONTHS_FR[m - 1]!} : ${monthJp(m)}.${ODD_MONTHS.includes(m) ? ' Une des trois lectures à retenir : しがつ, しちがつ, くがつ.' : ''}` };
}
export function makeAroundQuiz(row: Around, step: (typeof STEPS)[number], rng: Rng): Choice {
  const answer = row[step], fr = aroundFr(row, step);
  const wrong = [...shuffle(STEPS.filter((s) => s !== step).map((s) => row[s]), rng).slice(0, 2), ...shuffle(AROUND.filter((r) => r !== row).map((r) => r[step]), rng)];
  return { ask: 'Comment dit-on en japonais ?', prompt: fr, options: options(answer, wrong, rng), answer, explain: `${answer} : ${fr}.` };
}
/** Lectures que l'on entend aussi : ni la réponse, ni une erreur. */
const HEARD = ['ななじかん', 'よんふん', 'はちふん', 'はちしゅうかん', 'はちかげつ', 'くねん'];
/** Une durée : le nombre lu sans ses exceptions, et la date ou l'heure qui lui ressemble. */
export function makeSpanQuiz(s: Span, n: number, rng: Rng): Choice {
  const answer = s.forms[n - 1]!, plain = numberKana(n);
  const slip: Record<string, string[]> = { Années: [`${plain}ねん`, `${plain}とし`], Mois: [`${MONTHS[n - 1]!}がつ`, `${plain}かげつ`], Semaines: [`${plain}しゅうかん`, `${dayKana(n)}しゅうかん`], Jours: [dayKana(n), `${plain}にちかん`], Heures: [`${plain}じかん`, `${plain}じ`], Minutes: [`${plain}ふん`, `${plain}ぷん`] };
  const near = shuffle([n + 1, n - 1, n + 2, n - 2].filter((x) => x > 0 && x < 11), rng).map((x) => s.forms[x - 1]!);
  return { ask: 'Comment dit-on cette durée ?', prompt: spanFr(s, n), options: options(answer, [...slip[s.name]!, ...near].filter((x) => !HEARD.includes(x)), rng), answer, explain: `${spanFr(s, n)} : ${answer}.` };
}
/** Un repère de temps pris au hasard : jour, mois, ou « la semaine prochaine ». */
export function makeCalendarQuiz(rng: Rng, i: number): Choice {
  const pick = <T>(all: readonly T[]): T => all[Math.floor(rng() * all.length)]!;
  if (i % 4 === 1) return makeMonthQuiz(rng() < 0.5 ? pick(ODD_MONTHS) : 1 + Math.floor(rng() * 12), rng);
  if (i % 4 === 3) return makeAroundQuiz(pick(AROUND), pick(STEPS), rng);
  return makeDayQuiz(rng() < 0.7 ? Number(pick(Object.keys(OWN))) : 1 + Math.floor(rng() * 31), rng);
}
