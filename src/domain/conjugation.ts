import { toKana, toSurface } from './japanese';

export type VerbGroup = 'godan' | 'ichidan' | 'suru' | 'kuru';
export interface Verb { jp: string; group: VerbGroup }

export const FORM_IDS = [
  'dictionary', 'masu', 'masen', 'mashita', 'masendeshita', 'mashou', 'nai', 'ta', 'nakatta',
  'te', 'tekudasai', 'teimasu', 'temoii', 'tewaikemasen', 'naidekudasai', 'tai', 'takunai', 'nagara', 'niiku',
  'temimasu', 'kata', 'maeni', 'kotoga', 'takoto', 'tari', 'tahouga', 'naihouga', 'teiru',
] as const;
export type FormId = (typeof FORM_IDS)[number];

/** La base dont part chaque forme. */
type Base = 'dict' | 'i' | 'a' | 'te' | 'ta';
export interface FormInfo { label: string; use: string; base: Base; tail: string }

export const FORMS: Record<FormId, FormInfo> = {
  dictionary: { label: 'forme du dictionnaire', use: 'faire (aussi : présent familier)', base: 'dict', tail: '' },
  masu: { label: 'présent poli', use: 'je fais / je ferai', base: 'i', tail: 'ます' },
  masen: { label: 'négation polie', use: 'je ne fais pas', base: 'i', tail: 'ません' },
  mashita: { label: 'passé poli', use: 'j’ai fait', base: 'i', tail: 'ました' },
  masendeshita: { label: 'passé négatif poli', use: 'je n’ai pas fait', base: 'i', tail: 'ませんでした' },
  mashou: { label: 'proposition', use: 'faisons !', base: 'i', tail: 'ましょう' },
  nai: { label: 'négation neutre', use: 'ne pas faire (familier)', base: 'a', tail: 'ない' },
  ta: { label: 'passé neutre', use: 'j’ai fait (familier)', base: 'ta', tail: '' },
  nakatta: { label: 'passé négatif neutre', use: 'je n’ai pas fait (familier)', base: 'a', tail: 'なかった' },
  te: { label: 'forme en て', use: 'faire ceci, puis cela', base: 'te', tail: '' },
  tekudasai: { label: 'demande polie', use: 'faites, s’il vous plaît', base: 'te', tail: 'ください' },
  teimasu: { label: 'action en cours', use: 'je suis en train de faire (ou un état, une habitude)', base: 'te', tail: 'います' },
  temoii: { label: 'permission', use: 'je peux faire', base: 'te', tail: 'もいいです' },
  tewaikemasen: { label: 'interdiction', use: 'il ne faut pas faire', base: 'te', tail: 'はいけません' },
  naidekudasai: { label: 'demande négative', use: 'ne faites pas, s’il vous plaît', base: 'a', tail: 'ないでください' },
  tai: { label: 'envie', use: 'j’aimerais faire', base: 'i', tail: 'たいです' },
  takunai: { label: 'absence d’envie', use: 'je n’ai pas envie de faire', base: 'i', tail: 'たくないです' },
  nagara: { label: 'en même temps', use: 'tout en faisant', base: 'i', tail: 'ながら' },
  niiku: { label: 'aller faire', use: 'je vais faire (je me déplace pour)', base: 'i', tail: 'に 行[い]きます' },
  temimasu: { label: 'essai', use: 'je vais essayer, pour voir', base: 'te', tail: ' みます' },
  kata: { label: 'façon de faire', use: 'la façon de faire', base: 'i', tail: 'かた' },
  maeni: { label: 'avant de', use: 'avant de faire', base: 'dict', tail: ' まえに' },
  kotoga: { label: 'savoir faire', use: 'je sais faire, je peux faire', base: 'dict', tail: ' ことが できます' },
  takoto: { label: 'expérience', use: 'j’ai déjà fait, au moins une fois', base: 'ta', tail: ' ことが あります' },
  tari: { label: 'entre autres', use: 'faire ceci, cela, entre autres', base: 'ta', tail: 'り' },
  tahouga: { label: 'conseil', use: 'il vaut mieux faire', base: 'ta', tail: ' ほうが いいです' },
  naihouga: { label: 'conseil de ne pas faire', use: 'il vaut mieux ne pas faire', base: 'a', tail: 'ない ほうが いいです' },
  teiru: { label: 'en cours, forme neutre', use: 'être en train de faire (familier, ou devant un nom)', base: 'te', tail: ' いる' },
};

/** Regroupement par intention, pour les résumés. */
export const FAMILIES: { name: string; forms: FormId[] }[] = [
  { name: 'Politesse', forms: ['masu', 'masen', 'mashita', 'masendeshita', 'mashou'] },
  { name: 'Neutre', forms: ['dictionary', 'nai', 'ta', 'nakatta'] },
  { name: 'Forme du dictionnaire', forms: ['maeni', 'kotoga'] },
  { name: 'Forme en て', forms: ['te', 'tekudasai', 'teimasu', 'temoii', 'tewaikemasen', 'temimasu', 'naidekudasai', 'teiru'] },
  { name: 'Forme en た', forms: ['takoto', 'tari'] },
  { name: 'Conseil', forms: ['tahouga', 'naihouga'] },
  { name: 'Envie', forms: ['tai', 'takunai'] },
  { name: 'Relier', forms: ['nagara', 'niiku', 'kata'] },
];

const A: Record<string, string> = { う: 'わ', く: 'か', ぐ: 'が', す: 'さ', つ: 'た', ぬ: 'な', ぶ: 'ば', む: 'ま', る: 'ら' };
const I: Record<string, string> = { う: 'い', く: 'き', ぐ: 'ぎ', す: 'し', つ: 'ち', ぬ: 'に', ぶ: 'び', む: 'み', る: 'り' };
const E: Record<string, string> = { う: 'え', く: 'け', ぐ: 'げ', す: 'せ', つ: 'て', ぬ: 'ね', ぶ: 'べ', む: 'め', る: 'れ' };
/** Changement de son devant て / た. */
const ONBIN: Record<string, [string, string]> = {
  う: ['っ', 'て'], つ: ['っ', 'て'], る: ['っ', 'て'], む: ['ん', 'で'], ぶ: ['ん', 'で'], ぬ: ['ん', 'で'],
  く: ['い', 'て'], ぐ: ['い', 'で'], す: ['し', 'て'],
};
const POLITE_I = /(くださる|なさる|いらっしゃる|おっしゃる|ござる)$/;
const past = (te: string): string => (te === 'で' ? 'だ' : 'た');

export interface Conjugated { jp: string; stem: string; ending: string; rule: string }

export function assertVerb(verb: Verb): void {
  const kana = toKana(verb.jp);
  const last = kana.at(-1) ?? '';
  const ok = {
    godan: () => last in I && verb.jp.endsWith(last),
    ichidan: () => /[いきぎしじちにひびぴみりえけげせぜてでねへべぺめれ]る$/.test(kana) && verb.jp.endsWith('る'),
    suru: () => verb.jp.endsWith('する'),
    kuru: () => /(来\[く\]|く)る$/.test(verb.jp),
  }[verb.group]();
  if (!ok) throw new Error(`« ${toSurface(verb.jp)} » ne correspond pas au groupe ${verb.group}`);
}

/** Verbes du groupe 2 dont la base finit par le son い : ils ressemblent au groupe 1. À apprendre par cœur. */
export const isException = (verb: Verb): boolean => verb.group === 'ichidan' && /[いきぎしじちにひびぴみり]る$/.test(toKana(verb.jp));

export function conjugate(verb: Verb, form: FormId): Conjugated {
  assertVerb(verb);
  const { base, tail } = FORMS[form];
  const make = (stem: string, start: string, rule: string): Conjugated => {
    const ending = start + tail;
    return { jp: stem + ending, stem, ending, rule };
  };
  // Les règles partent de ます, la forme que le cours enseigne en premier.
  const added = (start: string): string => toSurface(start + tail);

  if (verb.group === 'ichidan') {
    const stem = verb.jp.slice(0, -1);
    const start = { dict: 'る', i: '', a: '', te: 'て', ta: 'た' }[base];
    const rule = form === 'masu' ? 'on remplace る par ます.' : `la base ne change pas, on remplace ます par ${added(start)}.`;
    return make(stem, start, isException(verb) ? `Exception à retenir : on dirait le groupe 1, mais ce verbe suit le groupe 2. Donc ${rule}` : `Groupe 2 : ${rule}`);
  }
  // Après la forme du dictionnaire, on ajoute la suite telle quelle : まえに, ことが できます.
  const then = tail && base === 'dict' ? ` Puis on ajoute ${tail.trim()}.` : '';
  if (verb.group === 'suru') {
    const head = verb.jp.slice(0, -2);
    if (base === 'dict') return make(`${head}す`, 'る', 'Groupe 3, irrégulier : la forme du dictionnaire de します est する.' + then);
    const start = { i: '', a: '', te: 'て', ta: 'た' }[base];
    return make(`${head}し`, start, `Groupe 3, irrégulier : la base est し, puis on ajoute ${added(start)}.`);
  }
  if (verb.group === 'kuru') {
    const withKanji = verb.jp.endsWith('来[く]る');
    const head = verb.jp.slice(0, withKanji ? -5 : -2);
    const read = (k: string): string => head + (withKanji ? `来[${k}]` : k);
    if (base === 'dict') return make(read('く'), 'る', 'Groupe 3, irrégulier : la forme du dictionnaire de 来[き]ます est 来[く]る.' + then);
    const sound = base === 'a' ? 'こ' : 'き';
    const start = { i: '', a: '', te: 'て', ta: 'た' }[base];
    return make(read(sound), start, `Groupe 3, irrégulier : ici on lit 来[${sound}], puis on ajoute ${added(start)}.`);
  }

  // Groupe 1
  const root = verb.jp.slice(0, -1);
  const last = verb.jp.at(-1)!;
  const kana = toKana(verb.jp);
  const polite = POLITE_I.test(kana) ? 'い' : I[last]!;
  if (base === 'dict') return make(root, last, `Groupe 1 : devant ます on dit ${polite}, la forme du dictionnaire finit par ${last}.${then}`);
  if (base === 'a') {
    if (kana === 'ある') return make('', '', `Exception : la négation de あります est simplement ない, donc ici ${tail}.`);
    return make(root + A[last]!, '', `Groupe 1 : ${polite} devient ${A[last]}, puis on ajoute ${tail}.${last === 'う' ? ' Attention : わ, et pas あ.' : ''}`);
  }
  if (base === 'i') return make(root + polite, '', form === 'masu' ? `Groupe 1 : ${last} devient ${polite} devant ます.` : `Groupe 1 : on garde la base de ます, en ${polite}, puis on ajoute ${added('')}.`);
  const iku = verb.jp.endsWith('行[い]く') || kana === 'いく';
  const [sound, te] = iku ? (['っ', 'て'] as const) : ONBIN[last]!;
  const start = base === 'te' ? te : past(te);
  const why = iku ? `Exception : いきます donne いっ${start}, pas いい${start}` : `Groupe 1 : on enlève ます, ${sound === polite ? `${polite} reste` : `${polite} devient ${sound}`} et on ajoute ${start}`;
  return make(root + sound, start, `${why}${tail ? `, puis ${tail}` : ''}.`);
}

const NEEDS_WILL: FormId[] = ['mashou', 'tekudasai', 'teimasu', 'temoii', 'tewaikemasen', 'naidekudasai', 'tai', 'takunai', 'nagara', 'niiku', 'temimasu', 'kata', 'maeni', 'kotoga', 'tahouga', 'naihouga', 'teiru'];
/** États ou événements que l'on ne décide pas. */
const NO_WILL = ['ある', 'できる', 'わかる', 'つかれる', 'しぬ', 'こわれる', 'たりる'];
/** Parmi eux, ceux dont le résultat dure : こわれて います, « c'est cassé ». */
const LASTING = ['つかれる', 'しぬ', 'こわれる'];
/** On ne se déplace pas pour aller, oublier ou s'inquiéter. */
const NO_ERRAND = ['いく', 'くる', 'かえる', 'わすれる', 'しんぱいする'];
/** Écarte les phrases absurdes : ni proposition, ni envie, ni demande pour ある ; pas de ています pour いる ; pas d'« aller aller ». */
export function makesSense(verb: Verb, form: FormId): boolean {
  const kana = toKana(verb.jp);
  if (form === 'takoto' && kana === 'しぬ') return false;
  if ((form === 'teimasu' || form === 'teiru') && LASTING.includes(kana)) return true;
  if (NO_WILL.includes(kana)) return !NEEDS_WILL.includes(form);
  if (kana === 'いる') return !['teimasu', 'teiru', 'nagara', 'niiku'].includes(form);
  return !(form === 'niiku' && NO_ERRAND.includes(kana));
}

/** Cherche quelle forme l'élève a réellement construite. Accepte la notation avec ou sans furigana. */
export function identifyForm(verb: Verb, jp: string): FormId | null {
  return FORM_IDS.find((f) => {
    const c = conjugate(verb, f).jp;
    return c === jp || toSurface(c) === jp;
  }) ?? null;
}

/** Bases plausibles mais fausses, pour les choix de l'atelier. */
export function decoyStems(verb: Verb): string[] {
  if (verb.group === 'ichidan') { const s = verb.jp.slice(0, -1); return [`${s}っ`, `${s}り`, `${s}ん`]; }
  if (verb.group === 'suru') { const h = verb.jp.slice(0, -2); return [`${h}さ`, `${h}す`, `${h}しっ`, `${h}し`]; }
  if (verb.group === 'kuru') {
    const forms = (['masu', 'nai', 'dictionary'] as const).map((f) => conjugate(verb, f).stem);
    return [...forms, `${forms[0]}っ`];
  }
  const root = verb.jp.slice(0, -1);
  const last = verb.jp.at(-1)!;
  return [root + I[last]!, root + A[last]!, root + ONBIN[last]![0], root + E[last]!, `${root}っ`];
}
