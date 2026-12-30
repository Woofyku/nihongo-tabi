import { adjective } from './adjectives';
import { hourKana } from './clock';
import { conjugate, type Verb } from './conjugation';
import { SPANS } from './calendar';
import type { DemoId } from './pack';
import { SOUND_ROWS, soundRow, type SoundForm } from './verbs';

/** Ce que l'on dit de la scène : la phrase en morceaux, pour surligner celui qui vient de changer. */
export interface Line { parts: string[]; fr: string }
const line = (fr: string, ...parts: string[]): Line => ({ parts, fr });

export interface Demo { id: string; sign: string; name: string; about: string }
/** Dans l'ordre du cours. */
export const DEMOS: readonly Demo[] = [
  { id: 'distance', sign: 'これ', name: 'Près ou loin', about: 'これ, それ, あれ et leurs familles' },
  { id: 'positions', sign: '上[うえ]', name: 'Où est le chat ?', about: 'Les positions, います et あります' },
  { id: 'aller', sign: '来[き]ます', name: 'Aller, venir, rentrer', about: 'Tout dépend d’où tu es' },
  { id: 'voyage', sign: 'で', name: 'En route', about: 'で, と et に dans une même phrase' },
  { id: 'cadeau', sign: 'もらう', name: 'Donner, recevoir', about: 'Une scène, deux façons de la dire' },
  { id: 'duree', sign: '時間[じかん]', name: 'De quand à quand', about: 'から, まで et les durées' },
  { id: 'machine', sign: 'て', name: 'La machine à verbes', about: 'De ます à て, ない, た et au dictionnaire' },
  { id: 'moment', sign: 'て いる', name: 'Avant, pendant, après', about: 'Le verbe suit le temps qui passe' },
  { id: 'comparer', sign: 'より', name: 'Le plus grand', about: 'より, の ほうが, どちらも' },
  { id: 'devenir', sign: 'なる', name: 'Les saisons', about: 'く なります ou に なります' },
  { id: 'air', sign: 'そう', name: 'Ça a l’air bon', about: 'Avoir l’air, être, avoir avoir été' },
  { id: 'habits', sign: '着[き]ます', name: 'Le corps à habiller', about: 'Un verbe par endroit du corps' },
];
/** `machine-nai` : la machine, réglée sur ない. */
export function demoOf(id: DemoId): { demo: Demo; start: string } | undefined {
  const [name, start = ''] = id.split('-'), demo = DEMOS.find((d) => d.id === name);
  return demo && { demo, start };
}

// ---------- Où est le chat ? ----------
export const SPOTS = [
  { id: 'ue', jp: '上[うえ]', fr: 'sur' }, { id: 'shita', jp: '下[した]', fr: 'sous' }, { id: 'naka', jp: '中[なか]', fr: 'dans' }, { id: 'mae', jp: '前[まえ]', fr: 'devant' },
  { id: 'ushiro', jp: '後[うし]ろ', fr: 'derrière' }, { id: 'yoko', jp: '横[よこ]', fr: 'à côté de' }, { id: 'aida', jp: '間[あいだ]', fr: 'entre' },
] as const;
export type Spot = (typeof SPOTS)[number]['id'];
export function spotLine(id: Spot, who: 'cat' | 'ball'): Line {
  const s = SPOTS.find((x) => x.id === id)!, cat = who === 'cat';
  return line(`${cat ? 'Le chat' : 'La balle'} est ${s.fr} la boîte${id === 'aida' ? ' et l’arbre' : ''}.`, cat ? 'ねこは' : 'ボールは', id === 'aida' ? 'はこと 木[き]の' : 'はこの', `${s.jp}に`, cat ? 'います。' : 'あります。');
}

// ---------- これ, それ, あれ ----------
export type Where = 'me' | 'you' | 'far';
const FAMILY = { thing: ['これ', 'それ', 'あれ'], noun: ['この 本[ほん]', 'その 本[ほん]', 'あの 本[ほん]'], place: ['ここ', 'そこ', 'あそこ'] } as const;
export type Family = keyof typeof FAMILY;
/** Ma phrase, et le mot que chacun emploie : la même chose est これ pour l'un, それ pour l'autre. */
export function thingLine(where: Where, family: Family): { line: Line; mine: string; yours: string } {
  const words = FAMILY[family], n = { me: 0, you: 1, far: 2 }[where], mine = words[n]!, yours = words[[1, 0, 2][n]!]!;
  const at = ['ici, près de moi', 'là, près de toi', 'là-bas'][n]!, beside = ['', ', près de toi,', ', là-bas,'][n]!;
  return { mine, yours, line: family === 'thing' ? line(['Ceci est un livre.', 'Cela, près de toi, est un livre.', 'Ça, là-bas, c’est un livre.'][n]!, `${mine}は`, '本[ほん]です。')
    : family === 'noun' ? line(`Ce livre${beside} est à moi.`, mine.split(' ')[0]!, '本[ほん]は', 'わたしの です。') : line(`Le livre est ${at}.`, '本[ほん]は', `${mine}に`, 'あります。') };
}

// ---------- En route ----------
export const TRIPS = {
  how: [{ id: 'bus', name: 'バス', jp: 'バスで', fr: 'en bus' }, { id: 'train', name: '電車[でんしゃ]', jp: '電車[でんしゃ]で', fr: 'en train' }, { id: 'bike', name: 'じてんしゃ', jp: 'じてんしゃで', fr: 'à vélo' }, { id: 'walk', name: 'あるいて', jp: 'あるいて', fr: 'à pied' }],
  where: [{ id: 'umi', name: '海[うみ]', fr: 'à la mer' }, { id: 'yama', name: '山[やま]', fr: 'à la montagne' }, { id: 'gakkou', name: '学校[がっこう]', fr: 'à l’école' }],
} as const;
export type How = (typeof TRIPS)['how'][number]['id'];
export type Goal = (typeof TRIPS)['where'][number]['id'];
export function tripLine(how: How, where: Goal, friend: boolean): Line {
  const h = TRIPS.how.find((x) => x.id === how)!, w = TRIPS.where.find((x) => x.id === where)!;
  return line(`Je vais ${w.fr} ${h.fr}${friend ? ', avec un ami' : ''}.`, 'わたしは', friend ? 'ともだちと' : '', h.jp, `${w.name}に`, '行[い]きます。');
}

// ---------- Aller, venir, rentrer ----------
export const GOING = [
  { id: 'iku', name: '行[い]きます', to: '海[うみ]に', fr: 'Mon ami va à la mer.', why: 'Il s’éloigne d’ici.' }, { id: 'kuru', name: '来[き]ます', to: 'ここに', fr: 'Mon ami vient ici.', why: 'Il s’approche de moi.' }, { id: 'kaeru', name: '帰[かえ]ります', to: '家[いえ]に', fr: 'Mon ami rentre chez lui.', why: 'Il retourne chez lui.' },
] as const;
export type Going = (typeof GOING)[number]['id'];
export const goingLine = (id: Going): Line => { const g = GOING.find((x) => x.id === id)!; return line(g.fr, 'ともだちは', g.to, `${g.name}。`); };

// ---------- Donner, recevoir ----------
export const ACTS = [
  { id: 'hana', name: 'Une fleur', jp: '花[はな]を', give: 'あげます', take: 'もらいます', fr: ['Haru offre une fleur à Yuki.', 'Yuki reçoit une fleur de Haru.'] },
  { id: 'hon', name: 'Un livre prêté', jp: '本[ほん]を', give: '貸[か]します', take: '借[か]ります', fr: ['Haru prête un livre à Yuki.', 'Yuki emprunte un livre à Haru.'] },
  { id: 'nihongo', name: 'Le japonais', jp: '日本語[にほんご]を', give: '教[おし]えます', take: '習[なら]います', fr: ['Haru enseigne le japonais à Yuki.', 'Yuki apprend le japonais avec Haru.'] },
] as const;
export type Act = (typeof ACTS)[number]['id'];
export function actLine(id: Act, side: 'giver' | 'taker'): Line {
  const a = ACTS.find((x) => x.id === id)!;
  return side === 'giver' ? line(a.fr[0], 'ハルさんは', 'ユキさんに', a.jp, `${a.give}。`) : line(a.fr[1], 'ユキさんは', 'ハルさんに', a.jp, `${a.take}。`);
}

// ---------- De quand à quand ----------
const NUMBERS = ' 一 二 三 四 五 六 七 八 九 十 十一 十二'.split(' ');
const hour = (n: number): string => `${NUMBERS[n]!}時[${hourKana(n)}]`;
/** De une heure de l'après-midi à minuit : toutes les heures difficiles y passent. */
export function durationLine(from: number, to: number, mode: 'clock' | 'span'): Line {
  const n = to - from, long = n === 11 ? 'じゅういちじかん' : SPANS.find((s) => s.name === 'Heures')!.forms[n - 1]!, fr = (h: number): string => (h === 12 ? 'minuit' : `${h + 12} h`);
  return mode === 'clock' ? line(`J’étudie de ${fr(from)} à ${fr(to)}.`, `${hour(from)}から`, `${hour(to)}まで`, '勉強[べんきょう]します。')
    : line(`J’étudie pendant ${n} heure${n > 1 ? 's' : ''}.`, `${NUMBERS[n]!}時間[${long}]`, '勉強[べんきょう]します。');
}

// ---------- Avant, pendant, après ----------
export const BUILDS = [
  { id: 'coffee', jp: 'コーヒー', verb: { jp: '飲[の]む', group: 'godan' }, a: 'un café', the: 'le café', act: 'boire', done: 'bu', agreed: 'bu' },
  { id: 'cake', jp: 'ケーキ', verb: { jp: '食[た]べる', group: 'ichidan' }, a: 'un gâteau', the: 'le gâteau', act: 'manger', done: 'mangé', agreed: 'mangé' },
  { id: 'letter', jp: '手紙[てがみ]', verb: { jp: '書[か]く', group: 'godan' }, a: 'une lettre', the: 'la lettre', act: 'écrire', done: 'écrit', agreed: 'écrite' },
] as const satisfies readonly { id: string; jp: string; verb: Verb; a: string; the: string; act: string; done: string; agreed: string }[];
export type Build = (typeof BUILDS)[number]['id'];
export type When = 'before' | 'now' | 'after';
export const WHEN: Record<When, string> = { before: 'これから', now: '今[いま]', after: 'もう' };
export function whenLine(id: Build, when: When, noun: boolean): Line {
  const b = BUILDS.find((x) => x.id === id)!, form = (f: 'masu' | 'mashita' | 'dictionary' | 'te' | 'ta'): string => conjugate(b.verb, f).jp;
  const busy = `en train ${/^é/.test(b.act) ? 'd’' : 'de '}${b.act}`, le = `L${b.the.slice(1)}`;
  return noun ? line({ before: `${le} que je vais ${b.act}`, now: `${le} que je suis ${busy}`, after: `${le} que j’ai déjà ${b.agreed}` }[when], WHEN[when], { before: form('dictionary'), now: `${form('te')} いる`, after: form('ta') }[when], b.jp)
    : line({ before: `Je vais ${b.act} ${b.a}.`, now: `Je suis ${busy} ${b.a}.`, after: `J’ai déjà ${b.done} ${b.the}.` }[when], WHEN[when], `${b.jp}を`, `${{ before: form('masu'), now: `${form('te')} います`, after: form('mashita') }[when]}。`);
}

// ---------- Comparer ----------
/** `side` : positif si le chien est le plus grand, négatif si c'est le chat, zéro à égalité. */
export function compareLine(side: number, asked: boolean): Line {
  const [big, small, le, que] = side > 0 ? ['いぬ', 'ねこ', 'Le chien', 'le chat'] : ['ねこ', 'いぬ', 'Le chat', 'le chien'], end = '大[おお]きいです。';
  if (!side) return line('Les deux sont grands.', 'どちらも', '', end);
  return asked ? line(`C’est ${le!.toLowerCase()} le plus grand.`, `${big}の`, 'ほうが', end) : line(`${le} est plus grand que ${que}.`, `${big}は`, `${small}より`, end);
}

// ---------- Devenir ----------
export const SEASONS = [
  { id: 'haru', jp: '春[はる]', adj: ['暖[あたた]かい', 'i'], fr: 'C’est le printemps. Il s’est mis à faire doux.' }, { id: 'natsu', jp: '夏[なつ]', adj: ['暑[あつ]い', 'i'], fr: 'C’est l’été. Il s’est mis à faire chaud.' },
  { id: 'aki', jp: '秋[あき]', adj: ['涼[すず]しい', 'i'], fr: 'C’est l’automne. Il s’est mis à faire frais.' }, { id: 'fuyu', jp: '冬[ふゆ]', adj: ['寒[さむ]い', 'i'], fr: 'C’est l’hiver. Il s’est mis à faire froid.' },
  { id: 'asa', jp: '朝[あさ]', adj: ['にぎやか', 'na'], fr: 'Le matin est arrivé. La rue s’est animée.' }, { id: 'yoru', jp: '夜[よる]', adj: ['静[しず]か', 'na'], fr: 'La nuit est tombée. Tout est devenu calme.' },
] as const;
export type Season = (typeof SEASONS)[number]['id'];
export function seasonLine(id: Season): Line & { from: string; to: string; end: string } {
  const s = SEASONS.find((x) => x.id === id)!, [jp, kind] = s.adj, made = adjective(jp, kind, 'naru'), end = kind === 'i' ? 'く' : 'に';
  return { ...line(s.fr, `${s.jp}に`, 'なりました。', `${made.stem}${end}`, 'なりました。'), from: kind === 'i' ? jp : `${jp} [な]`, to: made.stem, end };
}

// ---------- Avoir l'air ----------
export const TASTES = [
  { id: 'cake', name: 'Un gâteau', jp: 'ケーキ', adj: 'おいしい', acts: ['Regarder', 'Goûter', 'Finir'], fr: ['Ce gâteau a l’air bon.', 'Ce gâteau est bon.', 'Ce gâteau était bon.'] },
  { id: 'bag', name: 'Un sac', jp: 'かばん', adj: '重[おも]い', acts: ['Regarder', 'Soulever', 'Reposer'], fr: ['Ce sac a l’air lourd.', 'Ce sac est lourd.', 'Ce sac était lourd.'] },
  { id: 'test', name: 'Un devoir', jp: '宿題[しゅくだい]', adj: '難[むずか]しい', acts: ['Regarder', 'Commencer', 'Finir'], fr: ['Ce devoir a l’air difficile.', 'Ce devoir est difficile.', 'Ce devoir était difficile.'] },
] as const;
export type Taste = (typeof TASTES)[number]['id'];
export function tasteLine(id: Taste, step: 0 | 1 | 2): Line {
  const t = TASTES.find((x) => x.id === id)!;
  return line(t.fr[step], 'この', `${t.jp}は`, `${adjective(t.adj, 'i', (['sou', 'desu', 'katta'] as const)[step]).jp}。`);
}

// ---------- La machine à verbes ----------
/** Un verbe par son : le tableau du groupe 1 y passe en entier, puis les groupes 2 et 3. */
export const VERBS: readonly (Verb & { fr: string })[] = [
  { jp: '飲[の]む', group: 'godan', fr: 'boire' }, { jp: '書[か]く', group: 'godan', fr: 'écrire' }, { jp: '買[か]う', group: 'godan', fr: 'acheter' }, { jp: '遊[あそ]ぶ', group: 'godan', fr: 's’amuser' },
  { jp: '待[ま]つ', group: 'godan', fr: 'attendre' }, { jp: '帰[かえ]る', group: 'godan', fr: 'rentrer' }, { jp: '泳[およ]ぐ', group: 'godan', fr: 'nager' }, { jp: '話[はな]す', group: 'godan', fr: 'parler' },
  { jp: '行[い]く', group: 'godan', fr: 'aller' }, { jp: '食[た]べる', group: 'ichidan', fr: 'manger' }, { jp: 'する', group: 'suru', fr: 'faire' }, { jp: '来[く]る', group: 'kuru', fr: 'venir' },
];
export interface Steps { keep: string; from: string; to: string; end: string; why: string }
/** De la forme en ます à une autre : ce qui reste, le son qui change, la fin qui arrive. */
export function buildSteps(verb: Verb, form: SoundForm): Steps {
  const polite = conjugate(verb, 'masu').stem, made = conjugate(verb, form), dict = form === 'dictionary';
  const same = (why: string): Steps => ({ keep: polite, from: '', to: '', end: made.ending, why });
  if (verb.group === 'ichidan') return same(`Groupe 2 : rien ne change, on ajoute ${made.ending}.`);
  if (verb.group !== 'godan') return { keep: '', from: polite, to: made.stem, end: made.ending, why: polite === made.stem ? `Groupe 3 : ${polite} reste, on ajoute ${made.ending}.` : `Groupe 3, à retenir : ${polite} devient ${made.stem}, puis ${made.ending}.` };
  const keep = polite.slice(0, -1), from = polite.slice(-1), to = dict ? made.ending : made.stem.slice(-1), end = dict ? '' : made.ending;
  const row = SOUND_ROWS[form].indexOf(soundRow(verb, form)!), like = row < 0 ? [] : SOUND_ROWS[form][row]!.ends.filter((e) => e !== from);
  const odd = verb.jp === '行[い]く' && (form === 'te' || form === 'ta');
  return { keep, from, to, end, why: odd ? `Une exception : き devrait donner い, mais 行[い]きます donne っ${end}.` : `${from === to ? `${from} reste` : `${from} devient ${to}`}${end ? `, puis on ajoute ${end}` : ''}.${like.length && !dict && form !== 'nai' ? ` Pareil pour ${like.join(' et ')}.` : ''}` };
}
