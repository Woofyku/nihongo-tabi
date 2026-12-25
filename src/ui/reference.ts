import type { AppStore } from '../storage/store';
import { emblem, lessonName, shortTitle, toneOf, type LessonRef, type Tone } from '../domain/library';
import { fold, h, heading, jp, mixed, svg, tiles, twoLines, type Child, type Screen, type Shape } from './dom';
import { grammarBody } from './entry';
import { sceneView } from './scene';

type Row = [id: string, name: string, bit: () => Child, shown: unknown];
/** La tête du personnage de l'écran « Le corps ». */
const head = (): Node => svg('', '0 0 52 52', [['path', { d: 'M8 56a18 13 0 0 1 36 0z', fill: '#bfa6e2' }], ['path', { d: 'M21 34h10v10H21z', fill: '#efc3a8' }], ['circle', { cx: '26', cy: '26', r: '13', fill: '#f7d5c0' }],
  ['path', { d: 'M12 26q-2-16 14-16t14 16q-3-8-9-8-9 1-13-1-4 2-6 9z', fill: '#4a4058' }], ['circle', { cx: '21', cy: '26', r: '1.7', fill: '#23273a' }], ['circle', { cx: '31', cy: '26', r: '1.7', fill: '#23273a' }],
  ['path', { d: 'M21 32q5 4 10 0', fill: 'none', stroke: '#23273a', 'stroke-width': '1.8', 'stroke-linecap': 'round' }]]);

const calendar = (): Node => svg('', '0 0 52 52', [['path', { d: 'M17 13h18a6 6 0 0 1 6 6v16a6 6 0 0 1-6 6H17a6 6 0 0 1-6-6V19a6 6 0 0 1 6-6z', fill: '#fff' }], ['path', { d: 'M11 22v-3a6 6 0 0 1 6-6h18a6 6 0 0 1 6 6v3z', fill: '#e0665c' }], ['path', { d: 'M19 10v6M33 10v6', stroke: '#7a4b36', 'stroke-width': '2.5', 'stroke-linecap': 'round' }],
  ...[[18, 28], [26, 28], [34, 28], [18, 35], [34, 35]].map(([x, y]): Shape => ['circle', { cx: String(x), cy: String(y), r: '2.2', fill: '#c9cfe4' }]), ['circle', { cx: '26', cy: '35', r: '3.4', fill: '#5a6bc9' }]]);
const shirt = (): Node => svg('', '0 0 52 52', [['path', { d: 'M19 11L8 17l4 10 5-2v17h18V25l5 2 4-10-11-6q-7 6-14 0z', fill: '#7484d9', 'stroke-linejoin': 'round' }], ['path', { d: 'M19 11q7 6 14 0', fill: 'none', stroke: '#5463b8', 'stroke-width': '2.5' }], ['path', { d: 'M17 29h18M17 34h18', stroke: '#fff', 'stroke-width': '2.5' }]]);
const lantern = (): Node => svg('', '0 0 52 52', [['path', { d: 'M26 4v7', stroke: '#6b6f8c', 'stroke-width': '2' }], ['ellipse', { cx: '26', cy: '26', rx: '15', ry: '14', fill: '#e0665c' }], ['path', { d: 'M12 21h28M11 27h30M13 33h26', stroke: '#f3b3ab', 'stroke-width': '1.6' }], ['path', { d: 'M20 11h12v3H20zM20 38h12v3H20z', fill: '#3b3f63' }], ['path', { d: 'M26 41v6', stroke: '#e0a94f', 'stroke-width': '3', 'stroke-linecap': 'round' }]]);

/** Les quatre familles : un usage, une couleur, un signe ou un dessin par rubrique. Une rubrique vide ne s'affiche pas. */
function families(store: AppStore): { title: string; tone: Tone; rows: Row[] }[] {
  const lib = store.library, some = lib.lessons.map((l) => l.lesson);
  const all: [string, Tone, Row[]][] = [
    ['Construire la phrase', 0, [
      ['grammaire', 'Grammaire', () => jp('は'), lib.grammar.length], ['verbes', 'Verbes', () => jp('ます'), lib.verbs().length], ['formes', 'Formes', () => jp('て'), true],
      ['adjectifs', 'Adjectifs', () => jp('い･な', 'small'), lib.adjectives().length], ['nuances', 'Nuances', () => h('span', { class: 'degrees' }, h('i'), h('i'), h('i')), some.some((l) => l.scales?.length)]]],
    ['Lire et écrire', 3, [['kana', 'Kana', () => jp('あ'), true], ['kanji', 'Kanji', () => jp('字'), lib.kanji.length], ['glossaire', 'Glossaire', () => jp('語'), true]]],
    ['Compter et dater', 1, [['compter', 'Classificateurs', () => sceneView('c-hon'), lib.counters.length], ['heure', 'L’heure', () => sceneView('c-ji'), some.some((l) => l.clock)], ['calendrier', 'Calendrier', calendar, true]]],
    ['Découvrir', 2, [['corps', 'Le corps', head, lib.vocab.some((e) => e.item.part)], ['habits', 'Les habits', shirt, true], ['fetes', 'Fêtes', lantern, true]]],
  ];
  return all.map(([title, tone, list]) => ({ title, tone, rows: list.filter((r) => r[3]) })).filter((f) => f.rows.length);
}

/** Un renvoi depuis une leçon : le nom de la rubrique, et le signe qu'elle porte dans Repères. */
export function also(id: string, name: Child): HTMLElement {
  const bit = { formes: () => jp('て'), calendrier: calendar, fetes: lantern, habits: shirt, heure: () => sceneView('c-ji'), kana: () => jp('あ') }[id];
  return h('a', { class: 'fold go also', href: `#${id}` }, bit ? h('span', { class: 'bit', 'aria-hidden': 'true' }, bit()) : null, h('span', { class: 'fold-title' }, name));
}

/** `#reperes` : tout ce qui ne dépend pas d'une leçon, sur quatre étagères de couleur. */
export function referenceScreen(store: AppStore): Screen {
  return { el: h('main', { class: 'page' }, heading('Repères'), ...families(store).map(({ title, tone, rows }) =>
    h('section', { class: `shelf tone-${tone}` }, h('h2', {}, title), h('ul', { class: rows.length > 3 ? 'many' : '' }, ...rows.map(([id, name, bit]) =>
      h('li', {}, h('a', { href: `#${id}` }, h('span', { class: 'bit', 'aria-hidden': 'true' }, bit()), name))))))) };
}

/** Une rubrique porte la couleur de sa famille. `top` : ses voisines l'entourent, comme les intercalaires d'un cahier. */
export function dress(store: AppStore, id: string, screen: Screen, top: boolean): void {
  const family = families(store).find((f) => f.rows.some((r) => r[0] === id)), bar = screen.el.querySelector(':scope > .heading');
  if (!family) return;
  screen.tone = family.tone;
  if (!bar || !top) return;
  bar.firstElementChild!.prepend(h('small', {}, family.title));
  bar.after(h('nav', { class: 'dividers signs-too', 'aria-label': family.title }, ...family.rows.map(([to, name, bit]) => h('a', { href: `#${to}`, ...(to === id ? { 'aria-current': 'true' } : {}) }, h('span', { class: 'bit', 'aria-hidden': 'true' }, bit()), h('span', {}, name)))));
}

/** Une leçon et ce qu'elle contient, repliés sous son kanji, dans sa couleur. */
export const lessonFold = (store: AppStore, l: LessonRef, side: string, content: () => Child[], open: boolean): HTMLElement => h('section', { class: `by-lesson tone-${toneOf(store.library, l)}` },
  fold(l.key, h('span', { class: 'lesson-name' }, jp(emblem(l.lesson), 'emblem'), h('span', { class: 'two-lines' }, h('small', {}, lessonName(l.lesson)), h('strong', {}, mixed(shortTitle(l.lesson))))), side, content, open));

/** `#grammaire` : toutes les règles, leçon par leçon, la dernière ouverte. */
export function grammarScreen(store: AppStore): Screen {
  const lessons = [...store.library.lessons].reverse().filter((l) => l.lesson.grammar.length);
  return { el: h('main', { class: 'page' }, heading('Grammaire'), h('div', { class: 'all-lessons' },
    ...(lessons.length ? lessons.map((l, i) => lessonFold(store, l, String(l.lesson.grammar.length), () => [tiles(...l.lesson.grammar.map((g) => fold(`${l.key}-${g.id}`, twoLines(g.title), null, () => grammarBody(g))))], !i))
      : [h('p', { class: 'hint' }, 'Les règles apparaîtront ici dès qu’une leçon en contiendra.')]))) };
}
