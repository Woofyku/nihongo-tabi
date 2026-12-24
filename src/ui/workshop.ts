import type { AppStore } from '../storage/store';
import { FORMS, FORM_IDS, type FormId } from '../domain/conjugation';
import { favour, makeWordQuiz, shuffle, type Sentence } from '../domain/exercises';
import { makeCounterQuiz } from '../domain/counters';
import { kanaPool, makeKanaQuiz, type KanaSet } from '../domain/kana';
import type { CounterItem, VocabItem } from '../domain/pack';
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
  const verbs = store.library.vocab.flatMap(({ item }) => (item.group ? [{ jp: item.jp, group: item.group, fr: item.fr }] : []));
  const seen = store.library.grammar.flatMap((g) => (g.item.form ? [g.item.form] : []));
  const chosen = new Set<FormId>(seen.length ? seen : ['masu', 'te']);

  const pool = store.library.vocab.map((e) => e.item);
  const words = store.library.vocab.filter((e) => e.item.card !== false && (!scope || e.lesson === scope)).map((e) => e.item);
  const counters = store.library.counters.filter((e) => !scope || e.lesson === scope).map((e) => e.item);
  // Les dernières leçons, plus difficiles, reviennent plus souvent.
  const rank = new Map<object, number>(store.library.lessons.flatMap(({ lesson: l }, i) => [...l.vocab, ...l.sentences, ...(l.counters ?? [])].map((x) => [x, i + 1] as const)));
  const recent = <T extends object>(items: T[]): T[] => favour(items, (x) => rank.get(x) ?? 1, Math.random);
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
      h('section', { class: 'card' }, h('h2', {}, 'Kana'), h('p', {}, 'Reconnais les signes, surtout ceux qui se ressemblent.'),
        h('div', { class: 'pair-buttons' }, button('btn', () => run(kana('hiragana')), 'Hiragana'), button('btn', () => run(kana('katakana')), 'Katakana'))),
      verbs.length > 0 && h('section', { class: 'card' }, h('h2', {}, 'Une base, mille phrases'), h('p', {}, 'Choisis les formes à travailler, puis assemble la bonne base et la bonne terminaison.'), chips, start),
      h('section', { class: 'card' }, h('h2', {}, 'Phrases'), h('p', {}, 'Remets les mots en ordre et trouve les particules de tes leçons.'), phrases)].filter((x) => x !== false));
  }

  function conjugations(): Exercise[] {
    const all = verbs.flatMap((v) => [...chosen].map((form): Exercise => ({ type: 'conjugate', verb: { jp: v.jp, group: v.group }, fr: v.fr, form })));
    return shuffle(all, Math.random).slice(0, ROUNDS);
  }
  function vocabulary(from: VocabItem[], count: number): Exercise[] {
    return recent(from).slice(0, count).map((w, i) => ({ type: 'choice', choice: makeWordQuiz(w, pool, i % 2 ? 'fr' : 'jp', Math.random) }));
  }
  function counting(count: number): Exercise[] {
    const all = counters.flatMap((c: CounterItem) => c.forms.map((f) => ({ c, f })));
    return favour(all, (x) => rank.get(x.c) ?? 1, Math.random).slice(0, count).map(({ c, f }) => ({ type: 'choice', choice: makeCounterQuiz(c, f, Math.random) }));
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
    const counts = counting(2);
    const phrases = sentences(scope.lesson.sentences).slice(0, words.length > 3 ? ROUNDS / 2 : ROUNDS - counts.length);
    run(shuffle([...counts, ...phrases, ...(words.length > 3 ? vocabulary(words, ROUNDS - phrases.length - counts.length) : [])], Math.random));
  } else home();
  return { el };
}
