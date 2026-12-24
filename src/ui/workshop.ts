import type { AppStore } from '../storage/store';
import { toKana } from '../domain/japanese';
import { FORMS, FORM_IDS, isException, makesSense, type FormId, type Verb } from '../domain/conjugation';
import { lessonName, seenForms, taught } from '../domain/library';
import { makeAdjForm, makeOpposite, makeSceneQuiz } from '../domain/adjectives';
import { favour, makeCourseQuiz, makeScaleQuiz, makeWordQuiz, shuffle, type Choice, type Sentence } from '../domain/exercises';
import { makeCounterQuiz, makeThingQuiz } from '../domain/counters';
import { makeClockQuiz, pickTime } from '../domain/clock';
import { isAru, makeGroupQuiz, makeSoundQuiz, type SoundForm } from '../domain/verbs';
import { makeNumberQuiz, pickNumber } from '../domain/numbers';
import { kanaPool, makeKanaQuiz, type KanaSet } from '../domain/kana';
import type { QuizItem, VocabItem } from '../domain/pack';
import { makeKanjiQuiz } from '../domain/kanji';
import { fold, h, heading, mixed, svg, type Child, type Screen } from './dom';
import { exerciseView, type Exercise } from './exercise';

export { reviewScreen } from './review';

const ROUNDS = 10;
/** Formes à construire, choisies par l'élève le temps de la visite. */
const chosen = new Set<FormId>();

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
  // `#exercices/<lot>/<leçon>` : une série sur cette seule leçon. `#exercices/theme/<thème>` : un seul sujet.
  const path = location.hash.slice(1).split('/').slice(1);
  const scope = store.library.lesson(path.join('/'));
  const verbs = store.library.vocab.flatMap(({ item }) => (item.group ? [{ jp: item.jp, group: item.group, fr: item.fr, shown: taught(item) }] : []));
  const seen = seenForms(store.library);
  if (!chosen.size) (seen.length ? seen : ['masu', 'te'] as const).forEach((f) => chosen.add(f));

  // Un seul objet par mot, sous la forme apprise : le tirage des leçons récentes s'y repère.
  const face = new Map<VocabItem, VocabItem>(store.library.vocab.map((e) => [e.item, { ...e.item, jp: taught(e.item) }]));
  const pool = [...face.values()];
  const words = store.library.vocab.filter((e) => e.item.card !== false && (!scope || e.lesson === scope)).map((e) => face.get(e.item)!);
  const counters = store.library.counters.filter((e) => !scope || e.lesson === scope).map((e) => e.item);
  // Les dernières leçons, plus difficiles, reviennent plus souvent.
  const rank = new Map<object, number>(store.library.lessons.flatMap(({ lesson: l }, i) => [...l.vocab.map((v) => face.get(v)!), ...l.sentences, ...(l.counters ?? []), ...(l.quiz ?? []), ...(l.scales ?? []), ...l.kanji].map((x) => [x, i + 1] as const)));
  const recent = <T extends object>(items: T[]): T[] => favour(items, (x) => rank.get(x) ?? 1, Math.random);
  const lessons = store.library.lessons.filter((l) => !scope || l === scope).map((l) => l.lesson);
  const quiz = lessons.flatMap((l) => l.quiz ?? []);
  const nuances = lessons.flatMap((l) => l.scales ?? []).flatMap((s) => s.rows.flatMap((r, i) => (r.word ? [{ s, i }] : [])));
  const adjectives = store.library.adjectives().filter((e) => !scope || e.lesson === scope);
  const adjPool = store.library.adjectives().map((e) => face.get(e.item)!);
  // Les exceptions et 行きます reviennent plus souvent : ce sont elles que l'on oublie.
  const verbEntries = store.library.vocab.filter((e) => e.item.group && (!scope || e.lesson === scope)).map((e) => ({ jp: e.item.jp, group: e.item.group!, fr: e.item.fr, word: face.get(e.item)! }));
  const tricky = (v: Verb): number => (isException(v) || v.group === 'kuru' || isAru(v) || toKana(v.jp) === 'いく' ? 4 : 1);
  const verbPool = pool.filter((w) => w.group && w.scene);
  const signPool = store.library.kanji.map((e) => e.item);
  const signs = scope ? store.library.kanjiOf(scope).map((e) => e.item) : signPool;
  /** La forme est-elle au programme ? 〜て ください compte pour て, 〜ないで ください pour ない. */
  const taughtBase = (base: 'te' | 'a'): boolean => lessons.some((l) => l.grammar.some((g) => g.form && FORMS[g.form].base === base));
  const highest = Math.max(0, ...lessons.map((l) => l.numbers ?? 0));
  /** Un sujet, avec une ou plusieurs séries. Ceux que les leçons ne permettent pas encore n'apparaissent pas. */
  interface Theme { id: string; name: string; when: unknown; kinds: [name: string, when: unknown, make: () => Exercise[]][]; extra?: () => Child }
  const themes = ([
    { id: 'mots', name: 'Vocabulaire', when: words.length > 3, kinds: [['', true, () => vocabulary(words, ROUNDS)]] },
    { id: 'verbes', name: 'Verbes', when: verbs.length, extra: formChoice, kinds: [['Forme en て', taughtBase('te'), () => soundForms('te', ROUNDS)], ['Forme en ない', taughtBase('a'), () => soundForms('nai', ROUNDS)], ['Trouver le groupe', verbs.length > 3, () => verbGroups(ROUNDS)], ['Verbes en images', verbPool.length > 7, () => actions(ROUNDS)], ['Construire une forme', true, conjugations]] },
    { id: 'phrases', name: 'Phrases', when: store.library.sentences().length, kinds: [['', true, () => sentences()]] },
    { id: 'questions', name: 'Grammaire', when: quiz.length, kinds: [['', true, () => course(quiz, ROUNDS)]] },
    { id: 'kanji', name: 'Kanji', when: signs.length && signPool.length > 3, kinds: [['', true, () => kanji(ROUNDS)]] },
    { id: 'adjectifs', name: 'Adjectifs', when: adjectives.length, kinds: [['', true, () => qualities(ROUNDS)]] },
    { id: 'compter', name: 'Compter', when: counters.length, kinds: [['', true, () => counting(ROUNDS)]] },
    { id: 'nombres', name: 'Nombres', when: highest, kinds: [['', true, () => numbers(ROUNDS)]] },
    { id: 'heure', name: 'L’heure', when: lessons.some((l) => l.clock), kinds: [['', true, () => times(ROUNDS)]] },
    { id: 'nuances', name: 'Nuances', when: nuances.length, kinds: [['', true, () => shades(ROUNDS)]] },
    { id: 'kana', name: 'Kana', when: true, kinds: [['Hiragana', true, () => kana('hiragana')], ['Katakana', true, () => kana('katakana')]] },
  ] satisfies Theme[] as Theme[]).filter((t) => t.when);

  function home(): void {
    const due = store.due().length;
    el.replaceChildren(heading('Réviser'),
      due ? h('a', { class: 'today', href: '#cartes' }, h('span', {}, h('strong', {}, `${due} carte${due > 1 ? 's' : ''}`), ' pour aujourd’hui', h('span', { class: 'btn primary' }, 'Commencer')), teaBowl())
        : h('a', { class: 'today done', href: '#cartes' }, h('span', {}, h('strong', {}, 'Cartes à jour'), ' Reviens demain.'), teaBowl()),
      h('a', { class: 'btn', href: '#exercices/theme/melange' }, 'Série mélangée, 10 questions'),
      h('section', { class: 'section' }, h('h2', {}, 'Un seul thème'), h('div', { class: 'chips' }, ...themes.map((t) => h('a', { class: 'chip', href: `#exercices/theme/${t.id}` }, t.name)))));
  }
  const menu = (t: Theme): void => el.replaceChildren(heading(t.name), ...t.kinds.flatMap(([name, when], i) => (when ? [h('a', { class: 'btn', href: `#exercices/theme/${t.id}/${i}` }, h('span', {}, mixed(name)))] : [])), t.extra?.() || '');
  function formChoice(): Child {
    return h('section', { class: 'card rows' }, fold('formes', h('strong', {}, 'Formes à construire'), null, () => [h('div', { class: 'chips' }, ...FORM_IDS.map((f) => h('label', {}, h('input', {
      type: 'checkbox', value: f, checked: chosen.has(f), change: (e) => { if ((e.target as HTMLInputElement).checked) chosen.add(f); else if (chosen.size > 1) chosen.delete(f); else (e.target as HTMLInputElement).checked = true; },
    }), h('span', {}, mixed(FORMS[f].label)))))]));
  }

  function conjugations(): Exercise[] {
    const all = verbs.flatMap((v) => [...chosen].filter((form) => makesSense(v, form)).map((form): Exercise => ({ type: 'conjugate', verb: { jp: v.jp, group: v.group }, shown: form === 'masu' ? v.jp : v.shown, fr: v.fr, form })));
    return shuffle(all, Math.random).slice(0, ROUNDS);
  }
  function vocabulary(from: VocabItem[], count: number): Exercise[] {
    return recent(from).slice(0, count).map((w, i) => ({ type: 'choice', choice: makeWordQuiz(w, w.adj && adjPool.length > 7 ? adjPool : w.group && verbPool.length > 7 ? verbPool : pool, i % 2 ? 'fr' : 'jp', Math.random) }));
  }
  /** Sens, lecture d'un mot, puis signe à retrouver, à tour de rôle. */
  function kanji(count: number): Exercise[] {
    return recent(signs).slice(0, count).map((k, i) => ({ type: 'choice', choice: makeKanjiQuiz(k, signPool, (['lecture', 'sens', 'signe'] as const)[i % 3]!, Math.random) }));
  }
  function soundForms(form: SoundForm, count: number): Exercise[] {
    return favour(verbEntries, (v) => tricky(v) * (v.group === 'suru' ? 0.4 : 1), Math.random).slice(0, count).map((v) => ({ type: 'choice', choice: makeSoundQuiz(v, form, Math.random) }));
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
  /** Une question sur deux : la lecture d'un nombre, puis le classificateur qui convient à une chose. */
  function counting(count: number): Exercise[] {
    const reads = favour(counters.flatMap((c) => c.forms.map((f) => ({ c, f }))), (x) => rank.get(x.c) ?? 1, Math.random);
    const rich = store.library.counters.map((e) => e.item).filter((c) => c.things?.length);
    const things = rich.length > 4 ? shuffle(counters.flatMap((c) => (c.things ?? []).map((thing) => ({ c, thing }))), Math.random) : [];
    return Array.from({ length: Math.min(count, reads.length) }, (_, i) => {
      const t = i % 2 ? things.pop() : undefined, { c, f } = reads[i]!;
      return { type: 'choice', choice: t ? makeThingQuiz(t.c, t.thing, rich, Math.random) : makeCounterQuiz(c, f, Math.random) };
    });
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
        el.replaceChildren(heading('Terminé'), h('section', { class: 'card result' }, score(right, total), h('p', {}, right === total ? 'Sans faute.' : 'Tes erreurs ont été revues en fin de série.'), h('a', { class: 'btn primary', href: back[0] }, 'Terminer')));
        return;
      }
      el.replaceChildren(h('progress', { max: String(total + retries.length), value: String(i), 'aria-label': 'Avancement' }),
        exerciseView(ex, (ok) => { if (i < total) { if (ok) right++; else retries.push(ex); } i++; show(); }));
      el.scrollTop = 0;
    };
    show();
  }
  /** Un peu de tout, complété par les réserves si une rubrique manque. */
  function mix(): Exercise[] {
    const kinds = [course(quiz, ROUNDS), sentences(scope ? scope.lesson.sentences : undefined), words.length > 3 ? vocabulary(words, ROUNDS) : [], qualities(ROUNDS), signPool.length > 3 ? kanji(ROUNDS) : [], shades(2), counting(2), highest ? numbers(2) : [], taughtBase('te') ? soundForms('te', 2) : [], taughtBase('a') ? soundForms('nai', 3) : [], lessons.some((l) => l.clock) ? times(2) : [], verbPool.length > 7 ? actions(2) : []];
    const some = kinds.filter((k) => k.length);
    const share = Math.max(1, Math.floor(ROUNDS / some.length));
    const first = shuffle(some.flatMap((k) => k.slice(0, share)), Math.random);
    return shuffle([...first, ...shuffle(some.flatMap((k) => k.slice(share)), Math.random)].slice(0, ROUNDS), Math.random);
  }
  const theme = path[0] === 'theme' ? themes.find((t) => t.id === path[1]) : undefined;
  const kinds = theme?.kinds.filter((k) => k[1]) ?? [];
  const kind = path[2] === undefined ? (kinds.length === 1 ? kinds[0] : undefined) : theme?.kinds[Number(path[2])];
  const mixed10 = path.join('/') === 'theme/melange';
  /** Le retour, en haut de l'écran : la leçon, le choix de la série, ou la page Réviser. */
  const back: [string, Child] = scope ? [`#cours/${scope.key}`, lessonName(scope.lesson) || mixed(scope.lesson.title)] : theme && path[2] !== undefined ? [`#exercices/theme/${theme.id}`, theme.name] : ['#exercices', 'Réviser'];
  if (scope || mixed10) run(mix());
  else if (kind?.[1]) run(kind[2]());
  else if (theme) menu(theme);
  else { home(); return { el }; }
  return { el, back };
}

const teaBowl = (): SVGSVGElement => svg('bowl', '0 0 118 112', [
  ['ellipse', { cx: '59', cy: '103', rx: '50', ry: '7', fill: '#b4caac' }],
  ['path', { d: 'M12 42h94c0 34-18 56-47 56S12 76 12 42z', fill: '#fdfdfb' }],
  ['path', { d: 'M59 98c29 0 47-22 47-56H88c0 30-12 50-29 56z', fill: '#e6e8e4' }],
  ['ellipse', { cx: '59', cy: '42', rx: '47', ry: '13', fill: '#e6e8e4' }],
  ['ellipse', { cx: '59', cy: '43', rx: '40', ry: '9.5', fill: '#8fb27c' }],
  ['path', { d: 'M46 22c-5-6 5-9 0-16M66 22c-5-6 5-9 0-16', stroke: '#fdfdfb', 'stroke-width': '3.5', 'stroke-linecap': 'round', fill: 'none' }],
]);
