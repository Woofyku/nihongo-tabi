import type { AppStore } from '../storage/store';
import { lessonName } from '../domain/library';
import { fold, h, heading, jp, mixed, rows, svg, twoLines, type Child, type Screen } from './dom';
import { grammarBody } from './entry';
import { sceneView } from './scene';

type Row = [id: string, name: string, about: string, bit: () => Child, shown: unknown];
/** La tête du personnage de l'écran « Le corps ». */
const head = (): Node => svg('', '0 0 52 52', [['path', { d: 'M8 56a18 13 0 0 1 36 0z', fill: '#bfa6e2' }], ['path', { d: 'M21 34h10v10H21z', fill: '#efc3a8' }], ['circle', { cx: '26', cy: '26', r: '13', fill: '#f7d5c0' }],
  ['path', { d: 'M12 26q-2-16 14-16t14 16q-3-8-9-8-9 1-13-1-4 2-6 9z', fill: '#4a4058' }], ['circle', { cx: '21', cy: '26', r: '1.7', fill: '#23273a' }], ['circle', { cx: '31', cy: '26', r: '1.7', fill: '#23273a' }],
  ['path', { d: 'M21 32q5 4 10 0', fill: 'none', stroke: '#23273a', 'stroke-width': '1.8', 'stroke-linecap': 'round' }]]);

/** `#reperes` : tout ce qui ne dépend pas d'une leçon, rangé par usage. Chaque ligne montre un extrait de ce qu'elle contient. */
export function referenceScreen(store: AppStore): Screen {
  const lib = store.library, some = lib.lessons.map((l) => l.lesson);
  const groups: [title: string, tint: string, rows: Row[]][] = [
    ['Construire la phrase', 'tint-0', [
      ['grammaire', 'Grammaire', 'Toutes les règles, par leçon', () => jp('は'), lib.grammar.length], ['verbes', 'Verbes', 'Conjuguer, en て, en ない', () => jp('ます', 'ending'), lib.verbs().length],
      ['adjectifs', 'Adjectifs', 'En い et en な, dessinés', () => jp('い･な', 'small'), lib.adjectives().length], ['nuances', 'Nuances', 'Très, un peu, pas du tout', () => h('span', { class: 'degrees' }, h('i'), h('i'), h('i')), some.some((l) => l.scales?.length)]]],
    ['Lire et écrire', 'tint-3', [
      ['kana', 'Kana', 'Hiragana et katakana', () => jp('あ'), true], ['kanji', 'Kanji', 'Sens, lectures et tracé', () => jp('字'), lib.kanji.length]]],
    ['Compter et nommer', 'tint-1', [
      ['compter', 'Classificateurs', 'Choses, personnes, âge', () => sceneView('c-hon'), lib.counters.length], ['heure', 'L’heure', 'Lire l’horloge', () => sceneView('c-ji'), some.some((l) => l.clock)],
      ['corps', 'Le corps', 'Les mots, montrés en 3D', head, lib.vocab.some((e) => e.item.part)]]],
  ];
  return { el: h('main', { class: 'page' }, heading('Repères'), ...groups.map(([title, tint, all]) => [title, tint, all.filter((r) => r[4])] as const).filter((g) => g[2].length).map(([title, tint, all]) =>
    h('section', { class: 'section' }, h('h2', {}, title), h('ul', { class: 'card rows refs' }, ...all.map(([id, name, about, bit]) =>
      h('li', {}, h('a', { href: `#${id}` }, h('span', { class: `bit ${tint}`, 'aria-hidden': 'true' }, bit()), h('span', {}, h('strong', {}, name), ' ', h('small', {}, mixed(about)))))))))) };
}

/** `#grammaire` : toutes les règles, leçon par leçon, la dernière ouverte. */
export function grammarScreen(store: AppStore): Screen {
  const lessons = [...store.library.lessons].reverse().filter((l) => l.lesson.grammar.length);
  return { el: h('main', { class: 'page' }, heading('Grammaire'),
    ...(lessons.length ? lessons.map((l, i) => h('section', { class: 'card rows group' }, fold(l.key, h('span', { class: 'two-lines' }, h('small', {}, lessonName(l.lesson)), h('strong', {}, mixed(l.lesson.title))), null,
      () => l.lesson.grammar.map((g) => fold(`${l.key}-${g.id}`, twoLines(g.title), null, () => grammarBody(g))), !i))) : [rows(h('p', { class: 'hint' }, 'Les règles apparaîtront ici dès qu’une leçon en contiendra.'))])) };
}
