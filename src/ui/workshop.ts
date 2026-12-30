import './guides.css';
import type { AppStore } from '../storage/store';
import { FORMS, FORM_IDS } from '../domain/conjugation';
import type { Choice } from '../domain/exercises';
import { notionPage, notions } from '../domain/gaps';
import { emblem, inCourse, lessonName, shortTitle, toneOf } from '../domain/library';
import { fold, h, heading, jp, mixed, rows, segments, svg, toast, type Child, type Screen } from './dom';
import { exerciseView, type Task } from './exercise';
import { gapsCard, notionRow, reportScreen } from './gaps';
import { ROUNDS, chosen, seriesOf } from './series';
import { hasVoice, hush } from './voice';

export { reviewScreen } from './review';

const PLACES: Record<string, string> = { '#glossaire/miens': 'Mes mots', '#formes': 'Formes', '#calendrier': 'Le calendrier', '#habits': 'Les habits' };

/** Les leçons à mélanger et le nombre de questions, gardés le temps de la visite. */
const picked = new Set<string>(), LENGTHS = ['10', '20', '30'] as const;
let length: string = LENGTHS[1];

/** `#exercices/lecons` : plusieurs leçons à la fois, avant un contrôle par exemple. Les tuiles de l'accueil, à cocher. */
function lessonsScreen(store: AppStore): Screen {
  const lib = store.library, go = h('a', { class: 'btn primary', href: '#exercices/lecons/serie' });
  const count = (): void => {
    const n = picked.size;
    go.textContent = n ? `Commencer, ${n} leçon${n > 1 ? 's' : ''}` : 'Choisis au moins une leçon';
    if (n) { go.setAttribute('href', '#exercices/lecons/serie'); go.removeAttribute('aria-disabled'); } else { go.removeAttribute('href'); go.setAttribute('aria-disabled', 'true'); }
  };
  for (const k of picked) if (!lib.lesson(k)) picked.delete(k);
  count();
  const box = (l: ReturnType<typeof inCourse>[number]): HTMLElement => h('li', {}, h('label', { class: `tone-${toneOf(lib, l)}` }, h('input', { type: 'checkbox', checked: picked.has(l.key), change: (e) => { if ((e.target as HTMLInputElement).checked) picked.add(l.key); else picked.delete(l.key); count(); } }),
    l.lesson.label || !l.lesson.order ? null : h('i', { 'aria-hidden': 'true' }, String(l.lesson.order)), jp(emblem(l.lesson), 'emblem'), h('span', { class: 'sr' }, [lessonName(l.lesson), l.lesson.title].filter(Boolean).join(', ')), h('strong', { 'aria-hidden': 'true' }, mixed(shortTitle(l.lesson)))));
  return { el: h('main', { class: 'page' }, heading('Plusieurs leçons'), h('ul', { class: 'lessons pick' }, ...inCourse(lib).map(box)), segments('Nombre de questions', LENGTHS.map((n) => `${n} questions`), `${length} questions`, (n) => { length = n.split(' ')[0]!; }), go), back: ['#exercices', 'Réviser'] };
}

/** Anneau de résultat. */
function score(right: number, total: number): HTMLElement {
  const length = 2 * Math.PI * 40;
  return h('div', { class: 'score-ring' }, svg('ring', '0 0 96 96', [
    ['circle', { class: 'track', cx: '48', cy: '48', r: '40' }],
    ['circle', { class: 'value', cx: '48', cy: '48', r: '40', 'stroke-dasharray': `${(length * right) / total} ${length}` }],
  ]), h('p', { class: 'score' }, `${right} / ${total}`));
}

/** Le défi à deux arrive à la demande. Ses sujets sont ceux que les leçons permettent. */
function duel(store: AppStore, code?: string): Screen {
  const { make, mix, has } = seriesOf(store), el = h('main', { class: 'page' }), choices = (tasks: Task[]): Choice[] => tasks.flatMap((t) => (t.type === 'choice' ? [t.choice] : []));
  const topics = ([['Mélange', true, () => [...make.vocabulary(6), ...make.actions(4), ...make.clothes(4), ...mix(20)]], ['Mots', has.words, () => make.vocabulary(16)], ['Verbes', has.images, () => [...make.actions(10), ...make.sounds('te', 3), ...make.groups(2)]],
    ['Habits', true, () => make.clothes(16)], ['Kanji', has.kanji, () => make.kanji(16)], ['Grammaire', has.quiz, () => make.course(20)]] as [string, unknown, () => Task[]][]).filter((t) => t[1]).map(([name, , tasks]) => ({ name, make: () => choices(tasks()) }));
  void import('./duel').then((m) => { if (el.isConnected) el.replaceWith(m.duelScreen(topics, code).el); }, () => toast('Le défi n’a pas pu se charger. Vérifie ta connexion, puis réessaie.', true));
  return { el, back: ['#exercices', 'Réviser'] };
}

/** `#exercices` : cartes, série mélangée, points à retravailler, thèmes. `#exercices/bilan` : toutes les notions. */
export function workshopScreen(store: AppStore): Screen {
  const el = h('main', { class: 'page' });
  // `#exercices/<lot>/<leçon>` : une série sur cette seule leçon. `/theme/<thème>` : un seul sujet. `/notion/<notion>` : un seul point.
  const path = decodeURI(location.hash).slice(1).split('/').slice(1);
  if (path[0] === 'bilan') return reportScreen(store);
  if (path[0] === 'defi') return duel(store, path[1]);
  if (path[0] === 'lecons' && (path[1] !== 'serie' || !picked.size)) return lessonsScreen(store);
  const one = store.library.lesson(path.join('/')), several = path[0] === 'lecons' ? [...picked].flatMap((k) => store.library.lesson(k) ?? []) : undefined;
  const point = path[0] === 'notion' ? path.slice(1).join('/') : '';
  const { make, mix, drill, has, taughtBase, seen } = seriesOf(store, one ? [one] : several, store.save.answers[point]?.missed);
  if (!chosen.size) (seen.length ? seen : ['masu', 'te'] as const).forEach((f) => chosen.add(f));

  /** Un sujet, avec une ou plusieurs séries. Ceux que les leçons ne permettent pas encore n'apparaissent pas. */
  interface Theme { id: string; name: string; when: unknown; kinds: [name: string, when: unknown, make: () => Task[]][]; extra?: () => Child }
  const themes = ([
    { id: 'mots', name: 'Vocabulaire', when: has.words, kinds: [['', true, make.vocabulary]] },
    { id: 'verbes', name: 'Verbes', when: has.verbs, extra: formChoice, kinds: [['Forme en て', taughtBase('te'), () => make.sounds('te')], ['Forme en ない', taughtBase('a'), () => make.sounds('nai')], ['Forme du dictionnaire', taughtBase('dict'), () => make.sounds('dictionary')], ['Forme en た', taughtBase('ta'), () => make.sounds('ta')],
      ['Les trois idées de て います', has.senses, () => make.senses(ROUNDS, ['te-imasu'], true)], ['Un verbe devant un nom', seen.includes('teiru'), () => make.senses(ROUNDS, ['nom'], true)], ['Trouver le groupe', has.groups, make.groups], ['Verbes en images', has.images, make.actions], ['Construire une forme', true, () => make.conjugations()]] },
    { id: 'ecoute', name: 'Écoute', when: hasVoice(), kinds: [['Les sons', true, () => make.listening('sons')], ['Les mots', has.words, () => make.listening('mots')], ['Les phrases', has.spoken, () => make.listening('phrases')]] },
    { id: 'phrases', name: 'Phrases', when: has.phrases, kinds: [['', true, make.sentences]] },
    { id: 'questions', name: 'Grammaire', when: has.quiz, kinds: [['', true, make.course]] },
    { id: 'kanji', name: 'Kanji', when: has.kanji, kinds: [['Lire et reconnaître', true, make.kanji], ['Écrire de mémoire', has.writing, make.writing]] },
    { id: 'adjectifs', name: 'Adjectifs', when: has.adjectives, kinds: [['Un peu de tout', true, () => make.qualities()], ['Dessins', has.adjImages, () => make.qualities(ROUNDS, 'images')], ['Contraires', has.adjImages, () => make.qualities(ROUNDS, 'contraires')], ['Au passé', has.adjForms.includes('katta'), () => make.qualities(ROUNDS, 'formes', ['katta', 'kunakatta'])], ['Avoir l’air', has.adjForms.includes('sou'), () => make.qualities(ROUNDS, 'formes', ['sou'])]] },
    { id: 'compter', name: 'Compter', when: has.counters, kinds: [['', true, make.counting]] },
    { id: 'nombres', name: 'Nombres', when: has.numbers, kinds: [['', true, make.numbers]] },
    { id: 'heure', name: 'L’heure', when: has.clock, kinds: [['', true, make.times]] },
    { id: 'dates', name: 'Dates et durées', when: true, kinds: [['Dates', true, make.dates], ['Durées', true, make.spans]] },
    { id: 'habits', name: 'Habits', when: true, kinds: [['', true, make.clothes]] },
    { id: 'nuances', name: 'Nuances', when: has.nuances, kinds: [['', true, make.shades]] },
    { id: 'kana', name: 'Kana', when: true, kinds: [['Hiragana', true, () => make.kana('hiragana')], ['Katakana', true, () => make.kana('katakana')]] },
  ] satisfies { id: string; name: string; when: unknown; kinds: [string, unknown, (count?: number) => Task[]][]; extra?: () => Child }[] as Theme[]).filter((t) => t.when);

  function home(): void {
    const due = store.due().length, back = store.due(true).length, cards = (n: number): string => `${n} carte${n > 1 ? 's' : ''}`;
    el.replaceChildren(heading('Réviser'),
      due ? h('a', { class: 'today', href: '#cartes' }, h('span', {}, h('strong', {}, cards(due)), ' pour aujourd’hui', h('span', { class: 'btn primary' }, 'Commencer')), teaBowl())
        : h('a', { class: 'today done', href: '#cartes' }, h('span', {}, h('strong', {}, 'Cartes à jour'), ' Reviens demain.'), teaBowl()),
      back ? h('a', { class: 'btn', href: '#cartes/francais' }, `Du français au japonais, ${cards(back)}`) : '',
      h('div', { class: 'pair-buttons' }, h('a', { class: 'btn', href: '#exercices/theme/melange' }, 'Série mélangée'), h('a', { class: 'btn', href: '#exercices/lecons' }, 'Plusieurs leçons')), h('a', { class: 'btn', href: '#exercices/defi' }, 'Défi à deux téléphones'), gapsCard(store) || '',
      h('section', { class: 'section' }, h('h2', {}, 'Un seul thème'), h('div', { class: 'chips' }, ...themes.map((t) => h('a', { class: 'chip', href: `#exercices/theme/${t.id}` }, t.name)))));
  }
  const menu = (t: Theme): void => el.replaceChildren(heading(t.name), ...t.kinds.flatMap(([name, when], i) => (when ? [h('a', { class: 'btn', href: `#exercices/theme/${t.id}/${i}` }, h('span', {}, mixed(name)))] : [])), t.extra?.() || '');
  function formChoice(): Child {
    return rows(fold('formes', h('strong', {}, 'Formes à construire'), null, () => [h('div', { class: 'chips' }, ...FORM_IDS.map((f) => h('label', {}, h('input', {
      type: 'checkbox', value: f, checked: chosen.has(f), change: (e) => { if ((e.target as HTMLInputElement).checked) chosen.add(f); else if (chosen.size > 1) chosen.delete(f); else (e.target as HTMLInputElement).checked = true; },
    }), h('span', {}, mixed(FORMS[f].label)))))]));
  }

  /** Les erreurs reviennent une fois à la fin de la série. Seule la première réponse compte pour le bilan. */
  function run(queue: Task[]): void {
    const total = queue.length, retries: Task[] = [], slips = new Set<string>();
    let i = 0, right = 0;
    const show = (): void => {
      hush();
      const ex = queue[i] ?? retries[i - total];
      if (!ex) { finish(); return; }
      el.replaceChildren(h('progress', { max: String(total + retries.length), value: String(i), 'aria-label': 'Avancement' }),
        exerciseView(ex, (ok) => { if (i < total && ex.notion) void store.answer(ex.notion, ok, ex.item); }, (ok) => {
          if (i < total) { if (ok) right++; else { retries.push(ex); if (ex.notion) slips.add(ex.notion); } }
          i++; show();
        }));
      el.scrollTop = 0;
    };
    const finish = (): void => {
      const again = notions(store.library, store.save).filter((n) => slips.has(n.key)).slice(0, 3);
      el.replaceChildren(heading('Terminé'), h('section', { class: 'card result' }, score(right, total), h('p', {}, right === total ? 'Sans faute.' : 'Tes erreurs ont été revues en fin de série.'), h('a', { class: 'btn primary', href: back[0] }, 'Terminer')),
        ...(again.length ? [h('h2', {}, 'Pour progresser'), rows(...again.map((n) => notionRow(store, n)))] : []));
    };
    show();
  }
  const theme = path[0] === 'theme' ? themes.find((t) => t.id === path[1]) : undefined;
  const kinds = theme?.kinds.filter((k) => k[1]) ?? [];
  const kind = path[2] === undefined ? (kinds.length === 1 ? kinds[0] : undefined) : theme?.kinds[Number(path[2])];
  const mixed10 = path.join('/') === 'theme/melange', focus = point ? drill(point) : [];
  // Un exercice lancé depuis une page de Repères y ramène.
  const page = point ? notionPage(store.library, point).href : '', place = PLACES[page.split('/')[0]!];
  /** Le retour, en haut de l'écran : la leçon, le choix de la série, la page du point travaillé, ou Réviser. */
  const back: [string, Child] = one ? [`#cours/${one.key}`, lessonName(one.lesson) || mixed(one.lesson.title)] : several ? ['#exercices/lecons', 'Plusieurs leçons'] : theme && path[2] !== undefined ? [`#exercices/theme/${theme.id}`, theme.name]
    : place && focus.length ? [page, place] : ['#exercices', 'Réviser'];
  if (one || mixed10) run(mix());
  else if (several) run(mix(Number(length)));
  else if (focus.length) run(focus);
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
