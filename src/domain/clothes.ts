import { conjugate, type FormId, type Verb } from './conjugation';
import { shuffle, type Choice, type Rng } from './exercises';

/** En japonais, le verbe « mettre » dépend de l'endroit où va le vêtement. */
export const WEAR_IDS = ['kiru', 'haku', 'kaburu', 'kakeru', 'suru'] as const;
export type WearId = (typeof WEAR_IDS)[number];
export const WEAR: Record<WearId, Verb & { where: string }> = {
  kiru: { jp: '着[き]る', group: 'ichidan', where: 'Le haut du corps, ou le corps entier' }, haku: { jp: 'はく', group: 'godan', where: 'Les jambes et les pieds' },
  kaburu: { jp: 'かぶる', group: 'godan', where: 'Sur la tête' }, kakeru: { jp: 'かける', group: 'ichidan', where: 'Posé sur le nez' }, suru: { jp: 'する', group: 'suru', where: 'Les accessoires' },
};
const NUGU: Verb = { jp: '脱[ぬ]ぐ', group: 'godan' }, TORU: Verb = { jp: '取[と]る', group: 'godan' };

export const GARMENT_IDS = ['boushi', 'megane', 'mafuraa', 'nekutai', 'shatsu', 'seetaa', 'kooto', 'kimono', 'zubon', 'sukaato', 'kutsushita', 'kutsu', 'tebukuro', 'tokei'] as const;
export type GarmentId = (typeof GARMENT_IDS)[number];
export interface Garment { id: GarmentId; jp: string; fr: string; wear: WearId; note?: string }
export const GARMENTS: readonly Garment[] = [
  { id: 'shatsu', jp: 'シャツ', fr: 'chemise', wear: 'kiru', note: 'Un t-shirt : ティーシャツ.' }, { id: 'seetaa', jp: 'セーター', fr: 'pull', wear: 'kiru' }, { id: 'kooto', jp: 'コート', fr: 'manteau', wear: 'kiru', note: 'Une veste : 上着[うわぎ].' },
  { id: 'kimono', jp: '着物[きもの]', fr: 'kimono', wear: 'kiru', note: 'Le côté gauche passe par-dessus le droit. L’inverse est réservé aux morts.' },
  { id: 'zubon', jp: 'ズボン', fr: 'pantalon', wear: 'haku' }, { id: 'sukaato', jp: 'スカート', fr: 'jupe', wear: 'haku' }, { id: 'kutsushita', jp: '靴下[くつした]', fr: 'chaussettes', wear: 'haku', note: 'Mot à mot : « sous les chaussures ».' },
  { id: 'kutsu', jp: '靴[くつ]', fr: 'chaussures', wear: 'haku', note: 'On les enlève en entrant dans une maison : 靴[くつ]を 脱[ぬ]いで ください.' },
  { id: 'boushi', jp: '帽子[ぼうし]', fr: 'chapeau', wear: 'kaburu' }, { id: 'megane', jp: 'めがね', fr: 'lunettes', wear: 'kakeru' },
  { id: 'nekutai', jp: 'ネクタイ', fr: 'cravate', wear: 'suru', note: 'On dit aussi ネクタイを しめます, « serrer ».' }, { id: 'mafuraa', jp: 'マフラー', fr: 'écharpe', wear: 'suru' },
  { id: 'tebukuro', jp: '手袋[てぶくろ]', fr: 'gants', wear: 'suru', note: 'Mot à mot : « sacs à mains ».' }, { id: 'tokei', jp: '時計[とけい]', fr: 'montre', wear: 'suru', note: '時計[とけい] veut dire aussi « horloge ».' },
];
export const garment = (id: GarmentId): Garment => GARMENTS.find((g) => g.id === id)!;

/** Un vêtement s'enlève avec 脱ぎます, un accessoire avec 取ります. */
export const offVerb = (g: Garment): Verb => (g.wear === 'suru' || g.wear === 'kakeru' ? TORU : NUGU);
export const wearing = (g: Garment, form: FormId): string => `${g.jp}を ${conjugate(WEAR[g.wear], form).jp}`;
export const removing = (g: Garment): string => `${g.jp}を ${conjugate(offVerb(g), 'masu').jp}`;

/** Ce qui ne se porte pas ensemble : le dernier mis chasse les autres. */
const CLASH: readonly GarmentId[][] = [['zubon', 'sukaato', 'kimono'], ['kimono', 'kooto'], ['kimono', 'seetaa'], ['kimono', 'shatsu'], ['kimono', 'nekutai'], ['mafuraa', 'nekutai'], ['seetaa', 'nekutai']];
export function putOn(worn: readonly GarmentId[], id: GarmentId): GarmentId[] {
  return [...worn.filter((x) => x !== id && !CLASH.some((c) => c.includes(x) && c.includes(id))), id];
}

/** Quel verbe pour ce vêtement ? */
export function makeWearQuiz(g: Garment, rng: Rng): Choice {
  const say = (w: WearId): string => conjugate(WEAR[w], 'masu').jp;
  const answer = say(g.wear), others = shuffle(WEAR_IDS.filter((w) => w !== g.wear), rng).map(say);
  return { ask: `Mettre : ${g.fr}`, prompt: `${g.jp}を ＿＿。`, options: shuffle([answer, ...others.slice(0, 3)], rng), answer, explain: `${wearing(g, 'masu')}. ${WEAR[g.wear].where}.` };
}
/** Mettre ou porter : l'action, ou l'état qui en résulte. */
export function makeWornQuiz(g: Garment, rng: Rng): Choice {
  const state = rng() < 0.5, form = (f: FormId): string => conjugate(WEAR[g.wear], f).jp.replace(/(て|で)います$/, '$1 います');
  const answer = form(state ? 'teimasu' : 'masu');
  return { ask: state ? `Porter, avoir sur soi : ${g.fr}` : `Mettre, enfiler : ${g.fr}`, prompt: `${g.jp}を ＿＿。`, options: shuffle([form('teimasu'), form('masu'), form('tai')], rng), answer,
    explain: state ? `${g.jp}を ${answer} : le vêtement est mis, et cela dure.` : `${g.jp}を ${answer} : c’est le geste de mettre.` };
}
export function makeGarmentQuiz(g: Garment, from: 'jp' | 'fr', rng: Rng): Choice {
  const show = (x: Garment): string => (from === 'jp' ? x.fr : x.jp), others = shuffle(GARMENTS.filter((x) => x !== g), rng);
  return { ask: from === 'jp' ? 'Que veut dire ce mot ?' : 'Comment dit-on en japonais ?', prompt: from === 'jp' ? g.jp : g.fr, options: shuffle([g, ...others.slice(0, 3)].map(show), rng), answer: show(g), explain: `${g.jp} : ${g.fr}. ${wearing(g, 'masu')}.` };
}

/** La tenue en une phrase : les vêtements d'un même verbe se relient par と, les verbes par la forme en て. */
export function describe(worn: readonly GarmentId[]): string {
  const groups = WEAR_IDS.map((w) => ({ w, names: GARMENTS.filter((g) => g.wear === w && worn.includes(g.id)).map((g) => g.jp) })).filter((g) => g.names.length);
  return groups.map(({ w, names }, i) => `${names.join('と ')}を ${conjugate(WEAR[w], 'te').jp}${i < groups.length - 1 ? '、' : ' います。'}`).join('');
}
