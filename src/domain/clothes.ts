import { conjugate, type FormId, type Verb } from './conjugation';
import { toKana } from './japanese';
import { shuffle, type Choice, type Rng } from './exercises';

/** En japonais, le verbe « mettre » dépend de l'endroit où va le vêtement. `spot` : l'endroit, assez court pour une étiquette. */
export const WEAR_IDS = ['kiru', 'haku', 'kaburu', 'kakeru', 'tsukeru', 'motsu'] as const;
export type WearId = (typeof WEAR_IDS)[number];
export const WEAR: Record<WearId, Verb & { where: string; spot: string }> = {
  kiru: { jp: '着[き]る', group: 'ichidan', where: 'Le haut du corps, ou le corps entier', spot: 'Haut du corps' }, haku: { jp: 'はく', group: 'godan', where: 'Les jambes et les pieds', spot: 'Jambes, pieds' },
  kaburu: { jp: 'かぶる', group: 'godan', where: 'Sur la tête', spot: 'Sur la tête' }, kakeru: { jp: 'かける', group: 'ichidan', where: 'Posé sur le nez', spot: 'Sur le nez' }, tsukeru: { jp: 'つける', group: 'ichidan', where: 'Les accessoires', spot: 'Accessoires' },
  motsu: { jp: '持[も]つ', group: 'godan', where: 'À la main', spot: 'À la main' },
};
const NUGU: Verb = { jp: '脱[ぬ]ぐ', group: 'godan' }, TORU: Verb = { jp: '取[と]る', group: 'godan' }, OKU: Verb = { jp: '置[お]く', group: 'godan' };
const OFF: Partial<Record<WearId, Verb>> = { kakeru: TORU, tsukeru: TORU, motsu: OKU };

export const GARMENT_IDS = ['boushi', 'megane', 'mafuraa', 'nekutai', 'shatsu', 'seetaa', 'kooto', 'kimono', 'zubon', 'sukaato', 'kutsushita', 'kutsu', 'tebukuro', 'tokei', 'suutsu', 'herumetto', 'iyaringu', 'kasa'] as const;
export type GarmentId = (typeof GARMENT_IDS)[number];
export interface Garment { id: GarmentId; jp: string; un: 'un' | 'une' | 'des'; fr: string; wear: WearId; note?: string }
export const GARMENTS: readonly Garment[] = [
  { id: 'shatsu', jp: 'シャツ', un: 'une', fr: 'chemise', wear: 'kiru', note: 'Un t-shirt : ティーシャツ.' }, { id: 'seetaa', jp: 'セーター', un: 'un', fr: 'pull', wear: 'kiru' }, { id: 'kooto', jp: 'コート', un: 'un', fr: 'manteau', wear: 'kiru', note: 'Une veste : 上着[うわぎ].' },
  { id: 'suutsu', jp: 'スーツ', un: 'un', fr: 'costume, tailleur', wear: 'kiru', note: 'Veste et pantalon ensemble : un seul verbe, 着[き]ます.' },
  { id: 'kimono', jp: '着物[きもの]', un: 'un', fr: 'kimono', wear: 'kiru', note: 'Le côté gauche passe par-dessus le droit. L’inverse est réservé aux morts.' },
  { id: 'zubon', jp: 'ズボン', un: 'un', fr: 'pantalon', wear: 'haku' }, { id: 'sukaato', jp: 'スカート', un: 'une', fr: 'jupe', wear: 'haku' }, { id: 'kutsushita', jp: '靴下[くつした]', un: 'des', fr: 'chaussettes', wear: 'haku', note: 'Mot à mot : « sous les chaussures ».' },
  { id: 'kutsu', jp: '靴[くつ]', un: 'des', fr: 'chaussures', wear: 'haku', note: 'On les enlève en entrant dans une maison : 靴[くつ]を 脱[ぬ]いで ください.' },
  { id: 'boushi', jp: '帽子[ぼうし]', un: 'un', fr: 'chapeau', wear: 'kaburu' }, { id: 'herumetto', jp: 'ヘルメット', un: 'un', fr: 'casque', wear: 'kaburu' }, { id: 'megane', jp: 'めがね', un: 'des', fr: 'lunettes', wear: 'kakeru' },
  { id: 'nekutai', jp: 'ネクタイ', un: 'une', fr: 'cravate', wear: 'tsukeru', note: 'On dit aussi ネクタイを しめます, « serrer ».' }, { id: 'mafuraa', jp: 'マフラー', un: 'une', fr: 'écharpe', wear: 'tsukeru' }, { id: 'iyaringu', jp: 'イヤリング', un: 'des', fr: 'boucles d’oreilles', wear: 'tsukeru', note: 'Pour des oreilles percées : ピアス.' },
  { id: 'tebukuro', jp: '手袋[てぶくろ]', un: 'des', fr: 'gants', wear: 'tsukeru', note: 'Mot à mot : « sacs à mains ».' }, { id: 'tokei', jp: '時計[とけい]', un: 'une', fr: 'montre', wear: 'tsukeru', note: '時計[とけい] veut dire aussi « horloge ».' },
  { id: 'kasa', jp: '傘[かさ]', un: 'un', fr: 'parapluie', wear: 'motsu', note: 'Ouvert au-dessus de soi, on dit 傘[かさ]を さします.' },
];
/** Le vêtement que nomme un mot du cours, qu'il soit écrit en kanji ou en hiragana. */
export const garmentNamed = (jp: string): GarmentId | undefined => GARMENTS.find((g) => toKana(g.jp) === toKana(jp))?.id;
export const garment = (id: GarmentId): Garment => GARMENTS.find((g) => g.id === id)!;

/** Un vêtement s'enlève avec 脱ぎます, un accessoire avec 取ります ; ce que l'on tient se pose, 置きます. */
export const offVerb = (g: Garment): Verb => OFF[g.wear] ?? NUGU;
/** Le geste, l'état, la fin : on tient un parapluie, on ne le « met » pas. */
export const gestures = (g: Garment): [on: string, worn: string, off: string] => (g.wear === 'motsu' ? ['Prendre à la main', 'Tenir', 'Poser'] : ['Mettre', 'Porter', 'Enlever']);
export const wearing = (g: Garment, form: FormId): string => `${g.jp}を ${conjugate(WEAR[g.wear], form).jp}`;
export const removing = (g: Garment): string => `${g.jp}を ${conjugate(offVerb(g), 'masu').jp}`;

/** Le geste en français : « mettre un manteau », « enlever l'écharpe ». */
export function told(g: Garment, on: boolean): string {
  const [put, , off] = gestures(g), name = g.fr.split(',')[0]!, the = /^[aeéiou]/.test(name) ? 'l’' : { un: 'le ', une: 'la ', des: 'les ' }[g.un];
  return on ? `${g.wear === 'motsu' ? 'prendre' : put.toLowerCase()} ${g.un} ${name}` : `${off.toLowerCase()} ${the}${name}`;
}

/** Ce qui ne se porte pas ensemble : le dernier mis chasse les autres. */
const CLASH: readonly (readonly GarmentId[])[] = [['zubon', 'sukaato', 'kimono'], ['kimono', 'kooto'], ['kimono', 'seetaa'], ['kimono', 'shatsu'], ['kimono', 'nekutai'], ['mafuraa', 'nekutai'], ['seetaa', 'nekutai'],
  ['boushi', 'herumetto'], ...(['zubon', 'sukaato', 'kimono', 'seetaa'] as const).map((x): readonly GarmentId[] => ['suutsu', x])];
export function putOn(worn: readonly GarmentId[], id: GarmentId): GarmentId[] {
  // Une cravate se noue sur une chemise : elle vient avec, si elle manque.
  if (id === 'nekutai' && !worn.includes('shatsu')) worn = putOn(worn, 'shatsu');
  return [...worn.filter((x) => x !== id && !CLASH.some((c) => c.includes(x) && c.includes(id))), id];
}

export const takeOff = (worn: readonly GarmentId[], id: GarmentId): GarmentId[] => worn.filter((x) => x !== id && !(id === 'shatsu' && x === 'nekutai'));

/** Quel verbe pour ce vêtement ? */
export function makeWearQuiz(g: Garment, rng: Rng): Choice {
  const say = (w: WearId): string => conjugate(WEAR[w], 'masu').jp;
  const answer = say(g.wear), others = shuffle(WEAR_IDS.filter((w) => w !== g.wear && !(g.id === 'mafuraa' && w === 'kakeru')), rng).map(say);
  return { ask: `${gestures(g)[0]} : ${g.fr}`, prompt: `${g.jp}を ＿＿。`, options: shuffle([answer, ...others.slice(0, 3)], rng), answer, explain: `${wearing(g, 'masu')}. ${WEAR[g.wear].where}.`, photo: g.id };
}
/** Mettre ou porter : l'action, ou l'état qui en résulte. */
export function makeWornQuiz(g: Garment, rng: Rng): Choice {
  const state = rng() < 0.5, form = (f: FormId): string => conjugate(WEAR[g.wear], f).jp.replace(/(て|で)います$/, '$1 います');
  const answer = form(state ? 'teimasu' : 'masu');
  return { ask: g.wear === 'motsu' ? `${gestures(g)[state ? 1 : 0]} : ${g.fr}` : state ? `Porter, avoir sur soi : ${g.fr}` : `Mettre, enfiler : ${g.fr}`, prompt: `${g.jp}を ＿＿。`, options: shuffle([form('teimasu'), form('masu'), form('tai')], rng), answer, photo: g.id,
    explain: state ? `${g.jp}を ${answer} : le geste est fini, son résultat dure.` : `${g.jp}を ${answer} : c’est le geste lui-même.` };
}
export function makeGarmentQuiz(g: Garment, from: 'jp' | 'fr', rng: Rng): Choice {
  const show = (x: Garment): string => (from === 'jp' ? x.fr : x.jp), four = shuffle([g, ...shuffle(GARMENTS.filter((x) => x !== g), rng).slice(0, 3)], rng);
  return { ...(from === 'jp' ? { photos: four.map((x) => x.id) } : { photo: g.id }), ask: from === 'jp' ? 'Que veut dire ce mot ?' : 'Comment dit-on en japonais ?', prompt: from === 'jp' ? g.jp : g.fr, options: four.map(show), answer: show(g), explain: `${g.jp} : ${g.fr}. ${wearing(g, 'masu')}.` };
}

/** La tenue en une phrase : les vêtements d'un même verbe se relient par と, les verbes par la forme en て. */
export function describe(worn: readonly GarmentId[]): string {
  const groups = WEAR_IDS.map((w) => ({ w, names: GARMENTS.filter((g) => g.wear === w && worn.includes(g.id)).map((g) => g.jp) })).filter((g) => g.names.length);
  return groups.map(({ w, names }, i) => `${names.join('と ')}を ${conjugate(WEAR[w], 'te').jp}${i < groups.length - 1 ? '、' : ' います。'}`).join('');
}
