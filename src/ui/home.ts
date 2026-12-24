import type { AppStore } from '../storage/store';
import { emblem, lessonName, type LessonRef } from '../domain/library';
import { button, h, icon, jp, mixed, type Screen } from './dom';
import { entryView } from './entry';

const PAGE = 60, RECENT = 3;
let showAll = false;

/** `#cours` : chercher, reprendre la dernière leçon, ou en ouvrir une autre. Rien de plus. */
export function homeScreen(store: AppStore): Screen {
  const lib = store.library;
  const body = h('div', { class: 'section', 'aria-live': 'polite' });
  const input = h('input', { type: 'search', placeholder: 'boire, 飲む, のむ…', 'aria-label': 'Chercher dans mes cours', autocomplete: 'off', input: () => draw() });
  // Les plus récentes d'abord : ce sont celles que l'on révise le plus.
  const [latest, ...older] = [...lib.lessons].reverse();
  const tint = (l: LessonRef): string => `tint-${lib.lessons.indexOf(l) % 4}`;
  const row = (l: LessonRef): HTMLElement => h('li', {}, h('a', { href: `#cours/${l.key}` }, jp(emblem(l.lesson), `emblem ${tint(l)}`), h('span', {}, h('small', {}, lessonName(l.lesson)), h('span', {}, mixed(l.lesson.title)))));

  function draw(limit = PAGE): void {
    if (input.value.trim()) {
      const found = lib.search(input.value);
      body.replaceChildren(h('p', { class: 'hint' }, found.length ? `${found.length} résultat${found.length > 1 ? 's' : ''}` : 'Rien trouvé. Essaie en français, en kana ou en kanji.'),
        h('div', { class: 'card results' }, ...found.slice(0, limit).map((e) => entryView(e, true))));
      if (found.length > limit) body.append(button('btn', () => draw(limit + PAGE), 'Voir la suite'));
      return;
    }
    if (!latest) { body.replaceChildren(h('p', { class: 'hint' }, 'Aucune leçon. Importe un fichier depuis les réglages, en haut à droite.')); return; }
    const rest = older.length - RECENT;
    body.replaceChildren(
      h('a', { class: `latest ${tint(latest)}`, href: `#cours/${latest.key}` }, jp(emblem(latest.lesson), 'emblem'), h('span', {}, h('small', {}, lessonName(latest.lesson)), h('strong', {}, mixed(latest.lesson.title)))),
      older.length ? h('ul', { class: 'lessons' }, ...(showAll ? older : older.slice(0, RECENT)).map(row)) : '',
      rest > 0 && !showAll ? button('btn quiet', () => { showAll = true; draw(); }, `Toutes les leçons (${lib.lessons.length})`) : '');
  }
  draw();
  return { el: h('main', { class: 'page' }, h('h1', { class: 'hello' }, 'Que veux-tu revoir ?'), h('label', { class: 'search' }, icon('search'), input), body) };
}
