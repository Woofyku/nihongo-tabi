import { senses, shuffle, type Choice, type Rng } from './exercises';
import { toKana } from './japanese';
import type { Scene } from './pack';

export type AdjKind = 'i' | 'na';
export const ADJ_FORMS = {
  desu: { label: 'affirmation', use: 'c’est…' }, kunai: { label: 'négation', use: 'ce n’est pas…' },
  nom: { label: 'devant un nom', use: '〜 remplace le nom' }, te: { label: 'liaison', use: '… et …' },
} as const;
export type AdjForm = keyof typeof ADJ_FORMS;
export const ADJ_FORM_IDS = Object.keys(ADJ_FORMS) as AdjForm[];

export function assertAdjective(jp: string, kind: AdjKind): void {
  if (kind === 'i' && !jp.endsWith('い')) throw new Error(`« ${toKana(jp)} » ne se termine pas par い`);
}

/** いい change de base : よくない, よくて. かわいい ou ちいさい sont réguliers. */
const isGood = (jp: string): boolean => jp === 'いい' || jp.endsWith('かっこいい');

export interface AdjectiveForm { jp: string; stem: string; ending: string; rule: string }
export function adjective(jp: string, kind: AdjKind, form: AdjForm): AdjectiveForm {
  assertAdjective(jp, kind);
  const make = (stem: string, ending: string, rule: string): AdjectiveForm => ({ jp: stem + ending, stem, ending, rule });
  if (kind === 'na') {
    return {
      desu: () => make(jp, 'です', 'Devant です, な disparaît.'),
      kunai: () => make(jp, 'じゃ ありません', 'な disparaît, puis on ajoute じゃ ありません. Plus soutenu : では ありません.'),
      nom: () => make(jp, 'な 〜', 'Devant un nom, et seulement là, on garde な.'),
      te: () => make(jp, 'で', 'な disparaît et on ajoute で, puis le deuxième adjectif.'),
    }[form]();
  }
  const root = jp.slice(0, -1);
  const good = isGood(jp);
  const base = good ? `${jp.slice(0, -2)}よ` : root;
  const drop = good ? 'Exception : いい devient よ' : 'On enlève い';
  return {
    desu: () => make(root, 'いです', 'On garde い et on ajoute です.'),
    kunai: () => make(base, 'くないです', `${drop}, puis on ajoute くないです. くありません marche aussi.`),
    nom: () => make(root, 'い 〜', 'On garde い et on place le nom juste après, sans の ni な.'),
    te: () => make(base, 'くて', `${drop}, puis on ajoute くて et le deuxième adjectif.`),
  }[form]();
}

const ASK: Record<Exclude<AdjForm, 'desu'>, string> = { kunai: 'Mets cet adjectif à la négation.', nom: 'Place cet adjectif devant un nom.', te: 'Relie cet adjectif à un deuxième.' };

/** Choisir la bonne forme parmi les erreurs les plus fréquentes, comme さむいくない. */
export function makeAdjForm(jp: string, kind: AdjKind, form: Exclude<AdjForm, 'desu'>, rng: Rng): Choice {
  const { jp: answer, rule } = adjective(jp, kind, form);
  const cut = jp.endsWith('い') ? jp.slice(0, -1) : jp;
  const wrong = kind === 'i'
    ? { kunai: [`${jp}くないです`, `${jp}じゃ ありません`, `${cut}ないです`, `${cut}くないです`], nom: [`${jp}な 〜`, `${jp}の 〜`, `${cut}く 〜`], te: [`${jp}で`, `${jp}くて`, `${cut}て`, `${cut}くて`] }[form]
    : { kunai: [`${jp}くないです`, `${jp}なじゃ ありません`, `${cut}くないです`], nom: [`${jp} 〜`, `${jp}の 〜`, `${jp}で 〜`], te: [`${jp}くて`, `${jp}なで`, `${cut}くて`] }[form];
  const others = shuffle([...new Set(wrong)].filter((w) => w !== answer), rng);
  // L'erreur classique reste toujours proposée.
  const picked = [...new Set([wrong[0]!, ...others])].filter((w) => w !== answer).slice(0, 3);
  return { ask: ASK[form], prompt: kind === 'na' ? `${jp} [な]` : jp, options: shuffle([answer, ...picked], rng), answer, explain: rule };
}

/** Dessins qui se ressemblent par le sens : jamais ensemble dans une question. */
const ALIKE: Scene[][] = [
  ['kirei', 'suteki', 'atarashii', 'hansamu', 'kakkoii', 'ii'], ['ureshii', 'shiawase', 'tanoshii', 'suki', 'genki', 'omoshiroi'], ['kantan', 'yasashii', 'raku', 'benri', 'hima'],
  ['muzukashii', 'fukuzatsu', 'taihen', 'muri', 'isogashii', 'fuben'], ['jouzu', 'tokui', 'ii'], ['katai', 'joubu', 'tsuyoi'], ['samui', 'suzushii', 'tsumetai'], ['atsui', 'atsui2', 'atatakai', 'akarui'],
  ['omoi', 'taihen', 'tsuyoi', 'yowai'], ['futoi', 'atsui3', 'ookii'], ['hosoi', 'usui', 'chiisai'], ['kitanai', 'furui', 'warui', 'heta', 'mazui'], ['kurai', 'shizuka', 'osoi2', 'kuroi'],
  ['taisetsu', 'hitsuyou', 'suki', 'shiawase'], ['kiken', 'hen', 'muri'], ['shinsetsu', 'teinei', 'suki', 'taisetsu'], ['nigiyaka', 'ooi', 'tanoshii', 'yuumei'], ['mazui', 'kirai', 'kanashii', 'warui'], ['majime', 'jouzu', 'tokui'], ['takai2', 'ookii', 'nagai'], ['hikui', 'chiisai', 'mijikai'], ['kawaii', 'chiisai', 'suki', 'kirei', 'suteki', 'shiawase'], ['daijoubu', 'ii', 'genki', 'anzen', 'kantan', 'joubu'],
  // Verbes
  ['iku', 'aruku', 'sanpo', 'kaeru', 'kuru', 'deru'], ['hashiru', 'isogu', 'owaru', 'aruku'], ['ageru', 'morau', 'miseru', 'kasu', 'kariru', 'okuru', 'tetsudau'], ['au', 'iru', 'kuru', 'yobu', 'hanasu', 'asobu'],
  ['hanasu', 'kakeru', 'yobu'], ['oshieru', 'narau', 'benkyou'], ['shigoto', 'hataraku', 'benkyou'], ['yomu', 'benkyou'], ['kau', 'harau'], ['taberu', 'shokuji', 'tsukuru'], ['neru', 'yasumu', 'tsukareru', 'okiru'],
  ['oku', 'toru2', 'ireru', 'dasu', 'aru'], ['deru', 'dasu', 'oriru'], ['miru', 'tsukeru', 'kesu'], ['hataraku', 'motsu', 'tsukuru'], ['matsu', 'tomeru', 'isogu'], ['unten', 'tomeru'], ['dekiru', 'wakaru', 'owaru'], ['kaku', 'benkyou'], ['toru', 'miseru', 'kopii'], ['kiku', 'utau'],
  ['hairu', 'deru', 'iku', 'kaeru', 'dasu', 'ireru', 'noru'], ['sumu', 'kaeru', 'iru'], ['shiru', 'wakaru', 'hanasu', 'dekiru'], ['uru', 'kau', 'harau', 'ageru'], ['odoru', 'utau', 'kiku', 'asobu'], ['suwaru', 'yasumu', 'tsukareru', 'oriru'], ['tamesu', 'nomu', 'taberu', 'wakaru'], ['narabu', 'matsu', 'iku', 'au'], ['tsukau', 'kakeru', 'shigoto', 'shuuri', 'tsukeru'],
  ['shinpai', 'tsukareru', 'isogu', 'wakaru', 'shinu'], ['wasureru', 'iku', 'aruku', 'isogu', 'kaeru', 'deru', 'shinpai'], ['tariru', 'suwaru', 'narabu', 'matsu', 'yasumu'], ['kowareru', 'suwaru', 'shuuri', 'dasu'],
];
const alike = (a?: Scene, b?: Scene): boolean => !!a && !!b && ALIKE.some((g) => g.includes(a) && g.includes(b));

interface AdjWord { jp: string; fr: string; about?: string | undefined; scene?: Scene | undefined }
/** Mots assez différents pour être de mauvaises réponses sans discussion. */
const decoys = (word: AdjWord, pool: readonly AdjWord[], rng: Rng, avoid: AdjWord[] = []): string[] => {
  const no = [word, ...avoid];
  const fine = (w: AdjWord): boolean => no.every((x) => toKana(x.jp) !== toKana(w.jp) && !senses(w.fr).some((s) => senses(x.fr).includes(s))) && !alike(word.scene, w.scene);
  const kept: AdjWord[] = [];
  for (const w of shuffle(pool, rng)) if (fine(w) && kept.every((k) => toKana(k.jp) !== toKana(w.jp))) kept.push(w);
  return kept.slice(0, 3).map((w) => w.jp);
};

export function makeSceneQuiz(word: AdjWord & { scene?: Scene | undefined }, pool: readonly AdjWord[], rng: Rng, ask = 'Quel adjectif va avec ce dessin ?'): Choice {
  return { ask, prompt: '', options: shuffle([word.jp, ...decoys(word, pool, rng)], rng), answer: word.jp, explain: `${word.jp} : ${word.fr}.`, scene: word.scene };
}
export function makeOpposite(word: AdjWord, opposite: AdjWord, pool: readonly AdjWord[], rng: Rng): Choice {
  return { ask: 'Quel est le contraire ?', prompt: word.about ? `${word.jp} (${word.about})` : word.jp, options: shuffle([opposite.jp, ...decoys(opposite, pool, rng, [word])], rng), answer: opposite.jp, explain: `${word.jp} : ${word.fr}. ${opposite.jp} : ${opposite.fr}.` };
}
