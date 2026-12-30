import type { AppStore } from '../storage/store';
import { toKana } from '../domain/japanese';
import { FORMS, isException, makesSense, type FormId, type Verb } from '../domain/conjugation';
import { seenForms, taught, type Entry, type LessonRef } from '../domain/library';
import { FIRST_ADJ_FORMS, adjForms, makeAdjForm, makeOpposite, makeSceneQuiz, type AdjForm } from '../domain/adjectives';
import { favour, makeCourseQuiz, makeScaleQuiz, makeWordQuiz, shuffle, type Choice } from '../domain/exercises';
import { makeCounterQuiz, makeThingQuiz } from '../domain/counters';
import { makeClockQuiz, pickTime } from '../domain/clock';
import { GARMENTS, garmentNamed, makeGarmentQuiz, makeWearQuiz, makeWornQuiz } from '../domain/clothes';
import { SPANS, makeCalendarQuiz, makeSpanQuiz } from '../domain/calendar';
import { isAru, makeGroupQuiz, makeSoundQuiz, type SoundForm } from '../domain/verbs';
import { makeNumberQuiz, pickNumber } from '../domain/numbers';
import { kanaPool, makeKanaQuiz, type KanaSet } from '../domain/kana';
import { makeListenKana, makeListenPhrase, makeListenWord, soundPool } from '../domain/listening';
import type { CounterItem, GrammarItem, KanjiItem, VocabItem } from '../domain/pack';
import { makeKanjiQuiz } from '../domain/kanji';
import { SHEETS, makeSenseQuiz } from '../domain/senses';
import type { Task } from './exercise';

export const ROUNDS = 10;
/** Formes à construire, choisies par l'élève le temps de la visite. */
export const chosen = new Set<FormId>();
const SOUNDS: readonly string[] = ['te', 'ta', 'nai', 'dictionary'] satisfies SoundForm[];
/** Chaque forme d'adjectif a sa notion : le passé peut être fragile quand la négation est sue. */
export const ADJ_NOTION: Record<Exclude<AdjForm, 'desu'>, string> = { kunai: 'formes', nom: 'formes', te: 'formes', katta: 'passe', kunakatta: 'passe', naru: 'devenir', sou: 'air' };
const any = Math.random;
const choice = (c: Choice, notion: string, item?: string): Task => ({ type: 'choice', choice: c, notion, ...(item ? { item } : {}) });

/**
 * Tout ce qui fabrique une série d'exercices : `scope` se limite à quelques leçons, `missed` fait passer devant ce qui a été manqué.
 * Chaque exercice porte sa notion : c'est elle que les réponses font monter ou descendre.
 */
export function seriesOf(store: AppStore, scope?: readonly LessonRef[], missed: readonly string[] = []) {
  const lib = store.library;
  const here = <T extends { lesson: LessonRef }>(all: readonly T[]): T[] => all.filter((e) => !scope || scope.includes(e.lesson));
  // Un seul objet par mot, sous la forme apprise : le tirage des leçons récentes s'y repère.
  const face = new Map<VocabItem, VocabItem>(lib.vocab.map((e) => [e.item, { ...e.item, jp: taught(e.item) }]));
  const pool = [...face.values()], adjPool = lib.adjectives().map((e) => face.get(e.item)!), verbPool = pool.filter((w) => w.group && w.scene);
  const words = here(lib.vocab).filter((e) => e.item.card !== false);
  const adjectives = here(lib.adjectives()), counters = here(lib.counters);
  const verbs = here(lib.vocab).filter((e) => e.item.group).map((e) => ({ jp: e.item.jp, group: e.item.group!, fr: e.item.fr, lesson: e.lesson, key: e.key, word: face.get(e.item)! }));
  const signPool = lib.kanji.map((e) => e.item), signs = scope ? [...new Set(scope.flatMap((l) => lib.kanjiOf(l)))] : lib.kanji;
  const refs = lib.lessons.filter((l) => !scope || scope.includes(l)), lessons = refs.map((l) => l.lesson);
  const quiz = refs.flatMap((lesson) => (lesson.lesson.quiz ?? []).map((q) => ({ q, lesson })));
  const phrases = refs.flatMap((lesson) => lesson.lesson.sentences.map((s) => ({ s, lesson })));
  const nuances = refs.flatMap((lesson) => (lesson.lesson.scales ?? []).flatMap((s) => s.rows.flatMap((r, i) => (r.word ? [{ s, i, lesson }] : []))));
  /** Les exemples des règles : assez courts pour l'oreille, une seule phrase à la fois. */
  const spoken = refs.flatMap((lesson) => lesson.lesson.grammar.flatMap((g) => g.examples.filter((x) => !/[…→]/.test(x.jp)).map((x) => ({ ...x, lesson }))));
  const highest = Math.max(0, ...lessons.map((l) => l.numbers ?? 0));
  const seen = seenForms(lib);
  /** La forme est-elle au programme ? 〜て ください compte pour て, 〜ないで ください pour ない. */
  const taughtBase = (base: (typeof FORMS)[FormId]['base']): boolean => lessons.some((l) => l.grammar.some((g) => g.form && FORMS[g.form].base === base));

  /** Les formes d'adjectif au programme : les premières, puis celles qu'une règle enseigne. Le passé vient avec sa négation. */
  const adjTaught = (from: readonly { grammar: readonly GrammarItem[] }[]): Exclude<AdjForm, 'desu'>[] => from.flatMap((l) => l.grammar.flatMap((g) => (!g.adj || g.adj === 'desu' ? [] : g.adj === 'katta' ? ['katta' as const, 'kunakatta' as const] : [g.adj])));
  const adjSeen = [...FIRST_ADJ_FORMS, ...adjTaught(lib.lessons.slice(0, scope ? lib.lessons.findLastIndex((l) => scope.includes(l)) + 1 : undefined).map((l) => l.lesson))];

  // Les dernières leçons, plus difficiles, reviennent plus souvent ; ce qui a été manqué passe devant.
  const rank = new Map([...lib.lessons, ...(lib.own ? [lib.own] : [])].map((l, i) => [l, i + 1]));
  const late = new Set(missed);
  const first = <T>(items: T[], key: (x: T) => string): T[] => (late.size ? [...items].sort((a, b) => Number(late.has(key(b))) - Number(late.has(key(a)))) : items);
  const recent = <T extends { lesson: LessonRef }>(items: readonly T[], key: (x: T) => string = () => '', weight: (x: T) => number = () => 1): T[] => first(favour(items, (x) => rank.get(x.lesson)! * weight(x), any), key);
  // Les exceptions et 行きます reviennent plus souvent : ce sont elles que l'on oublie.
  const tricky = (v: Verb): number => (isException(v) || v.group === 'kuru' || isAru(v) || toKana(v.jp) === 'いく' ? 4 : 1) * (v.group === 'suru' ? 0.4 : 1);
  const byKey = (e: { key: string }): string => e.key;
  const oddVerbs = (): typeof verbs => first(favour(verbs, tricky, any), byKey);

  const make = {
    vocabulary: (count = ROUNDS, from = words) => recent(from, byKey).slice(0, count).map((e, i): Task => {
      const w = face.get(e.item)!;
      const back = i % 2 > 0, g = back ? garmentNamed(w.jp) : undefined; // l'image accompagne le français, jamais le mot japonais à comprendre
      return choice({ ...makeWordQuiz(w, w.adj && adjPool.length > 7 ? adjPool : w.group && verbPool.length > 7 ? verbPool : pool, back ? 'fr' : 'jp', any), ...(back && w.scene && !w.adj ? { scene: w.scene } : {}), ...(g ? { photo: g } : {}) }, `mots/${e.lesson.key}`, e.key);
    }),
    /** Sens, lecture d'un mot, puis signe à retrouver, à tour de rôle. */
    kanji: (count = ROUNDS, only?: 'lecture' | 'sens' | 'signe') => recent(signs, byKey).slice(0, count).map((e: Entry<KanjiItem>, i): Task => { const ask = only ?? (['lecture', 'sens', 'signe'] as const)[i % 3]!; return choice(makeKanjiQuiz(e.item, signPool, ask, any), `kanji/${ask}`, e.key); }),
    /** De mémoire : cinq kanji suffisent, des plus simples aux plus chargés. */
    writing: (count = 5) => recent(signs.filter((e) => e.item.strokes?.length), byKey).slice(0, count).sort((a, b) => a.item.strokes!.length - b.item.strokes!.length).map((e): Task => ({ type: 'write', kanji: e.item, notion: 'kanji/ecriture', item: e.key })),
    sounds: (form: SoundForm, count = ROUNDS) => oddVerbs().slice(0, count).map((v): Task => choice(makeSoundQuiz(v, form, any), `forme/${form}`, v.key)),
    groups: (count = ROUNDS) => oddVerbs().slice(0, count).map((v): Task => choice(makeGroupQuiz(v), 'groupes', v.key)),
    actions: (count = ROUNDS) => recent(verbs.filter((v) => v.word.scene), byKey).slice(0, count).map((v): Task => choice(makeSceneQuiz(v.word, verbPool, any, 'Quel verbe va avec ce dessin ?'), 'verbes/images', v.key)),
    conjugations: (forms: readonly FormId[] = [...chosen]) => first(shuffle(verbs.flatMap((v) => forms.filter((f) => makesSense(v, f)).map((form) => ({ v, form }))), any), (x) => x.v.key).slice(0, ROUNDS)
      .map(({ v, form }): Task => ({ type: 'conjugate', verb: { jp: v.jp, group: v.group }, shown: form === 'masu' ? v.jp : v.word.jp, fr: v.fr, form, notion: `forme/${form}`, item: v.key })),
    /** Reconnaître l'idée d'une forme dans une phrase. Sans `all`, seulement parmi celles vues en cours. */
    senses: (count = ROUNDS, ids: readonly string[] = ['te-imasu'], all = false) => shuffle(SHEETS.filter((s) => ids.includes(s.id)).flatMap((s) => s.senses.filter((x) => all || seen.includes(x.form)).flatMap((x) => x.examples.map((e) => ({ s, x, e })))), any)
      .slice(0, count).map(({ s, x, e }): Task => choice(makeSenseQuiz(s, x, e, any), `sens/${s.id}`)),
    times: (count = ROUNDS) => Array.from({ length: count }, (): Task => { const { h, m } = pickTime(any); return choice(makeClockQuiz(h, m, any), 'heure'); }),
    dates: (count = ROUNDS) => { const all = new Map<string, Task>(); for (let i = 0; all.size < count; i++) { const c = makeCalendarQuiz(any, i); all.set(c.prompt, choice(c, 'dates')); } return [...all.values()]; },
    spans: (count = ROUNDS) => shuffle(SPANS.flatMap((s) => s.forms.map((_, i) => ({ s, n: i + 1 }))), any).slice(0, count).map(({ s, n }): Task => choice(makeSpanQuiz(s, n, any), 'durees')),
    clothes: (count = ROUNDS, only?: 'verbe' | 'mots' | 'etat') => shuffle(GARMENTS, any).slice(0, count).map((g, i): Task => {
      const kind = only ?? (['mots', 'verbe', 'etat', 'verbe'] as const)[i % 4]!;
      return choice(kind === 'verbe' ? makeWearQuiz(g, any) : kind === 'etat' ? makeWornQuiz(g, any) : makeGarmentQuiz(g, any() < 0.5 ? 'jp' : 'fr', any), `habits/${kind}`);
    }),
    /** Dessin, contraire et formes à tour de rôle, selon ce que l'adjectif permet. */
    qualities: (count = ROUNDS, only?: 'images' | 'contraires' | 'formes', forms: readonly Exclude<AdjForm, 'desu'>[] = adjSeen) => {
      const drawn = adjPool.length > 7, ok = (e: Entry<VocabItem>, kind: string): boolean => (kind === 'images' ? drawn && !!e.item.scene : kind === 'contraires' ? drawn && !!lib.opposite(e) : true);
      // Une leçon qui enseigne une forme sans apporter d'adjectif s'exerce sur ceux que l'on connaît déjà.
      const from = adjectives.length > 3 || !adjTaught(lessons).length ? adjectives : lib.adjectives(), fits = (e: Entry<VocabItem>): (typeof forms)[number][] => forms.filter((f) => adjForms(e.item.jp, e.item.adj!).includes(f));
      return recent(from.filter((e) => (!only || ok(e, only)) && fits(e).length), byKey).slice(0, count).map((e, i): Task => {
        const word = face.get(e.item)!, turn = only ?? (['images', 'contraires', 'formes'] as const)[i % 3]!, kind = ok(e, turn) ? turn : 'formes';
        if (kind === 'images') return choice(makeSceneQuiz(word, adjPool, any), 'adjectifs/images', e.key);
        if (kind === 'contraires') return choice(makeOpposite(word, face.get(lib.opposite(e)!.item)!, adjPool, any), 'adjectifs/contraires', e.key);
        const list = fits(e), form = list[Math.floor(any() * list.length)]!;
        return choice(makeAdjForm(e.item.jp, e.item.adj!, form, any), `adjectifs/${ADJ_NOTION[form]}`, e.key);
      });
    },
    shades: (count = ROUNDS) => recent(nuances).slice(0, count).map(({ s, i }): Task => choice(makeScaleQuiz(s, i, any), 'nuances')),
    /** Une question sur deux : la lecture d'un nombre, puis le classificateur qui convient à une chose. */
    counting: (count = ROUNDS, from: Entry<CounterItem>[] = counters, only?: 'choses' | 'lecture') => {
      const reads = favour(from.flatMap((c) => c.item.forms.map((f) => ({ c, f }))), (x) => rank.get(x.c.lesson) ?? 1, any);
      const rich = lib.counters.map((e) => e.item).filter((c) => c.things?.length);
      const things = rich.length > 4 && only !== 'lecture' ? shuffle(from.flatMap((c) => (c.item.things ?? []).map((thing) => ({ c, thing }))), any) : [];
      return Array.from({ length: Math.min(count, reads.length) }, (_, i): Task => {
        const t = i % 2 || only === 'choses' ? things.pop() : undefined, { c, f } = reads[i]!;
        return t ? choice(makeThingQuiz(t.c.item, t.thing, rich, any), 'compter/choses') : choice(makeCounterQuiz(c.item, f, any), c.key.replace(':', '/').replace(/^counter/, 'compter'));
      });
    },
    course: (count = ROUNDS, from = quiz) => recent(from, ({ q, lesson }) => `quiz:${lesson.key}/${q.id}`).slice(0, count).map(({ q, lesson }): Task => choice(makeCourseQuiz(q, any), q.rule ? `regle/${lesson.key}/${q.rule}` : `questions/${lesson.key}`, `quiz:${lesson.key}/${q.id}`)),
    numbers: (count = ROUNDS) => { const picked = new Set<number>(); while (picked.size < Math.min(count, highest)) picked.add(pickNumber(highest, any)); return [...picked].map((n): Task => choice(makeNumberQuiz(n, highest, any), 'nombres')); },
    kana: (set: KanaSet) => shuffle(kanaPool(set), any).slice(0, ROUNDS).map((k): Task => choice(makeKanaQuiz(k, set, any), `kana/${set}`)),
    /** À l'oreille : un son, puis un mot à écrire et un mot à comprendre à tour de rôle, ou une phrase entière. */
    listening: (kind: 'sons' | 'mots' | 'phrases', count = ROUNDS): Task[] => {
      if (kind === 'sons') return shuffle(soundPool(), any).slice(0, count).map((k) => choice(makeListenKana(k, any), 'ecoute/sons'));
      if (kind === 'mots') return recent(words, byKey).slice(0, count).map((e, i) => choice(makeListenWord(face.get(e.item)!, pool, i % 2 ? 'fr' : 'kana', any), 'ecoute/mots', e.key));
      return recent(spoken).slice(0, count).map((x) => choice(makeListenPhrase(x, spoken, any), 'ecoute/phrases'));
    },
    /** Remettre une phrase en ordre, ou retrouver sa particule. */
    sentences: (count = ROUNDS, from = phrases, only?: 'order' | 'particle') => {
      const key = (x: (typeof phrases)[number]): string => `phrase:${x.lesson.key}/${x.s.id}`;
      const all = recent(from, key).slice(0, count).flatMap((x): Task[] => [...(only === 'particle' ? [] : [{ type: 'order' as const, sentence: x.s, notion: `phrases/${x.lesson.key}`, item: key(x) }]),
        ...(x.s.particle === undefined || only === 'order' ? [] : [{ type: 'particle' as const, sentence: x.s, notion: `particule/${x.s.tokens[x.s.particle]!}`, item: key(x) }])]);
      return (late.size ? all : shuffle(all, any)).slice(0, count);
    },
  };

  /** Un peu de tout, complété par les réserves si une rubrique manque. */
  function mix(count = ROUNDS): Task[] {
    const see = (page: string): boolean => lessons.some((l) => l.see?.includes(page as never)), newAdj = scope ? adjTaught(lessons) : [];
    // Les idées des formes que la leçon enseigne ; sur l'ensemble du cours, toutes.
    const forms = lessons.flatMap((l) => l.grammar.flatMap((g) => g.form ?? [])), sheets = SHEETS.filter((s) => (s.rule ? forms.includes(s.rule) : s.senses.some((x) => forms.includes(x.form)))).map((s) => s.id);
    const kinds = [make.course(count), make.sentences(count), words.length > 3 ? make.vocabulary(count) : [], newAdj.length ? make.qualities(count, 'formes', newAdj) : make.qualities(count), signPool.length > 3 ? make.kanji(count) : [], make.shades(2), make.counting(2), highest ? make.numbers(2) : [], taughtBase('te') ? make.sounds('te', 2) : [], taughtBase('a') ? make.sounds('nai', 3) : [], taughtBase('ta') ? make.sounds('ta', 2) : [],
      taughtBase('dict') ? make.sounds('dictionary', 3) : [], lessons.some((l) => l.clock) ? make.times(2) : [], see('calendrier') ? [...(lessons.some((l) => l.spans) ? make.spans(2) : []), ...make.dates(2)] : [], see('formes') ? make.senses(2, sheets) : [], see('habits') ? make.clothes(3) : [], verbPool.length > 7 ? make.actions(2) : []];
    const some = shuffle(kinds.filter((k) => k.length), any), share = Math.max(1, Math.floor(count / some.length));
    const picked = some.flatMap((k) => k.slice(0, share));
    return shuffle([...picked, ...shuffle(some.flatMap((k) => k.slice(share)), any)].slice(0, count), any);
  }

  /** Une série sur une seule notion. Une règle peu interrogée se complète avec sa forme, puis les phrases de sa leçon. */
  function drill(key: string): Task[] {
    const [kind, a = '', b = '', c = ''] = key.split('/'), ref = lib.source(`${a}/${b}`);
    const of = <T extends { lesson: LessonRef }>(all: readonly T[]): T[] => all.filter((x) => x.lesson === ref);
    const form = (f: FormId): Task[] => (SOUNDS.includes(f) ? make.sounds(f as SoundForm) : make.conjugations([f]));
    switch (kind) {
      case 'regle': {
        const rule = ref?.lesson.grammar.find((g) => g.id === c), asked = make.course(ROUNDS, of(quiz).filter((x) => x.q.rule === c));
        return [...asked, ...(rule?.form ? form(rule.form).slice(0, 4) : []), ...(rule?.adj ? make.qualities(4, 'formes', adjTaught([{ grammar: [rule] }])) : []), ...(rule ? make.sentences(ROUNDS, of(phrases)) : [])].slice(0, Math.max(asked.length, 6));
      }
      case 'mots': return make.vocabulary(ROUNDS, of(words));
      case 'phrases': return make.sentences(ROUNDS, of(phrases), 'order');
      case 'questions': return make.course(ROUNDS, of(quiz));
      case 'particule': return make.sentences(ROUNDS, phrases.filter(({ s }) => s.particle !== undefined && s.tokens[s.particle] === a), 'particle');
      case 'forme': return a in FORMS ? form(a as FormId) : [];
      case 'sens': return make.senses(ROUNDS, [a], true);
      case 'groupes': return make.groups();
      case 'verbes': return verbPool.length > 7 ? make.actions() : [];
      case 'kanji': return a === 'ecriture' ? make.writing() : signPool.length > 3 ? make.kanji(ROUNDS, a as 'sens') : [];
      case 'adjectifs': { const forms = adjSeen.filter((f) => ADJ_NOTION[f] === a); return forms.length ? make.qualities(ROUNDS, 'formes', forms) : a === 'images' || a === 'contraires' ? make.qualities(ROUNDS, a) : []; }
      case 'compter': return c ? make.counting(ROUNDS, of(counters).filter((x) => x.item.id === c), 'lecture') : make.counting(ROUNDS, counters, 'choses');
      case 'heure': return make.times();
      case 'nombres': return highest ? make.numbers() : [];
      case 'nuances': return make.shades();
      case 'dates': return make.dates();
      case 'durees': return make.spans();
      case 'habits': return make.clothes(ROUNDS, (a || undefined) as 'verbe' | undefined);
      case 'ecoute': return make.listening((a || 'mots') as 'mots');
      case 'kana': return make.kana(a === 'katakana' ? 'katakana' : 'hiragana');
      default: return [];
    }
  }
  const has = { words: words.length > 3, spoken: spoken.length > 3, verbs: verbs.length, groups: verbs.length > 3, images: verbPool.length > 7, phrases: phrases.length, quiz: quiz.length, kanji: signs.length && signPool.length > 3, writing: signs.some((e) => e.item.strokes?.length), adjectives: adjectives.length, adjImages: adjPool.length > 7 && adjectives.some((e) => e.item.scene), counters: counters.length, numbers: highest, clock: lessons.some((l) => l.clock), nuances: nuances.length, senses: seen.includes('teimasu'), adjForms: adjSeen };
  return { make, mix, drill, has, taughtBase, seen };
}
