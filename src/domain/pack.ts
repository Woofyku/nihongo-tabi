import { z } from 'zod';
import { FORM_IDS, assertVerb } from './conjugation';
import { ADJ_FORM_IDS, assertAdjective } from './adjectives';
import { PARTS } from './body';
import { toKana } from './japanese';

// Le mode « jit » de zod utilise new Function, interdit par notre politique de sécurité.
z.config({ jitless: true });

export const PACK_FORMAT = 'nihongo-tabi-pack';

export const Id = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
/** Refuse les caractères de contrôle et ceux qui inversent ou cachent du texte. */
// eslint-disable-next-line no-control-regex
const HIDDEN = /[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/;
const text = (max: number) => z.string().trim().min(1).max(max).refine((s) => !HIDDEN.test(s), 'caractère invisible interdit');
export const Short = text(120);
const Long = text(2000);
const list = <T extends z.ZodType>(item: T, max: number) => z.array(item).max(max);

/** Un dessin par adjectif courant. Un chiffre distingue les homonymes : takai (prix), takai2 (hauteur). */
export const ADJ_SCENES = [
  'ookii', 'chiisai', 'atarashii', 'furui', 'atsui', 'samui', 'atsui2', 'tsumetai', 'muzukashii', 'yasashii', 'tsuyoi', 'yowai', 'nagai', 'mijikai',
  'takai', 'yasui', 'takai2', 'hikui', 'omoshiroi', 'tsumaranai', 'oishii', 'mazui', 'tooi', 'chikai', 'hiroi', 'semai', 'ii', 'warui', 'hayai', 'osoi',
  'hayai2', 'osoi2', 'isogashii', 'hima', 'tanoshii', 'akarui', 'kurai', 'futoi', 'hosoi', 'amai', 'karai', 'ureshii', 'kanashii', 'atatakai', 'suzushii',
  'akai', 'aoi', 'kiiroi', 'shiroi', 'kuroi', 'omoi', 'karui', 'ooi', 'sukunai', 'katai', 'yawarakai', 'usui', 'atsui3', 'shizuka', 'nigiyaka', 'kantan',
  'fukuzatsu', 'kirei', 'kitanai', 'benri', 'fuben', 'jouzu', 'heta', 'suki', 'kirai', 'raku', 'taihen', 'taisetsu', 'muda', 'muri', 'hitsuyou', 'majime',
  'hen', 'shiawase', 'joubu', 'teinei', 'anzen', 'kiken', 'hansamu', 'yuumei', 'shinsetsu', 'genki', 'suteki', 'tokui', 'kakkoii', 'itai', 'hoshii', 'kawaii', 'daijoubu', 'nemui',
  'wakai', 'abunai', 'sugoi', 'subarashii', 'utsukushii', 'urusai',
] as const;
/** Un dessin par verbe. Un chiffre distingue les homonymes : toru (une photo), toru2 (prendre) ; kiru (s'habiller), kiru2 (couper). */
export const ACTION_SCENES = [
  'aru', 'iru', 'iku', 'kuru', 'kaeru', 'taberu', 'nomu', 'miru', 'kiku', 'yomu', 'kaku', 'kau', 'toru', 'suu', 'au', 'benkyou', 'ageru', 'morau',
  'kasu', 'kariru', 'oshieru', 'narau', 'kakeru', 'okuru', 'yobu', 'hanasu', 'harau', 'arau', 'akeru', 'shimeru', 'tsukeru', 'kesu', 'oku', 'toru2',
  'ireru', 'dasu', 'noru', 'oriru', 'aruku', 'hashiru', 'tenisu', 'toranpu', 'shigoto', 'sanpo', 'sentaku', 'souji', 'unten', 'shuuri', 'kekkon',
  'okiru', 'neru', 'tsukuru', 'utau', 'hataraku', 'asobu', 'oyogu', 'matsu', 'motsu', 'owaru', 'yasumu', 'shinu', 'isogu', 'abiru', 'kiru', 'kiru2',
  'dekiru', 'wakaru', 'tetsudau', 'tsukareru', 'deru', 'tomeru', 'miseru', 'shokuji', 'kopii',
  'tsukau', 'sumu', 'shiru', 'uru', 'odoru', 'suwaru', 'tamesu', 'narabu', 'hairu',
  'shinpai', 'wasureru', 'tariru', 'kowareru',
  'naru', 'hiku', 'oboeru', 'suteru', 'kaesu', 'kaeru2', 'yoru', 'tatsu', 'nugu',
  'haku', 'kaburu', 'kakeru2', 'tsukeru2', 'sasu', 'tomaru', 'tazuneru', 'kenkyuu', 'kakaru', 'dekakeru', 'ryokou',
] as const;
/** Un dessin par classificateur : ce qu'il sert à compter. */
export const COUNTER_SCENES = ['c-kai', 'c-tsu', 'c-nin', 'c-ban', 'c-mai', 'c-hai', 'c-hon', 'c-sai', 'c-ji', 'c-fun'] as const;
/** Pages de Repères vers lesquelles une leçon peut renvoyer. */
/** Animations à manipuler (src/domain/demos.ts). Après le tiret : le réglage de départ. */
export const DEMO_IDS = ['distance', 'distance-noun', 'positions', 'aller', 'voyage', 'cadeau', 'cadeau-nihongo', 'duree', 'duree-span', 'machine', 'machine-te', 'machine-nai', 'machine-ta', 'machine-dictionary', 'moment', 'moment-noun', 'comparer', 'comparer-asked', 'devenir', 'air', 'habits'] as const;
export type DemoId = (typeof DEMO_IDS)[number];
export const PAGES = ['formes', 'calendrier', 'fetes', 'habits'] as const;
/** Petits dessins fournis par le site : positions, démonstratifs, adjectifs, verbes. */
export const SCENES = ['ue', 'shita', 'naka', 'soto', 'mae', 'ushiro', 'yoko', 'migi', 'hidari', 'aida', 'kore', 'sore', 'are', ...ADJ_SCENES, ...ACTION_SCENES, ...COUNTER_SCENES] as const;
export type Scene = (typeof SCENES)[number];

const Vocab = z.strictObject({
  id: Id, jp: Short, fr: Short, group: z.enum(['godan', 'ichidan', 'suru', 'kuru']).optional(), note: Long.optional(),
  /** Titre sous lequel ranger le mot dans la fiche. */
  theme: Short.optional(),
  scene: z.enum(SCENES).optional(),
  /** Le mot dans son expression, avec la bonne particule : 電車に 乗ります. */
  phrase: Short.optional(),
  /** Adjectif : en い, ou en な (écrit sans son な). */
  adj: z.enum(['i', 'na']).optional(),
  /** Identifiant de l'adjectif contraire, dans n'importe quelle leçon du lot. */
  opposite: Id.optional(),
  /** Précision affichée à côté d'un homonyme : 高い (prix), 高い (taille). */
  about: text(30).optional(),
  /** Partie du corps, reliée au personnage en 3D. */
  part: z.enum(PARTS).optional(),
  /** Verbe appris en ます : `jp` reste la forme neutre, mais l'élève voit いきます. */
  polite: z.literal(true).optional(),
  /** `false` : mot secondaire, consultable mais sans carte de révision. */
  card: z.boolean().optional(),
  /** Le mot dans la liste de A à Z : son écriture en kanji s'il a été appris en hiragana, son sens en un ou deux mots. `family` et `core` ne servent plus : ils restent admis pour les fichiers d'avant. */
  gloss: z.strictObject({ jp: Short.optional(), fr: text(24).optional(), family: z.enum(['verbes', 'temps', 'lieux', 'gens', 'repas', 'objets', 'petits']).optional(), core: z.literal(true).optional() }).optional(),
});
const Example = z.strictObject({ jp: Short, fr: text(300) });
/** Un trait : un chemin SVG dans un carré de 109, et rien d'autre. */
const Stroke = z.string().max(600).regex(/^[Mm][\d\s.,-]+(?:[CcSsLlHhVvQqTt][\d\s.,-]+)*$/);
const Kanji = z.strictObject({
  id: Id, char: text(4), on: list(Short, 12), kun: list(Short, 12), fr: Short, note: Long.optional(), words: list(Example, 12).optional(),
  /** Les traits, dans l'ordre d'écriture. */
  strokes: list(Stroke, 40).optional(),
});
const Grammar = z.strictObject({
  id: Id, title: Short, summary: Long, form: z.enum(FORM_IDS).optional(), examples: list(Example, 20), note: Long.optional(),
  /** Forme d'adjectif que la règle enseigne : elle entre alors dans les exercices. */
  adj: z.enum(ADJ_FORM_IDS).optional(),
  /** L'animation qui montre la règle. */
  demo: z.enum(DEMO_IDS).optional(),
});
/** Un but de la leçon : ce que l'élève sait dire ensuite. Une phrase modèle, ou quelques lignes à comparer. */
const Goal = z.strictObject({
  say: Short,
  /** Le japonais en grand sur sa tuile, quand celui que le site trouve seul ne convient pas (`signOf`, plan.ts). */
  sign: text(16).optional(),
  /** Règle de la leçon qui l'explique. */
  rule: Id.optional(),
  /** `key` : le morceau de la phrase à surligner, écrit pareil, furigana compris. */
  jp: text(300).optional(), key: Short.optional(), fr: text(300).optional(),
  /** `stem` et `end` : ce que devient le mot, base puis terminaison. */
  rows: z.array(z.strictObject({ label: Short, jp: Short, stem: Short.optional(), end: Short.optional() }).refine((r) => !r.end || !!r.stem, 'terminaison sans base')).min(1).max(8).optional(),
}).refine((g) => !!g.jp || !!g.rows, 'phrase modèle ou lignes attendues')
  .refine((g) => !!g.jp === !!g.fr, 'phrase modèle et traduction vont ensemble')
  .refine((g) => !g.key || !!g.jp?.includes(g.key), 'mot à surligner absent de la phrase');
const SentenceSchema = z.strictObject({
  id: Id, tokens: z.array(Short).min(2).max(16), fr: text(300), particle: z.int().min(0).optional(),
  distractors: list(Short, 6).optional(), alternatives: list(text(300), 8).optional(), note: Long.optional(),
});
/** Classificateur : un mot-outil pour compter, avec la lecture de chaque nombre. */
const Counter = z.strictObject({
  id: Id, jp: Short, fr: Short, note: Long.optional(), ask: Short.optional(), examples: list(Example, 8).optional(),
  scene: z.enum(COUNTER_SCENES).optional(),
  /** Ce que l'on compte ainsi : えんぴつ, ビール… Sert à l'exercice « quel classificateur ? ». */
  things: list(Example, 12).optional(),
  forms: z.array(z.strictObject({ n: text(8), jp: Short, also: list(Short, 4).optional() })).min(1).max(20),
});
/** Échelle de nuance, de la plus forte à la plus faible : とても, すこし, あまり, ぜんぜん… */
const Scale = z.strictObject({
  id: Id, title: Short, jp: Short.optional(), start: Short, note: Long.optional(),
  rows: z.array(z.strictObject({ word: Short.optional(), end: Short, fr: Short })).min(2).max(8),
});
/** Question à choix, tirée d'un exercice du cours. `＿＿` marque le trou. */
const Quiz = z.strictObject({
  id: Id, ask: Short, prompt: text(300), answer: Short, wrong: z.array(Short).min(1).max(5), explain: text(400), scene: z.enum(SCENES).optional(),
  /** Règle de la leçon mise en jeu : sert à repérer ce qui reste à travailler. */
  rule: Id.optional(),
}).refine((q) => new Set([q.answer, ...q.wrong]).size === q.wrong.length + 1, 'réponses en double');
/** `title` ouvre un nouveau dialogue ; `extra` : écrit pour s'entraîner, il ne vient pas du cours. */
const Line = z.strictObject({ who: text(20), jp: text(300), fr: text(300), title: Short.optional(), extra: z.literal(true).optional() });
/** Petit tableau à lire en ligne : paires à ne pas confondre, pays et langues… */
const Table = z.strictObject({
  title: Short, intro: Long.optional(), head: z.array(Short).min(2).max(4),
  rows: z.array(z.array(z.strictObject({ jp: Short.optional(), fr: Short.optional() })).min(2).max(4)).min(1).max(40),
});
const Lesson = z.strictObject({
  id: Id, order: z.int().min(0).max(9999), title: Short, summary: Long,
  /** Nom court, sur la tuile de l'accueil : « Devenir ». Sinon, le début du titre. */
  short: text(16).optional(),
  /** Remplace « Leçon 11 » pour un chapitre à part : « Kanji ». */
  label: text(20).optional(),
  /** Kanji étudiés ici, dans l'ordre du cours, même s'ils sont rangés dans une autre leçon du lot. */
  sheets: text(200).optional(),
  /** Kanji qui sert de repère visuel à la leçon. */
  emblem: text(2).optional(),
  /** Le résumé de la leçon : « Après cette leçon, tu sais… ». Remplace `summary` à l'écran ; `points` devient « Bon à savoir ». */
  goals: list(Goal, 10).optional(),
  /** L'essentiel de la leçon, en quelques phrases. */
  points: list(text(400), 12),
  /** Affiche un lien vers le tableau des kana. */
  kana: z.boolean().optional(),
  quiz: list(Quiz, 80).optional(),
  /** La leçon enseigne les durées : trois ans, deux heures. */
  spans: z.literal(true).optional(),
  /** Exercice de lecture des nombres, jusqu'à ce maximum. */
  numbers: z.int().min(10).max(9_999_999).optional(),
  /** Pages de Repères qui complètent la leçon. */
  see: list(z.enum(PAGES), PAGES.length).optional(),
  /** Ouvre l'horloge et l'exercice de lecture de l'heure. */
  clock: z.boolean().optional(),
  scales: list(Scale, 12).optional(),
  counters: list(Counter, 30).optional(),
  dialogue: list(Line, 60).optional(), tables: list(Table, 12).optional(),
  vocab: list(Vocab, 400), kanji: list(Kanji, 200), grammar: list(Grammar, 60), sentences: list(SentenceSchema, 200),
}).superRefine((lesson, ctx) => {
  const bad = (path: (string | number)[], message: string): void => { ctx.addIssue({ code: 'custom', path, message }); };
  for (const key of ['vocab', 'kanji', 'grammar', 'sentences', 'counters', 'quiz', 'scales'] as const) {
    const seen = new Set<string>();
    lesson[key]?.forEach((item, i) => {
      if (seen.has(item.id)) bad([key, i, 'id'], `identifiant en double : ${item.id}`);
      seen.add(item.id);
    });
  }
  lesson.vocab.forEach((v, i) => {
    if (v.adj) {
      if (v.group) bad(['vocab', i, 'adj'], 'un mot ne peut pas être verbe et adjectif');
      try { assertAdjective(v.jp, v.adj); } catch (e) { bad(['vocab', i, 'adj'], (e as Error).message); }
    }
    if (!v.group) { if (v.polite) bad(['vocab', i, 'polite'], 'réservé aux verbes'); return; }
    try { assertVerb({ jp: v.jp, group: v.group }); } catch (e) { bad(['vocab', i, 'group'], (e as Error).message); }
  });
  lesson.goals?.forEach((g, i) => { if (g.rule && !lesson.grammar.some((r) => r.id === g.rule)) bad(['goals', i, 'rule'], `règle introuvable : ${g.rule}`); });
  lesson.quiz?.forEach((q, i) => { if (q.rule && !lesson.grammar.some((r) => r.id === q.rule)) bad(['quiz', i, 'rule'], `règle introuvable : ${q.rule}`); });
  lesson.tables?.forEach((t, i) => t.rows.forEach((r, j) => {
    if (r.length !== t.head.length) bad(['tables', i, 'rows', j], 'nombre de colonnes différent du titre');
  }));
  lesson.sentences.forEach((s, i) => {
    if (s.particle !== undefined && s.particle >= s.tokens.length) bad(['sentences', i, 'particle'], 'position hors de la phrase');
  });
});

export const PackSchema = z.strictObject({
  format: z.literal(PACK_FORMAT), version: z.literal(1), id: Id, title: Short, lessons: z.array(Lesson).min(1).max(100),
}).superRefine((p, ctx) => {
  if (new Set(p.lessons.map((l) => l.id)).size !== p.lessons.length) ctx.addIssue({ code: 'custom', path: ['lessons'], message: 'leçon en double' });
  const adjectives = new Set(p.lessons.flatMap((l) => l.vocab.flatMap((v) => (v.adj ? [v.id] : []))));
  const signs = new Set(p.lessons.flatMap((l) => l.kanji.map((k) => k.char)));
  p.lessons.forEach((l, i) => { for (const c of l.sheets ?? '') if (!signs.has(c)) ctx.addIssue({ code: 'custom', path: ['lessons', i, 'sheets'], message: `kanji introuvable : ${c}` }); });
  p.lessons.forEach((l, i) => l.vocab.forEach((v, j) => {
    if (v.opposite && !adjectives.has(v.opposite)) ctx.addIssue({ code: 'custom', path: ['lessons', i, 'vocab', j, 'opposite'], message: `contraire introuvable : ${v.opposite}` });
  }));
});

export type Pack = z.infer<typeof PackSchema>;
export type LessonData = Pack['lessons'][number];
export type VocabItem = LessonData['vocab'][number];
export type KanjiItem = LessonData['kanji'][number];
export type GrammarItem = LessonData['grammar'][number];
export type QuizItem = NonNullable<LessonData['quiz']>[number];
export type ScaleItem = NonNullable<LessonData['scales']>[number];
export type GoalItem = NonNullable<LessonData['goals']>[number];
export type Example = z.infer<typeof Example>;
export type CounterItem = NonNullable<LessonData['counters']>[number];

/** Textes où un kanji apparaît sans sa lecture. Le grand signe et son explication font exception. */
export function withoutFurigana(pack: Pack): string[] {
  const found: string[] = [];
  const walk = (value: unknown, path: string[]): void => {
    if (typeof value === 'string') { if (/[々\u3400-\u9fff]/.test(toKana(value))) found.push(`${path.join(' › ')} : ${value}`); return; }
    if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) {
      if (k !== 'emblem' && k !== 'scene' && k !== 'sheets' && !(path[1] === 'kanji' && (k === 'char' || k === 'note'))) walk(v, [...path, k]);
    }
  };
  for (const l of pack.lessons) walk(l, [l.id]);
  return found;
}
