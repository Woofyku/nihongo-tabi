import { toKana, toSurface } from './japanese';

export type VerbGroup = 'godan' | 'ichidan' | 'suru' | 'kuru';
export interface Verb { jp: string; group: VerbGroup }

export const FORM_IDS = [
  'dictionary', 'masu', 'masen', 'mashita', 'masendeshita', 'mashou', 'nai', 'ta', 'nakatta',
  'te', 'tekudasai', 'teimasu', 'temoii', 'tewaikemasen', 'naidekudasai', 'tai', 'takunai',
] as const;
export type FormId = (typeof FORM_IDS)[number];

/** La base dont part chaque forme. */
type Base = 'dict' | 'i' | 'a' | 'te' | 'ta';
export interface FormInfo { label: string; use: string; base: Base; tail: string }

export const FORMS: Record<FormId, FormInfo> = {
  dictionary: { label: 'forme neutre', use: 'faire (dictionnaire, familier)', base: 'dict', tail: '' },
  masu: { label: 'présent poli', use: 'je fais / je ferai', base: 'i', tail: 'ます' },
  masen: { label: 'négation polie', use: 'je ne fais pas', base: 'i', tail: 'ません' },
  mashita: { label: 'passé poli', use: 'j’ai fait', base: 'i', tail: 'ました' },
  masendeshita: { label: 'passé négatif poli', use: 'je n’ai pas fait', base: 'i', tail: 'ませんでした' },
  mashou: { label: 'proposition', use: 'faisons !', base: 'i', tail: 'ましょう' },
  nai: { label: 'négation neutre', use: 'ne pas faire (familier)', base: 'a', tail: 'ない' },
  ta: { label: 'passé neutre', use: 'j’ai fait (familier)', base: 'ta', tail: '' },
  nakatta: { label: 'passé négatif neutre', use: 'je n’ai pas fait (familier)', base: 'a', tail: 'なかった' },
  te: { label: 'forme en TE', use: 'relier, demander, continuer', base: 'te', tail: '' },
  tekudasai: { label: 'demande polie', use: 'faites, s’il vous plaît', base: 'te', tail: 'ください' },
  teimasu: { label: 'action en cours', use: 'je suis en train de faire', base: 'te', tail: 'います' },
  temoii: { label: 'permission', use: 'on peut faire', base: 'te', tail: 'もいいです' },
  tewaikemasen: { label: 'interdiction', use: 'il ne faut pas faire', base: 'te', tail: 'はいけません' },
  naidekudasai: { label: 'demande négative', use: 'ne faites pas, s’il vous plaît', base: 'a', tail: 'ないでください' },
  tai: { label: 'envie', use: 'je veux faire', base: 'i', tail: 'たい' },
  takunai: { label: 'absence d’envie', use: 'je ne veux pas faire', base: 'i', tail: 'たくない' },
};

/** Regroupement par intention, pour les résumés. */
export const FAMILIES: { name: string; forms: FormId[] }[] = [
  { name: 'Politesse', forms: ['masu', 'masen', 'mashita', 'masendeshita', 'mashou'] },
  { name: 'Neutre', forms: ['dictionary', 'nai', 'ta', 'nakatta'] },
  { name: 'Forme en TE', forms: ['te', 'tekudasai', 'teimasu', 'temoii', 'tewaikemasen', 'naidekudasai'] },
  { name: 'Envie', forms: ['tai', 'takunai'] },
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

const FAMILY: Record<Base, string> = { dict: 'forme neutre', i: 'base en « i »', a: 'base en « a »', te: 'forme en TE', ta: 'passé neutre' };

export function conjugate(verb: Verb, form: FormId): Conjugated {
  assertVerb(verb);
  const { base, tail } = FORMS[form];
  const make = (stem: string, start: string, rule: string): Conjugated => {
    const ending = start + tail;
    return { jp: stem + ending, stem, ending, rule };
  };
  const suffix = tail ? ` puis on ajoute ${tail}` : '';

  if (verb.group === 'ichidan') {
    const stem = verb.jp.slice(0, -1);
    const start = { dict: 'る', i: '', a: '', te: 'て', ta: 'た' }[base];
    return make(stem, start, base === 'dict'
      ? 'Groupe 2 : la forme neutre se termine toujours par る.'
      : `Groupe 2 : on enlève る et on ajoute directement ${start + tail}.`);
  }
  if (verb.group === 'suru') {
    const head = verb.jp.slice(0, -2);
    if (base === 'dict') return make(`${head}す`, 'る', 'する est irrégulier : la forme neutre est する.');
    const start = { i: '', a: '', te: 'て', ta: 'た' }[base];
    return make(`${head}し`, start, `する est irrégulier : la base devient し, puis on ajoute ${start + tail}.`);
  }
  if (verb.group === 'kuru') {
    const withKanji = verb.jp.endsWith('来[く]る');
    const head = verb.jp.slice(0, withKanji ? -5 : -2);
    const read = (k: string): string => head + (withKanji ? `来[${k}]` : k);
    if (base === 'dict') return make(read('く'), 'る', '来る est irrégulier : la forme neutre se lit くる.');
    const sound = base === 'a' ? 'こ' : 'き';
    const start = { i: '', a: '', te: 'て', ta: 'た' }[base];
    return make(read(sound), start, `来る est irrégulier : ici 来 se lit ${sound}, puis on ajoute ${start + tail}.`);
  }

  // Groupe 1
  const root = verb.jp.slice(0, -1);
  const last = verb.jp.at(-1)!;
  const kana = toKana(verb.jp);
  if (base === 'dict') return make(root, last, `Groupe 1 : la forme neutre garde la finale en « u », ici ${last}.`);
  if (base === 'a') {
    if (kana === 'ある') return make('', '', `Exception : la négation de ある est simplement ない, donc ici ${tail}.`);
    return make(root + A[last]!, '', `Groupe 1, ${FAMILY.a} : ${last} devient ${A[last]}${suffix}.${last === 'う' ? ' Attention : う donne わ, pas あ.' : ''}`);
  }
  if (base === 'i') {
    if (POLITE_I.test(kana)) return make(`${root}い`, '', `Verbe de politesse : る devient い${suffix}.`);
    return make(root + I[last]!, '', `Groupe 1, ${FAMILY.i} : ${last} devient ${I[last]}${suffix}.`);
  }
  const iku = verb.jp.endsWith('行[い]く') || kana === 'いく';
  const [sound, te] = iku ? (['っ', 'て'] as const) : ONBIN[last]!;
  const start = base === 'te' ? te : past(te);
  const why = iku ? `Exception : 行く fait 行っ${start}, pas 行い${start}` : `Groupe 1, ${FAMILY[base]} : ${last} devient ${sound} + ${start}`;
  return make(root + sound, start, `${why}${suffix}.`);
}

const NEEDS_WILL: FormId[] = ['mashou', 'tekudasai', 'teimasu', 'temoii', 'tewaikemasen', 'naidekudasai', 'tai', 'takunai'];
/** ある décrit un état : ni proposition, ni envie, ni demande. いる ne se met pas en ています. */
export function makesSense(verb: Verb, form: FormId): boolean {
  const kana = toKana(verb.jp);
  if (verb.group === 'godan' && kana === 'ある') return !NEEDS_WILL.includes(form);
  return !(verb.group === 'ichidan' && kana === 'いる' && form === 'teimasu');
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
