import type { GrammarItem, KanjiItem, LessonData, Pack, VocabItem } from './pack';
import type { Sentence } from './exercises';
import { FORM_IDS, conjugate, type Verb } from './conjugation';
import { toKana, toSurface } from './japanese';
import { spoken, toRomaji } from './romaji';

export interface LessonRef { key: string; pack: Pack; lesson: LessonData }
export type Kind = 'vocab' | 'kanji' | 'grammar';
export interface Entry<T = VocabItem | KanjiItem | GrammarItem> { key: string; kind: Kind; lesson: LessonRef; item: T }

export const normalize = (s: string): string =>
  s.toLowerCase().replace(/[’']/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').trim();

/** Grand kanji affiché sur la tuile d'une leçon. */
export const emblem = (l: LessonData): string =>
  l.emblem ?? l.kanji[0]?.char ?? ([...toSurface(l.vocab[0]?.jp ?? '')][0] || '本');

export class Library {
  readonly lessons: LessonRef[];
  readonly vocab: Entry<VocabItem>[];
  readonly kanji: Entry<KanjiItem>[];
  readonly grammar: Entry<GrammarItem>[];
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
    this.byKey = new Map(this.entries().map((e) => [e.key, e]));
  }

  entries(): Entry[] { return [...this.grammar, ...this.vocab, ...this.kanji]; }
  lesson(key: string): LessonRef | undefined { return this.lessons.find((l) => l.key === key); }
  get(key: string): Entry | undefined { return this.byKey.get(key); }
  cardIds(): string[] {
    return this.lessons.flatMap((l) => this.entries().filter((e) => e.lesson === l && (e.item as Partial<VocabItem>).card !== false).map((e) => e.key));
  }
  verbs(): Verb[] {
    return this.vocab.flatMap(({ item }) => (item.group ? [{ jp: item.jp, group: item.group }] : []));
  }
  sentences(): Sentence[] { return this.lessons.flatMap((l) => l.lesson.sentences); }

  search(query: string): Entry[] {
    const q = normalize(query);
    if (!q) return this.entries();
    this.index ??= this.entries().map((entry) => ({ entry, text: normalize(searchable(entry)) }));
    return this.index.filter((x) => x.text.includes(q)).map((x) => x.entry);
  }
}

function searchable({ kind, item }: Entry): string {
  const jp = (s: string): string => {
    if (!s) return '';
    const kana = toKana(s);
    const said = /[はへ]/.test(kana) ? spoken(kana) : kana;
    return `${toSurface(s)}\n${kana}\n${toRomaji(kana)}${said === kana ? '' : `\n${toRomaji(said)}`}`;
  };
  if (kind === 'vocab') {
    const v = item as VocabItem;
    const forms = v.group ? FORM_IDS.map((f) => jp(conjugate({ jp: v.jp, group: v.group! }, f).jp)) : [];
    return [v.fr, jp(v.note ?? ''), jp(v.jp), ...forms].join('\n');
  }
  if (kind === 'kanji') {
    const k = item as KanjiItem;
    return [k.char, k.fr, k.note ?? '', ...[...k.on, ...k.kun].map((r) => jp(r.replace('.', '')))].join('\n');
  }
  const g = item as GrammarItem;
  return [g.title, g.summary, g.note ?? '', ...g.examples.flatMap((e) => [jp(e.jp), e.fr])].join('\n');
}
