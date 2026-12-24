import type { AppStore } from '../storage/store';
import { lessonName } from '../domain/library';
import { fold, h, heading, jp, mixed, rows, twoLines, type Screen } from './dom';
import { grammarBody } from './entry';

/** `#reperes` : tout ce qui ne dépend pas d'une leçon, un signe et un nom par tuile. */
export function referenceScreen(store: AppStore): Screen {
  const lib = store.library, some = lib.lessons.map((l) => l.lesson);
  const tiles: [string, string, string, unknown][] = [
    ['grammaire', '文', 'Grammaire', lib.grammar.length], ['verbes', '動', 'Verbes', lib.verbs().length], ['adjectifs', '形', 'Adjectifs', lib.adjectives().length],
    ['kanji', '字', 'Kanji', lib.kanji.length], ['kana', 'あ', 'Kana', true], ['compter', '数', 'Compter', lib.counters.length],
    ['heure', '時', 'L’heure', some.some((l) => l.clock)], ['corps', '体', 'Le corps', lib.vocab.some((e) => e.item.part)], ['nuances', '少', 'Nuances', some.some((l) => l.scales?.length)],
  ];
  return { el: h('main', { class: 'page' }, heading('Repères'), h('ul', { class: 'tools' }, ...tiles.filter((t) => t[3]).map(([id, sign, name], i) =>
    h('li', {}, h('a', { href: `#${id}`, class: `tint-${i % 4}` }, jp(sign, 'emblem'), h('span', {}, name)))))) };
}

/** `#grammaire` : toutes les règles, leçon par leçon, la dernière ouverte. */
export function grammarScreen(store: AppStore): Screen {
  const lessons = [...store.library.lessons].reverse().filter((l) => l.lesson.grammar.length);
  return { el: h('main', { class: 'page' }, heading('Grammaire'),
    ...(lessons.length ? lessons.map((l, i) => h('section', { class: 'card rows group' }, fold(l.key, h('span', { class: 'two-lines' }, h('small', {}, lessonName(l.lesson)), h('strong', {}, mixed(l.lesson.title))), null,
      () => l.lesson.grammar.map((g) => fold(`${l.key}-${g.id}`, twoLines(g.title), null, () => grammarBody(g))), !i))) : [rows(h('p', { class: 'hint' }, 'Les règles apparaîtront ici dès qu’une leçon en contiendra.'))])) };
}
