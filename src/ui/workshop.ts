import type { AppStore } from '../storage/store';
import { FORMS, FORM_IDS, makesSense, type FormId } from '../domain/conjugation';
import { seenForms, taught } from '../domain/library';
import { favour, makeCourseQuiz, makeWordQuiz, shuffle, type Sentence } from '../domain/exercises';
import { makeCounterQuiz } from '../domain/counters';
import { makeNumberQuiz } from '../domain/numbers';
import { kanaPool, makeKanaQuiz, type KanaSet } from '../domain/kana';
import type { CounterItem, QuizItem, VocabItem } from '../domain/pack';
import { button, h, heading, svg, type Screen } from './dom';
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
  const rank = new Map<object, number>(store.library.lessons.flatMap(({ lesson: l }, i) => [...l.vocab.map((v) => face.get(v)!), ...l.sentences, ...(l.counters ?? []), ...(l.quiz ?? [])].map((x) => [x, i + 1] as const)));
  const recent = <T extends object>(items: T[]): T[] => favour(items, (x) => rank.get(x) ?? 1, Math.random);
  const lessons = store.library.lessons.filter((l) => !scope || l === scope).map((l) => l.lesson);
  const quiz = lessons.flatMap((l) => l.quiz ?? []);
  const highest = Math.max(0, ...lessons.map((l) => l.numbers ?? 0));
  const leave = (): void => { if (scope) location.hash = `#cours/${scope.key}`; else home(); };

  function home(): void {
    const start = button('btn primary', () => run(conjugations()), `S’entraîner (${ROUNDS} questions)`);
    const refresh = (): void => { start.disabled = !chosen.size || !verbs.length; };
    const chips = h('div', { class: 'chips' }, ...FORM_IDS.map((f) => h('label', {}, h('input', {
      type: 'checkbox', value: f, checked: chosen.has(f), change: (e) => { if ((e.target as HTMLInputElement).checked) chosen.add(f); else chosen.delete(f); refresh(); },
    }), h('span', {}, FORMS[f].label))));
    refresh();
    const phrases = button('btn primary', () => run(sentences()), 'Construire des phrases');
    phrases.disabled = !store.library.sentences().length;
    el.replaceChildren(...[heading('Exercices'),
      ...(words.length > 3 ? [h('section', { class: 'card' }, h('h2', {}, 'Vocabulaire'), h('p', {}, 'Retrouve le sens d’un mot, ou le mot japonais.'), button('btn primary', () => run(vocabulary(words, ROUNDS)), 'Réviser les mots'))] : []),
      ...(counters.length ? [h('section', { class: 'card' }, h('h2', {}, 'Classificateurs'), h('p', {}, 'Choisis la bonne prononciation pour chaque nombre.'), button('btn primary', () => run(counting(ROUNDS)), 'Compter'))] : []),
      ...(quiz.length ? [h('section', { class: 'card' }, h('h2', {}, 'Questions de cours'), h('p', {}, 'Choisis le bon mot ou la bonne réponse, comme dans tes exercices.'), button('btn primary', () => run(course(quiz, ROUNDS)), 'Répondre'))] : []),
      ...(highest ? [h('section', { class: 'card' }, h('h2', {}, 'Nombres'), h('p', {}, `Lis les nombres jusqu’à ${highest.toLocaleString('fr-FR')}.`), button('btn primary', () => run(numbers(ROUNDS)), 'Lire les nombres'))] : []),
      h('section', { class: 'card' }, h('h2', {}, 'Kana'), h('p', {}, 'Reconnais les signes, surtout ceux qui se ressemblent.'),
        h('div', { class: 'pair-buttons' }, button('btn', () => run(kana('hiragana')), 'Hiragana'), button('btn', () => run(kana('katakana')), 'Katakana'))),
      verbs.length > 0 && h('section', { class: 'card' }, h('h2', {}, 'Une base, mille phrases'), h('p', {}, 'Choisis les formes à travailler, puis assemble la bonne base et la bonne terminaison.'), chips, start),
      h('section', { class: 'card' }, h('h2', {}, 'Phrases'), h('p', {}, 'Remets les mots en ordre et trouve les particules de tes leçons.'), phrases)].filter((x) => x !== false));
  }

  function conjugations(): Exercise[] {
    const all = verbs.flatMap((v) => [...chosen].filter((form) => makesSense(v, form)).map((form): Exercise => ({ type: 'conjugate', verb: { jp: v.jp, group: v.group }, shown: form === 'masu' ? v.jp : v.shown, fr: v.fr, form })));
    return shuffle(all, Math.random).slice(0, ROUNDS);
  }
  function vocabulary(from: VocabItem[], count: number): Exercise[] {
    return recent(from).slice(0, count).map((w, i) => ({ type: 'choice', choice: makeWordQuiz(w, pool, i % 2 ? 'fr' : 'jp', Math.random) }));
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
    while (picked.size < count) picked.add(1 + Math.floor(Math.random() * highest));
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
    const kinds = [course(quiz, ROUNDS), sentences(scope.lesson.sentences), words.length > 3 ? vocabulary(words, ROUNDS) : [], [...counting(2), ...(highest ? numbers(1) : [])]];
    const mix = [...kinds.flatMap((k, i) => k.slice(0, i < 2 ? 3 : 2)), ...shuffle(kinds.slice(0, 3).flatMap((k, i) => k.slice(i < 2 ? 3 : 2)), Math.random)];
    run(shuffle(mix.slice(0, ROUNDS), Math.random));
  } else home();
  return { el };
}
