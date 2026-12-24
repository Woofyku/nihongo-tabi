import type { AppStore } from '../storage/store';
import { toKana } from '../domain/japanese';
import { FORMS, FORM_IDS, isException, makesSense, type FormId, type Verb } from '../domain/conjugation';
import { seenForms, taught } from '../domain/library';
import { makeAdjForm, makeOpposite, makeSceneQuiz } from '../domain/adjectives';
import { favour, makeCourseQuiz, makeScaleQuiz, makeWordQuiz, shuffle, type Choice, type Sentence } from '../domain/exercises';
import { makeCounterQuiz } from '../domain/counters';
import { makeClockQuiz, pickTime } from '../domain/clock';
import { makeGroupQuiz, makeTeQuiz } from '../domain/verbs';
import { makeNumberQuiz, pickNumber } from '../domain/numbers';
import { kanaPool, makeKanaQuiz, type KanaSet } from '../domain/kana';
import type { CounterItem, LessonData, QuizItem, VocabItem } from '../domain/pack';
import { button, h, heading, mixed, svg, type Screen } from './dom';
import { exerciseView, type Exercise } from './exercise';

const ROUNDS = 10;

/** Anneau de résultat. */
function score(right: number, total: number): HTMLElement {
  const length = 2 * Math.PI * 40;
  return h('div', { class: 'score-ring' }, svg('ring', '0 0 96 96', [
    ['circle', { class: 'track', cx: '48', cy: '48', r: '40' }],
    ['circle', { class: 'value', cx: '48', cy: '48', r: '40', 'stroke-dasharray': `${(length * right) / total} ${length}` }],
  ]), h('p', { class: 'score' }, `${right} / ${total}`));
}

export function workshopScreen(store: AppStore): Screen {
  const el = h('main', { class: 'page' });
  // `#exercices/<lot>/<leçon>` : une série sur cette seule leçon.
  const scope = store.library.lesson(location.hash.slice(1).split('/').slice(1).join('/'));
  const verbs = store.library.vocab.flatMap(({ item }) => (item.group ? [{ jp: item.jp, group: item.group, fr: item.fr, shown: taught(item) }] : []));
  const seen = seenForms(store.library);
  const chosen = new Set<FormId>(seen.length ? seen : ['masu', 'te']);

  // Un seul objet par mot, sous la forme apprise : le tirage des leçons récentes s'y repère.
  const face = new Map<VocabItem, VocabItem>(store.library.vocab.map((e) => [e.item, { ...e.item, jp: taught(e.item) }]));
  const pool = [...face.values()];
  const words = store.library.vocab.filter((e) => e.item.card !== false && (!scope || e.lesson === scope)).map((e) => face.get(e.item)!);
  const counters = store.library.counters.filter((e) => !scope || e.lesson === scope).map((e) => e.item);
  // Les dernières leçons, plus difficiles, reviennent plus souvent.
  const rank = new Map<object, number>(store.library.lessons.flatMap(({ lesson: l }, i) => [...l.vocab.map((v) => face.get(v)!), ...l.sentences, ...(l.counters ?? []), ...(l.quiz ?? []), ...(l.scales ?? [])].map((x) => [x, i + 1] as const)));
  const recent = <T extends object>(items: T[]): T[] => favour(items, (x) => rank.get(x) ?? 1, Math.random);
  const lessons = store.library.lessons.filter((l) => !scope || l === scope).map((l) => l.lesson);
  const quiz = lessons.flatMap((l) => l.quiz ?? []);
  const nuances = lessons.flatMap((l) => l.scales ?? []).flatMap((s) => s.rows.flatMap((r, i) => (r.word ? [{ s, i }] : [])));
  const adjectives = store.library.adjectives().filter((e) => !scope || e.lesson === scope);
  const adjPool = store.library.adjectives().map((e) => face.get(e.item)!);
  // Les exceptions et 行きます reviennent plus souvent : ce sont elles que l'on oublie.
  const verbEntries = store.library.vocab.filter((e) => e.item.group && (!scope || e.lesson === scope)).map((e) => ({ jp: e.item.jp, group: e.item.group!, fr: e.item.fr, word: face.get(e.item)! }));
  const tricky = (v: Verb): number => (isException(v) || toKana(v.jp) === 'いく' ? 4 : 1);
  const verbPool = pool.filter((w) => w.group && w.scene);
  const teSeen = (list: readonly LessonData[]): boolean => list.some((l) => l.grammar.some((g) => g.form && FORMS[g.form].base === 'te'));
  const highest = Math.max(0, ...lessons.map((l) => l.numbers ?? 0));
  const leave = (): void => { if (scope) location.hash = `#cours/${scope.key}`; else home(); };

  function home(): void {
    const start = button('btn primary', () => run(conjugations()), `S’entraîner (${ROUNDS} questions)`);
    const refresh = (): void => { start.disabled = !chosen.size || !verbs.length; };
    const chips = h('div', { class: 'chips' }, ...FORM_IDS.map((f) => h('label', {}, h('input', {
      type: 'checkbox', value: f, checked: chosen.has(f), change: (e) => { if ((e.target as HTMLInputElement).checked) chosen.add(f); else chosen.delete(f); refresh(); },
    }), h('span', {}, mixed(FORMS[f].label)))));
    refresh();
    const verbKinds = [...(teSeen(lessons) ? [button('btn primary', () => run(teForms(ROUNDS)), h('span', {}, mixed('Forme en て')))] : []), ...(verbs.length > 3 ? [button('btn', () => run(verbGroups(ROUNDS)), 'Trouver le groupe')] : []), ...(verbPool.length > 7 ? [button('btn', () => run(actions(ROUNDS)), 'Verbes en images')] : [])];
    const phrases = button('btn primary', () => run(sentences()), 'Construire des phrases');
    phrases.disabled = !store.library.sentences().length;
    el.replaceChildren(...[heading('Exercices'),
      ...(words.length > 3 ? [h('section', { class: 'card' }, h('h2', {}, 'Vocabulaire'), h('p', {}, 'Retrouve le sens d’un mot, ou le mot japonais.'), button('btn primary', () => run(vocabulary(words, ROUNDS)), 'Réviser les mots'))] : []),
      ...(verbKinds.length ? [h('section', { class: 'card' }, h('h2', {}, 'Verbes'), h('p', {}, 'Les exceptions reviennent plus souvent que les autres.'), ...verbKinds)] : []),
      ...(adjectives.length ? [h('section', { class: 'card' }, h('h2', {}, 'Adjectifs'), h('p', {}, 'Le dessin, le contraire, puis la bonne terminaison.'), button('btn primary', () => run(qualities(ROUNDS)), 'Réviser les adjectifs'))] : []),
      ...(nuances.length ? [h('section', { class: 'card' }, h('h2', {}, 'Nuances'), h('p', {}, 'Beaucoup, un peu, pas du tout : trouve le bon mot.'), button('btn primary', () => run(shades(ROUNDS)), 'Choisir la nuance'))] : []),
      ...(counters.length ? [h('section', { class: 'card' }, h('h2', {}, 'Classificateurs'), h('p', {}, 'Choisis la bonne prononciation pour chaque nombre.'), button('btn primary', () => run(counting(ROUNDS)), 'Compter'))] : []),
      ...(quiz.length ? [h('section', { class: 'card' }, h('h2', {}, 'Questions de cours'), h('p', {}, 'Choisis le bon mot ou la bonne réponse, comme dans tes exercices.'), button('btn primary', () => run(course(quiz, ROUNDS)), 'Répondre'))] : []),
      ...(highest ? [h('section', { class: 'card' }, h('h2', {}, 'Nombres'), h('p', {}, `Lis les nombres jusqu’à ${highest.toLocaleString('fr-FR')}.`), button('btn primary', () => run(numbers(ROUNDS)), 'Lire les nombres'))] : []),
      ...(lessons.some((l) => l.clock) ? [h('section', { class: 'card' }, h('h2', {}, 'L’heure'), h('p', {}, 'Une horloge, quatre lectures possibles.'), button('btn primary', () => run(times(ROUNDS)), 'Lire l’heure'))] : []),
      h('section', { class: 'card' }, h('h2', {}, 'Kana'), h('p', {}, 'Passe d’une écriture à l’autre, surtout pour les signes qui se ressemblent.'),
        h('div', { class: 'pair-buttons' }, button('btn', () => run(kana('hiragana')), 'Hiragana'), button('btn', () => run(kana('katakana')), 'Katakana'))),
      verbs.length > 0 && h('section', { class: 'card' }, h('h2', {}, 'Une base, mille phrases'), h('p', {}, 'Choisis les formes à travailler, puis assemble la bonne base et la bonne terminaison.'), chips, start),
      h('section', { class: 'card' }, h('h2', {}, 'Phrases'), h('p', {}, 'Remets les mots en ordre et trouve les particules de tes leçons.'), phrases)].filter((x) => x !== false));
  }

  function conjugations(): Exercise[] {
    const all = verbs.flatMap((v) => [...chosen].filter((form) => makesSense(v, form)).map((form): Exercise => ({ type: 'conjugate', verb: { jp: v.jp, group: v.group }, shown: form === 'masu' ? v.jp : v.shown, fr: v.fr, form })));
    return shuffle(all, Math.random).slice(0, ROUNDS);
  }
  function vocabulary(from: VocabItem[], count: number): Exercise[] {
    return recent(from).slice(0, count).map((w, i) => ({ type: 'choice', choice: makeWordQuiz(w, w.adj && adjPool.length > 7 ? adjPool : w.group && verbPool.length > 7 ? verbPool : pool, i % 2 ? 'fr' : 'jp', Math.random) }));
  }
  function teForms(count: number): Exercise[] {
    return favour(verbEntries, (v) => tricky(v) * (v.group === 'suru' ? 0.4 : 1), Math.random).slice(0, count).map((v) => ({ type: 'choice', choice: makeTeQuiz(v, Math.random) }));
  }
  function verbGroups(count: number): Exercise[] {
    return favour(verbEntries, (v) => tricky(v) * (v.group === 'suru' ? 0.4 : 1), Math.random).slice(0, count).map((v) => ({ type: 'choice', choice: makeGroupQuiz(v) }));
  }
  function actions(count: number): Exercise[] {
    return favour(verbEntries.filter((v) => v.word.scene), (v) => rank.get(v.word) ?? 1, Math.random).slice(0, count).map((v) => ({ type: 'choice', choice: makeSceneQuiz(v.word, verbPool, Math.random, 'Quel verbe va avec ce dessin ?') }));
  }
  function times(count: number): Exercise[] {
    return Array.from({ length: count }, () => { const { h: hour, m } = pickTime(Math.random); return { type: 'choice', choice: makeClockQuiz(hour, m, Math.random) }; });
  }
  /** Dessin, contraire et formes à tour de rôle, selon ce que l'adjectif permet. */
  function qualities(count: number): Exercise[] {
    return favour(adjectives, (e) => rank.get(face.get(e.item)!) ?? 1, Math.random).slice(0, count).map((e, i) => {
      const word = face.get(e.item)!, other = store.library.opposite(e);
      const form = (): Choice => makeAdjForm(e.item.jp, e.item.adj!, (['kunai', 'nom', 'te'] as const)[Math.floor(Math.random() * 3)]!, Math.random);
      const choice = i % 3 === 0 && word.scene && adjPool.length > 7 ? makeSceneQuiz(word, adjPool, Math.random) : i % 3 === 1 && other && adjPool.length > 7 ? makeOpposite(word, face.get(other.item)!, adjPool, Math.random) : form();
      return { type: 'choice', choice };
    });
  }
  function shades(count: number): Exercise[] {
    return favour(nuances, (x) => rank.get(x.s) ?? 1, Math.random).slice(0, count).map(({ s, i }) => ({ type: 'choice', choice: makeScaleQuiz(s, i, Math.random) }));
  }
  function counting(count: number): Exercise[] {
    const all = counters.flatMap((c: CounterItem) => c.forms.map((f) => ({ c, f })));
    return favour(all, (x) => rank.get(x.c) ?? 1, Math.random).slice(0, count).map(({ c, f }) => ({ type: 'choice', choice: makeCounterQuiz(c, f, Math.random) }));
  }
  function course(from: QuizItem[], count: number): Exercise[] {
    return recent(from).slice(0, count).map((q) => ({ type: 'choice', choice: makeCourseQuiz(q, Math.random) }));
  }
  function numbers(count: number): Exercise[] {
    const picked = new Set<number>();
    while (picked.size < Math.min(count, highest)) picked.add(pickNumber(highest, Math.random));
    return [...picked].map((n) => ({ type: 'choice', choice: makeNumberQuiz(n, highest, Math.random) }));
  }
  function kana(set: KanaSet): Exercise[] {
    return shuffle(kanaPool(set), Math.random).slice(0, ROUNDS).map((k) => ({ type: 'choice', choice: makeKanaQuiz(k, set, Math.random) }));
  }
  function sentences(from: Sentence[] = store.library.sentences()): Exercise[] {
    const all = recent(from).slice(0, ROUNDS).flatMap((s): Exercise[] => [{ type: 'order', sentence: s }, ...(s.particle === undefined ? [] : [{ type: 'particle' as const, sentence: s }])]);
    return shuffle(all, Math.random).slice(0, ROUNDS);
  }

  /** Les erreurs reviennent une fois à la fin de la série. */
  function run(queue: Exercise[]): void {
    const total = queue.length;
    const retries: Exercise[] = [];
    let i = 0, right = 0;
    const show = (): void => {
      const ex = queue[i] ?? retries[i - total];
      if (!ex) {
        el.replaceChildren(heading('Exercices'), h('section', { class: 'card result' }, score(right, total), h('p', {}, right === total ? 'Sans faute.' : 'Tes erreurs ont été revues en fin de série.'), button('btn primary', leave, 'Terminer')));
        return;
      }
      el.replaceChildren(h('div', { class: 'run-head' }, button('close', leave, 'Quitter'), h('progress', { max: String(total + retries.length), value: String(i), 'aria-label': 'Avancement' })),
        exerciseView(ex, (ok) => { if (i < total) { if (ok) right++; else retries.push(ex); } i++; show(); }));
      el.scrollTop = 0;
    };
    show();
  }
  if (scope) {
    // Un peu de tout, complété par les réserves si une rubrique manque.
    const kinds = [course(quiz, ROUNDS), sentences(scope.lesson.sentences), words.length > 3 ? vocabulary(words, ROUNDS) : [], qualities(ROUNDS), shades(2), counting(2), highest ? numbers(2) : [], teSeen(lessons) ? teForms(3) : [], lessons.some((l) => l.clock) ? times(2) : [], verbPool.length > 7 ? actions(2) : []];
    const first = shuffle(kinds.flatMap((k) => k.slice(0, 2)), Math.random);
    const mix = [...first, ...shuffle(kinds.flatMap((k) => k.slice(2)), Math.random)];
    run(shuffle(mix.slice(0, ROUNDS), Math.random));
  } else home();
  return { el };
}
