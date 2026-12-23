import type { AppStore } from '../storage/store';
import { FORMS, FORM_IDS, type FormId } from '../domain/conjugation';
import { shuffle } from '../domain/exercises';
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
  const verbs = store.library.vocab.flatMap(({ item }) => (item.group ? [{ jp: item.jp, group: item.group, fr: item.fr }] : []));
  const seen = store.library.grammar.flatMap((g) => (g.item.form ? [g.item.form] : []));
  const chosen = new Set<FormId>(seen.length ? seen : ['masu', 'te']);

  function home(): void {
    const start = button('btn primary', () => run(conjugations()), `S’entraîner (${ROUNDS} questions)`);
    const refresh = (): void => { start.disabled = !chosen.size || !verbs.length; };
    const chips = h('div', { class: 'chips' }, ...FORM_IDS.map((f) => h('label', {}, h('input', {
      type: 'checkbox', value: f, checked: chosen.has(f), change: (e) => { if ((e.target as HTMLInputElement).checked) chosen.add(f); else chosen.delete(f); refresh(); },
    }), h('span', {}, FORMS[f].label))));
    refresh();
    const phrases = button('btn primary', () => run(sentences()), 'Construire des phrases');
    phrases.disabled = !store.library.sentences().length;
    el.replaceChildren(heading('Exercices'),
      h('section', { class: 'card' }, h('h2', {}, 'Une base, mille phrases'), h('p', {}, 'Choisis les formes à travailler, puis assemble la bonne base et la bonne terminaison.'), chips, start),
      h('section', { class: 'card' }, h('h2', {}, 'Phrases'), h('p', {}, 'Remets les mots en ordre et trouve les particules de tes leçons.'), phrases));
  }

  function conjugations(): Exercise[] {
    const all = verbs.flatMap((v) => [...chosen].map((form): Exercise => ({ type: 'conjugate', verb: { jp: v.jp, group: v.group }, fr: v.fr, form })));
    return shuffle(all, Math.random).slice(0, ROUNDS);
  }
  function sentences(): Exercise[] {
    const all = store.library.sentences().flatMap((s): Exercise[] => [{ type: 'order', sentence: s }, ...(s.particle === undefined ? [] : [{ type: 'particle' as const, sentence: s }])]);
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
        el.replaceChildren(heading('Exercices'), h('section', { class: 'card result' }, score(right, total), h('p', {}, right === total ? 'Sans faute.' : 'Tes erreurs ont été revues en fin de série.'), button('btn primary', home, 'Terminer')));
        return;
      }
      el.replaceChildren(h('div', { class: 'run-head' }, button('close', home, 'Quitter'), h('progress', { max: String(total + retries.length), value: String(i), 'aria-label': 'Avancement' })),
        exerciseView(ex, (ok) => { if (i < total) { if (ok) right++; else retries.push(ex); } i++; show(); }));
      el.scrollTop = 0;
    };
    show();
  }
  home();
  return { el };
}
