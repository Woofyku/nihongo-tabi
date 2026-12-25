import type { CounterItem, GrammarItem, KanjiItem, LessonData, Pack, VocabItem } from './pack';
import type { Word } from './progress';
import type { Sentence } from './exercises';
import { FORM_IDS, conjugate, type FormId, type Verb } from './conjugation';
import { ADJ_FORM_IDS, adjective } from './adjectives';
import { toKana, toSurface } from './japanese';
import { spoken, toRomaji } from './romaji';

export interface LessonRef { key: string; pack: Pack; lesson: LessonData }
export type Kind = 'vocab' | 'kanji' | 'grammar' | 'counter';
export interface Entry<T = VocabItem | KanjiItem | GrammarItem | CounterItem> { key: string; kind: Kind; lesson: LessonRef; item: T }

export const normalize = (s: string): string => {
  const low = s.toLowerCase().replace(/[’']/g, '').trim();
  // Décomposer coûte cher sur des milliers de formes : on ne le fait que s'il y a un accent à enlever.
  return /[\u00c0-\u036f\u3099\u309a]/.test(low) ? low.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC') : low;
};

/** Grand kanji affiché sur la tuile d'une leçon. */
export const emblem = (l: LessonData): string =>
  l.emblem ?? l.kanji[0]?.char ?? ([...toSurface(l.vocab[0]?.jp ?? '')][0] || '本');

/** « Leçon 11 », le nom d'un chapitre à part, ou rien. */
export const lessonName = (l: LessonData): string => l.label ?? (l.order ? `Leçon ${l.order}` : '');

/** Quelques lettres pour une petite tuile. */
export const shortTitle = (l: LessonData): string => l.short ?? l.title.split(/\s*[,:]/)[0]!;
/** Les leçons dans l'ordre du cours, puis les chapitres à part. */
export const inCourse = (lib: Library): LessonRef[] => [...lib.lessons.filter((l) => !l.lesson.label), ...lib.lessons.filter((l) => l.lesson.label)];
/** Bleu, pêche, lilas, vert, gris : les couleurs du site, par numéro. */
export type Tone = 0 | 1 | 2 | 3 | 4;
/** La couleur d'une leçon : une par groupe de quatre. Un chapitre à part reste gris. */
export const toneOf = (lib: Library, ref: LessonRef): Tone => (ref.lesson.label ? 4 : ([0, 3, 1, 2] as const)[Math.floor(inCourse(lib).indexOf(ref) / 4) % 4]!);

/** Le mot tel que le cours l'enseigne : いきます pour un verbe appris en ます, しずか [な] pour un adjectif en な. */
export const taught = (v: VocabItem): string => (v.adj === 'na' ? `${v.jp} [な]` : v.polite && v.group ? conjugate({ jp: v.jp, group: v.group }, 'masu').jp : v.jp);

/** Formes verbales déjà vues en cours, de la plus ancienne à la plus récente. */
export const seenForms = (lib: Library): FormId[] => [...new Set(lib.grammar.flatMap((g) => g.item.form ?? []))];

export class Library {
  readonly lessons: LessonRef[];
  readonly vocab: Entry<VocabItem>[];
  readonly kanji: Entry<KanjiItem>[];
  readonly grammar: Entry<GrammarItem>[];
  readonly counters: Entry<CounterItem>[];
  private readonly byKey: Map<string, Entry>;
  /** Les mots de l'élève, rangés comme une leçon à part : ils se cherchent et se révisent, sans figurer parmi les leçons. */
  readonly own: LessonRef | undefined;
  private index: Indexed[] | null = null;

  constructor(readonly packs: Pack[], words: readonly Word[] = []) {
    this.own = words.length ? ownLesson(words) : undefined;
    this.lessons = packs
      .flatMap((pack) => pack.lessons.map((lesson) => ({ key: `${pack.id}/${lesson.id}`, pack, lesson })))
      .sort((a, b) => a.lesson.order - b.lesson.order || a.key.localeCompare(b.key));
    const collect = <T extends { id: string }>(kind: Kind, get: (l: LessonData) => T[]): Entry<T>[] =>
      [...this.lessons, ...(this.own ? [this.own] : [])].flatMap((lesson) => get(lesson.lesson).map((item) => ({ key: `${kind}:${lesson.key}/${item.id}`, kind, lesson, item })));
    this.vocab = collect('vocab', (l) => l.vocab);
    this.kanji = collect('kanji', (l) => l.kanji);
    this.grammar = collect('grammar', (l) => l.grammar);
    this.counters = collect('counter', (l) => l.counters ?? []);
    this.byKey = new Map(this.entries().map((e) => [e.key, e]));
  }

  entries(): Entry[] { return [...this.grammar, ...this.counters, ...this.vocab, ...this.kanji]; }
  lesson(key: string): LessonRef | undefined { return this.lessons.find((l) => l.key === key); }
  /** D'où vient un mot : une leçon, ou les mots de l'élève. */
  source(key: string): LessonRef | undefined { return this.own?.key === key ? this.own : this.lesson(key); }
  get(key: string): Entry | undefined { return this.byKey.get(key); }
  /** Ordre d'apprentissage : ses propres mots, puis la dernière leçon, car c'est la plus difficile. */
  cardIds(): string[] {
    return [...(this.own ? [this.own] : []), ...[...this.lessons].reverse()].flatMap((l) => this.entries().filter((e) => e.lesson === l && (e.item as Partial<VocabItem>).card !== false).map((e) => e.key));
  }
  verbs(): Verb[] {
    return this.vocab.flatMap(({ item }) => (item.group ? [{ jp: item.jp, group: item.group }] : []));
  }
  /** Les kanji d'une leçon. Avec `sheets`, ceux du cours dans son ordre, où qu'ils soient rangés. */
  kanjiOf(ref: LessonRef): Entry<KanjiItem>[] {
    const pack = this.kanji.filter((e) => e.lesson.pack === ref.pack);
    return ref.lesson.sheets ? [...ref.lesson.sheets].flatMap((c) => pack.find((e) => e.item.char === c) ?? []) : pack.filter((e) => e.lesson === ref);
  }
  /** Tous les kanji, chacun une fois : d'abord les chapitres à fiches, puis les leçons, de la dernière à la première. */
  kanjiGroups(): { lesson: LessonRef; list: Entry<KanjiItem>[] }[] {
    const seen = new Set<Entry>();
    const order = [...this.lessons].reverse().sort((a, b) => Number(!!b.lesson.sheets) - Number(!!a.lesson.sheets));
    return order.map((lesson) => ({ lesson, list: this.kanjiOf(lesson).filter((e) => !seen.has(e) && seen.add(e)) })).filter((g) => g.list.length);
  }
  private adjectiveList: Entry<VocabItem>[] | null = null;
  adjectives(): Entry<VocabItem>[] { return (this.adjectiveList ??= this.vocab.filter((e) => e.item.adj)); }
  /** Le contraire peut être déclaré d'un seul côté, ou dans une autre leçon. */
  opposite(e: Entry<VocabItem>): Entry<VocabItem> | undefined {
    const near = (id: string): Entry<VocabItem> | undefined => {
      const same = this.adjectives().filter((x) => x.item.id === id && x.lesson.pack === e.lesson.pack);
      return same.find((x) => x.lesson === e.lesson) ?? same[0];
    };
    return e.item.opposite ? near(e.item.opposite) : this.adjectives().find((x) => x.item.opposite === e.item.id && x.lesson.pack === e.lesson.pack);
  }
  sentences(): Sentence[] { return this.lessons.flatMap((l) => l.lesson.sentences); }

  /** Du plus proche au plus lointain : le mot lui-même, un de ses sens, une de ses formes, puis tout ce qui le cite. */
  search(query: string): Entry[] {
    const q = normalize(query);
    if (!q) return this.entries();
    this.index ??= this.entries().map(searchable);
    return this.index.filter((x) => x.text.includes(q)).map((x) => ({ x, d: distance(x, q) })).sort((a, b) => a.d - b.d).map(({ x }) => x.entry);
  }
}

const ownLesson = (words: readonly Word[]): LessonRef => {
  const lesson: LessonData = { id: 'mots', order: 0, label: 'Mes mots', title: 'Mes mots', summary: 'Mes mots', points: [], vocab: words.map(({ id, jp, fr }) => ({ id, jp, fr })), kanji: [], grammar: [], sentences: [] };
  return { key: 'moi/mots', lesson, pack: { format: 'nihongo-tabi-pack', version: 1, id: 'moi', title: 'Mes mots', lessons: [lesson] } };
};

/** `head` : le mot ou le nom de la règle, dans toutes ses écritures. `senses` : ses sens un par un. `forms` : ses formes conjuguées. `text` : tout, exemples compris. */
interface Indexed { entry: Entry; head: string[]; senses: string[]; forms: string[]; text: string }
function distance({ head, senses, forms }: Indexed, query: string): number {
  const q = query.replace(/〜/g, '') || query, near = [...head, ...senses];
  if (head.includes(q)) return 0;
  if (senses.includes(q)) return 1;
  if (forms.includes(q)) return 2;
  if (near.some((s) => ` ${s} `.includes(` ${q} `))) return 3;
  return near.some((s) => s.startsWith(q)) ? 4 : near.some((s) => s.includes(q)) ? 5 : 6;
}

/** « entrée, porte (d'un lieu) » : entrée, porte. */
const sensesOf = (fr: string): string[] => fr.replace(/\s*\([^)]*\)/g, '').split(/\s*[,;/]\s*/);

function searchable(entry: Entry): Indexed {
  const { kind, item } = entry;
  const fr = (s: string | undefined): string => normalize(s ?? '');
  const jp = (s: string): string[] => {
    if (!s) return [];
    const kana = toKana(s), said = /[はへ]/.test(kana) ? spoken(kana) : kana;
    return normalize(`${toSurface(s)}\n${kana}\n${toRomaji(kana)}${said === kana ? '' : `\n${toRomaji(said)}`}`).split('\n');
  };
  const made = (head: string[], meaning: string, forms: string[], ...rest: string[]): Indexed => {
    const senses = sensesOf(meaning);
    return { entry, head: [...head, meaning].map((s) => s.replace(/〜/g, '')), senses, forms, text: [...head, meaning, ...forms, ...rest].join('\n') };
  };
  if (kind === 'vocab') {
    const v = item as VocabItem;
    const forms = [...(v.group ? FORM_IDS.map((f) => conjugate({ jp: v.jp, group: v.group! }, f).jp) : []), ...(v.adj ? ADJ_FORM_IDS.map((f) => adjective(v.jp, v.adj!, f).jp) : [])];
    return made([...jp(v.jp), ...(v.polite ? jp(taught(v)) : []), ...jp(v.gloss?.jp ?? '')], fr(v.fr), forms.flatMap(jp), fr(v.about), ...jp(v.note ?? ''));
  }
  if (kind === 'kanji') {
    const k = item as KanjiItem;
    return made([k.char], fr(k.fr), [...k.on, ...k.kun].flatMap((r) => jp(r.replace('.', ''))), ...jp(k.note ?? ''), ...(k.words ?? []).flatMap((w) => [...jp(w.jp), fr(w.fr)]));
  }
  if (kind === 'counter') {
    const c = item as CounterItem;
    return made(jp(c.jp), fr(c.fr), c.forms.flatMap((f) => jp(f.jp)), ...jp(c.note ?? ''), ...jp(c.ask ?? ''), ...(c.examples ?? []).flatMap((e) => [...jp(e.jp), fr(e.fr)]));
  }
  const g = item as GrammarItem, [name, ...meaning] = g.title.split(' : ');
  return made(jp(name!), fr(meaning.join(' : ')), [], fr(g.title), fr(g.summary), fr(g.note), ...g.examples.flatMap((e) => [...jp(e.jp), fr(e.fr)]));
}
