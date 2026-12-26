import { senses, shuffle, type Choice, type Rng } from './exercises';
import { toKana } from './japanese';
import type { Scene } from './pack';

export type AdjKind = 'i' | 'na';
export const ADJ_FORMS = {
  desu: { label: 'affirmation', use: 'c’est…' }, kunai: { label: 'négation', use: 'ce n’est pas…' },
  katta: { label: 'passé', use: 'c’était…' }, kunakatta: { label: 'passé négatif', use: 'ce n’était pas…' },
  nom: { label: 'devant un nom', use: '〜 remplace le nom' }, te: { label: 'liaison', use: '… et …' },
  naru: { label: 'devenir', use: 'cela devient…' }, sou: { label: 'avoir l’air', use: 'cela a l’air…' },
} as const;
export type AdjForm = keyof typeof ADJ_FORMS;
export const ADJ_FORM_IDS = Object.keys(ADJ_FORMS) as [AdjForm, ...AdjForm[]];
/** Les premières formes du cours, connues dès que l'on a des adjectifs. Les autres attendent leur règle. */
export const FIRST_ADJ_FORMS = ['kunai', 'nom', 'te'] as const satisfies AdjForm[];

export function assertAdjective(jp: string, kind: AdjKind): void {
  if (kind === 'i' && !jp.endsWith('い')) throw new Error(`« ${toKana(jp)} » ne se termine pas par い`);
}

/** いい change de base : よくない, よくて. かわいい ou ちいさい sont réguliers. */
const isGood = (jp: string): boolean => jp === 'いい' || jp.endsWith('かっこいい');

/** Ce qui se voit d'un coup d'œil n'« a pas l'air ». かわいそう existe, mais veut dire « le pauvre ! ». */
const PLAIN_TO_SEE = ['かわいい', 'きれい', 'うつくしい', 'かっこいい', 'ハンサム', 'すてき', 'ゆうめい', 'あかい', 'あおい', 'しろい', 'くろい', 'きいろい'];
/** Les formes utiles d'un adjectif. */
export const adjForms = (jp: string, kind: AdjKind): AdjForm[] => { assertAdjective(jp, kind); return ADJ_FORM_IDS.filter((f) => f !== 'sou' || !PLAIN_TO_SEE.includes(toKana(jp))); };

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
      katta: () => make(jp, 'でした', 'です devient でした, comme pour un nom.'),
      kunakatta: () => make(jp, 'じゃ ありませんでした', 'On met la négation au passé : じゃ ありません, puis でした.'),
      naru: () => make(jp, 'に なります', 'な disparaît et on ajoute に, puis なります.'),
      sou: () => make(jp, 'そうです', 'な disparaît et on ajoute そうです. C’est une impression, pas une certitude.'),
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
    katta: () => make(base, 'かったです', `${drop}, puis on ajoute かったです. C’est l’adjectif qui porte le passé, です ne change pas.`),
    kunakatta: () => make(base, 'くなかったです', `${drop}, puis on ajoute くなかったです. くありませんでした marche aussi.`),
    naru: () => make(base, 'く なります', `${drop}, puis on ajoute く et なります.`),
    sou: () => (good ? make(base, 'さそうです', 'Exception : いい devient よさ, puis on ajoute そうです.') : make(root, 'そうです', 'On enlève い et on ajoute そうです. C’est une impression, pas une certitude.')),
  }[form]();
}

const ASK: Record<Exclude<AdjForm, 'desu'>, string> = { kunai: 'Mets cet adjectif à la négation.', nom: 'Place cet adjectif devant un nom.', te: 'Relie cet adjectif à un deuxième.',
  katta: 'Mets cet adjectif au passé.', kunakatta: 'Mets cet adjectif au passé négatif.', naru: 'Dis « devenir » avec cet adjectif.', sou: 'Dis « avoir l’air » avec cet adjectif.' };

/** Choisir la bonne forme parmi les erreurs les plus fréquentes, comme さむいくない. */
export function makeAdjForm(jp: string, kind: AdjKind, form: Exclude<AdjForm, 'desu'>, rng: Rng): Choice {
  const { jp: answer, rule } = adjective(jp, kind, form);
  const cut = jp.endsWith('い') ? jp.slice(0, -1) : jp;
  const wrong = kind === 'i'
    ? { kunai: [`${jp}くないです`, `${jp}じゃ ありません`, `${cut}ないです`, `${cut}くないです`], nom: [`${jp}な 〜`, `${jp}の 〜`, `${cut}く 〜`], te: [`${jp}で`, `${jp}くて`, `${cut}て`, `${cut}くて`],
      katta: [`${jp}でした`, `${jp}かったです`, `${cut}くでした`, `${cut}かったです`], kunakatta: [`${jp}じゃ ありませんでした`, `${cut}くないでした`, `${jp}くなかったです`, `${cut}くなかったです`],
      naru: [`${jp}に なります`, `${jp}く なります`, `${cut}に なります`, `${cut}く なります`], sou: [`${jp}そうです`, `${cut}くそうです`, `${jp}なそうです`, `${cut}そうです`] }[form]
    : { kunai: [`${jp}くないです`, `${jp}なじゃ ありません`, `${cut}くないです`, `${jp}ないです`], nom: [`${jp} 〜`, `${jp}の 〜`, `${jp}で 〜`], te: [`${jp}くて`, `${jp}なで`, `${cut}くて`, `${jp}て`],
      katta: [`${jp}かったです`, `${jp}なでした`, `${cut}かったです`, `${jp}くでした`], kunakatta: [`${jp}くなかったです`, `${jp}じゃ ないでした`, `${jp}でしたじゃ ありません`],
      naru: [`${jp}く なります`, `${jp}な なります`, `${cut}く なります`, `${jp}で なります`], sou: [`${jp}なそうです`, `${jp}くそうです`, `${jp}にそうです`] }[form];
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
  ['utsukushii', 'kirei', 'suteki', 'subarashii', 'sugoi', 'ii', 'kakkoii'], ['subarashii', 'sugoi', 'suteki', 'ii', 'jouzu', 'tokui', 'yuumei', 'tanoshii', 'omoshiroi', 'shiawase'], ['urusai', 'nigiyaka', 'taihen', 'hen'], ['abunai', 'kiken', 'hen', 'muri', 'taihen', 'itai'], ['wakai', 'genki', 'atarashii', 'kawaii', 'chiisai'],
  // Verbes
  ['iku', 'aruku', 'sanpo', 'kaeru', 'kuru', 'deru'], ['hashiru', 'isogu', 'owaru', 'aruku'], ['ageru', 'morau', 'miseru', 'kasu', 'kariru', 'okuru', 'tetsudau'], ['au', 'iru', 'kuru', 'yobu', 'hanasu', 'asobu'],
  ['hanasu', 'kakeru', 'yobu'], ['oshieru', 'narau', 'benkyou'], ['shigoto', 'hataraku', 'benkyou'], ['yomu', 'benkyou'], ['kau', 'harau'], ['taberu', 'shokuji', 'tsukuru'], ['neru', 'yasumu', 'tsukareru', 'okiru'],
  ['oku', 'toru2', 'ireru', 'dasu', 'aru'], ['deru', 'dasu', 'oriru'], ['miru', 'tsukeru', 'kesu'], ['hataraku', 'motsu', 'tsukuru'], ['matsu', 'tomeru', 'isogu'], ['unten', 'tomeru'], ['dekiru', 'wakaru', 'owaru'], ['kaku', 'benkyou'], ['toru', 'miseru', 'kopii'], ['kiku', 'utau'],
  ['hairu', 'deru', 'iku', 'kaeru', 'dasu', 'ireru', 'noru'], ['sumu', 'kaeru', 'iru'], ['shiru', 'wakaru', 'hanasu', 'dekiru'], ['uru', 'kau', 'harau', 'ageru'], ['odoru', 'utau', 'kiku', 'asobu'], ['suwaru', 'yasumu', 'tsukareru', 'oriru'], ['tamesu', 'nomu', 'taberu', 'wakaru'], ['narabu', 'matsu', 'iku', 'au'], ['tsukau', 'kakeru', 'shigoto', 'shuuri', 'tsukeru'],
  ['shinpai', 'tsukareru', 'isogu', 'wakaru', 'shinu'], ['wasureru', 'iku', 'aruku', 'isogu', 'kaeru', 'deru', 'shinpai'], ['tariru', 'suwaru', 'narabu', 'matsu', 'yasumu'], ['kowareru', 'suwaru', 'shuuri', 'dasu'],
  ['dekakeru', 'iku', 'deru', 'kaeru', 'aruku', 'sanpo', 'ryokou', 'hairu'], ['ryokou', 'iku', 'tomaru', 'noru', 'sanpo'], ['tomaru', 'neru', 'sumu', 'iru', 'hairu', 'kaeru', 'yasumu', 'iku', 'ryokou'], ['tazuneru', 'iku', 'au', 'kuru', 'yoru', 'hairu', 'miru', 'sanpo', 'ryokou', 'aruku'],
  ['kenkyuu', 'benkyou', 'shigoto', 'miru', 'hataraku', 'tamesu'], ['kakaru', 'matsu', 'iku', 'noru', 'isogu', 'narabu', 'harau'], ['sasu', 'aruku', 'motsu', 'akeru', 'tsukau'], ['haku', 'tatsu', 'okiru'],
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
