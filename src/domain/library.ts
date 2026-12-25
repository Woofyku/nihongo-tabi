import type { CounterItem, GrammarItem, KanjiItem, LessonData, Pack, VocabItem } from './pack';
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
  private index: { entry: Entry; text: string }[] | null = null;

  constructor(readonly packs: Pack[]) {
    this.lessons = packs
      .flatMap((pack) => pack.lessons.map((lesson) => ({ key: `${pack.id}/${lesson.id}`, pack, lesson })))
      .sort((a, b) => a.lesson.order - b.lesson.order || a.key.localeCompare(b.key));
    const collect = <T extends { id: string }>(kind: Kind, get: (l: LessonData) => T[]): Entry<T>[] =>
      this.lessons.flatMap((lesson) => get(lesson.lesson).map((item) => ({ key: `${kind}:${lesson.key}/${item.id}`, kind, lesson, item })));
    this.vocab = collect('vocab', (l) => l.vocab);
    this.kanji = collect('kanji', (l) => l.kanji);
    this.grammar = collect('grammar', (l) => l.grammar);
    this.counters = collect('counter', (l) => l.counters ?? []);
    this.byKey = new Map(this.entries().map((e) => [e.key, e]));
  }

  entries(): Entry[] { return [...this.grammar, ...this.counters, ...this.vocab, ...this.kanji]; }
  lesson(key: string): LessonRef | undefined { return this.lessons.find((l) => l.key === key); }
  get(key: string): Entry | undefined { return this.byKey.get(key); }
  /** Ordre d'apprentissage : la dernière leçon d'abord, car c'est la plus difficile. */
  cardIds(): string[] {
    return [...this.lessons].reverse().flatMap((l) => this.entries().filter((e) => e.lesson === l && (e.item as Partial<VocabItem>).card !== false).map((e) => e.key));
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

  search(query: string): Entry[] {
    const q = normalize(query);
    if (!q) return this.entries();
    this.index ??= this.entries().map((entry) => ({ entry, text: searchable(entry) }));
    return this.index.filter((x) => x.text.includes(q)).map((x) => x.entry);
  }
}

function searchable({ kind, item }: Entry): string {
  const fr = (s: string | undefined): string => normalize(s ?? '');
  const jp = (s: string): string => {
    if (!s) return '';
    const kana = toKana(s);
    const said = /[はへ]/.test(kana) ? spoken(kana) : kana;
    return normalize(`${toSurface(s)}\n${kana}\n${toRomaji(kana)}${said === kana ? '' : `\n${toRomaji(said)}`}`);
  };
  if (kind === 'vocab') {
    const v = item as VocabItem;
    const forms = v.group ? FORM_IDS.map((f) => jp(conjugate({ jp: v.jp, group: v.group! }, f).jp)) : [];
    const adj = v.adj ? ADJ_FORM_IDS.map((f) => jp(adjective(v.jp, v.adj!, f).jp)) : [];
    return [fr(v.fr), fr(v.about), jp(v.note ?? ''), jp(v.jp), ...forms, ...adj].join('\n');
  }
  if (kind === 'kanji') {
    const k = item as KanjiItem;
    return [k.char, fr(k.fr), jp(k.note ?? ''), ...(k.words ?? []).flatMap((w) => [jp(w.jp), fr(w.fr)]), ...[...k.on, ...k.kun].map((r) => jp(r.replace('.', '')))].join('\n');
  }
  if (kind === 'counter') {
    const c = item as CounterItem;
    return [fr(c.fr), jp(c.note ?? ''), jp(c.jp), jp(c.ask ?? ''), ...c.forms.map((f) => jp(f.jp)), ...(c.examples ?? []).flatMap((e) => [jp(e.jp), fr(e.fr)])].join('\n');
  }
  const g = item as GrammarItem;
  return [fr(g.title), fr(g.summary), fr(g.note), ...g.examples.flatMap((e) => [jp(e.jp), fr(e.fr)])].join('\n');
}
