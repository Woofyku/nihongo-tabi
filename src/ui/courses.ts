import type { AppStore } from '../storage/store';
import type { Entry, LessonRef } from '../domain/library';
import type { GrammarItem, KanjiItem, VocabItem } from '../domain/pack';
import { toKana } from '../domain/japanese';
import { toRomaji } from '../domain/romaji';
import { button, h, jp, mixed, sign, type Screen } from './dom';

const PAGE = 60;

/** `#cours` : liste et recherche. `#cours/<lot>/<leçon>` : la fiche. */
export function coursesScreen(store: AppStore): Screen {
  const lesson = store.library.lesson(location.hash.slice(1).split('/').slice(1).join('/'));
  return { el: lesson ? lessonSheet(store, lesson) : home(store) };
}

function home(store: AppStore): HTMLElement {
  const lib = store.library;
  const body = h('div', { class: 'section', 'aria-live': 'polite' });
  const input = h('input', { type: 'search', placeholder: 'boire, 飲む, のむ, nomu…', 'aria-label': 'Chercher dans mes cours', autocomplete: 'off', input: () => draw() });
  function draw(limit = PAGE): void {
    if (input.value.trim()) {
      const found = lib.search(input.value);
      body.replaceChildren(h('p', { class: 'hint' }, found.length ? `${found.length} résultat${found.length > 1 ? 's' : ''}` : 'Rien trouvé. Essaie en français, en kana ou en kanji.'),
        h('div', { class: 'results' }, ...found.slice(0, limit).map((e) => entryView(e, store.save.settings.romaji, true))));
      if (found.length > limit) body.append(button('btn', () => draw(limit + PAGE), 'Voir la suite'));
      return;
    }
    const due = store.due().length;
    body.replaceChildren(
      ...(due ? [h('div', { class: 'due' }, h('span', {}, `${due} carte${due > 1 ? 's' : ''} à revoir aujourd’hui`), h('a', { class: 'btn small', href: '#cartes' }, 'Réviser'))] : []),
      lib.lessons.length ? h('ul', { class: 'lessons' }, ...lib.lessons.map((l) => h('li', {}, h('a', { href: `#cours/${l.key}` }, h('strong', {}, mixed(l.lesson.title)), h('span', {}, mixed(l.lesson.summary)),
        h('small', {}, `${l.lesson.vocab.length} mots · ${l.lesson.kanji.length} kanji · ${l.lesson.grammar.length} points de grammaire`)))))
        : h('p', {}, 'Aucune leçon. Importe un fichier depuis les réglages.'));
  }
  draw();
  return h('main', { class: 'page' }, sign('私[わたし]の日本語[にほんご]', 'Mes cours'), h('div', { class: 'filters' }, input), body);
}

function lessonSheet(store: AppStore, ref: LessonRef): HTMLElement {
  const l = ref.lesson;
  const romaji = store.save.settings.romaji;
  const mine = <T,>(all: Entry<T>[]): Entry<T>[] => all.filter((e) => e.lesson === ref);
  const section = (title: string, ...content: Node[]): HTMLElement | null => (content.length ? h('section', { class: 'section' }, h('h2', {}, title), ...content) : null);
  const words = mine(store.library.vocab).map((e) => entryView(e, romaji));
  const kanji = mine(store.library.kanji).map((e) => entryView(e, romaji));
  const parts = [
    section('À retenir', ...(l.points.length ? [h('ul', { class: 'points' }, ...l.points.map((p) => h('li', {}, mixed(p))))] : [])),
    section('Grammaire', ...l.grammar.map((g) => h('article', { class: 'sheet-card' }, h('h3', { class: 'ask' }, mixed(g.title)), ...grammarBody(g)))),
    section('Vocabulaire', ...(words.length ? [h('div', { class: 'results' }, ...words)] : [])),
    section('Kanji', ...(kanji.length ? [h('div', { class: 'results' }, ...kanji)] : [])),
    section('Phrases', ...l.sentences.map((s) => h('p', { class: 'example' }, jp(s.tokens.join('')), h('span', {}, s.fr)))),
  ];
  const el = h('main', { class: 'page' }, h('a', { class: 'back-link', href: '#cours' }, '← Tous mes cours'), h('h1', {}, mixed(l.title)), h('p', {}, mixed(l.summary)), ...parts);
  return el;
}

const grammarBody = (g: GrammarItem): Node[] => [
  h('p', {}, mixed(g.summary)), ...g.examples.map((x) => h('p', { class: 'example' }, jp(x.jp), h('span', {}, x.fr))),
  ...(g.note ? [h('p', { class: 'note' }, mixed(g.note))] : []),
];

function entryView(e: Entry, romaji: boolean, origin = false): HTMLElement {
  const from = origin && h('p', {}, h('a', { class: 'back-link', href: `#cours/${e.lesson.key}` }, mixed(e.lesson.lesson.title)));
  const box = (cls: string, head: Node, fr: string | null, ...body: (Node | null | false)[]): HTMLElement =>
    h('details', { class: `entry ${cls}`, 'data-key': e.key }, h('summary', {}, h('span', { class: 'head' }, head), fr !== null && h('span', { class: 'fr' }, fr)), ...body, from);
  if (e.kind === 'grammar') { const g = e.item as GrammarItem; return box('grammar', mixed(g.title), null, ...grammarBody(g)); }
  if (e.kind === 'kanji') {
    const k = e.item as KanjiItem;
    const reads = (title: string, r: string[]): HTMLElement | null => (r.length ? h('p', {}, `${title} : `, jp(r.join('、'))) : null);
    return box('kanji', jp(k.char, 'big'), k.fr, reads('Lecture on', k.on), reads('Lecture kun', k.kun), k.note ? h('p', { class: 'note' }, mixed(k.note)) : null);
  }
  const v = e.item as VocabItem;
  const reading = toKana(v.jp);
  const head = h('span', {}, jp(v.jp), romaji && h('small', {}, toRomaji(reading)));
  return box('vocab', head, v.fr, h('p', { class: 'hint' }, 'Lecture : ', jp(reading)), v.note ? h('p', { class: 'note' }, mixed(v.note)) : null,
    v.group ? h('p', {}, h('a', { class: 'back-link', href: `#verbes/${e.key.slice('vocab:'.length)}` }, 'Voir toutes ses formes')) : null);
}
