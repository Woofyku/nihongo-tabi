import type { AppStore } from '../storage/store';
import type { Section } from '../domain/progress';
import { emblem, inCourse, lessonName, shortTitle, toneOf, type LessonRef } from '../domain/library';
import { readingOf, toResume } from '../domain/reading';
import { button, h, icon, jp, mixed, type Screen } from './dom';
import { entryView } from './entry';
import { stamp } from './stamp';

const PAGE = 60;
const WITH: Record<Section, string> = { essentiel: 'l’essentiel', grammaire: 'la grammaire', mots: 'les mots', kanji: 'les kanji' };

/** `#cours` : chercher, reprendre sa lecture, ou ouvrir une leçon. Toutes tiennent sur un écran, une couleur par groupe de quatre. */
export function homeScreen(store: AppStore): Screen {
  const lib = store.library;
  const body = h('div', { class: 'section', 'aria-live': 'polite' });
  const input = h('input', { type: 'search', placeholder: 'boire, 飲む, のむ…', 'aria-label': 'Chercher dans mes cours', autocomplete: 'off', input: () => draw() });
  const resume = toResume(lib, store.save);
  /** Le marque-page du logo : la leçon où l'on s'est arrêté. */
  const ribbon = (): HTMLElement => h('span', { class: 'ribbon', 'aria-hidden': 'true' });

  const tile = (l: LessonRef): HTMLElement => {
    const r = readingOf(lib, store.save, l), state = r.finished ? 'lue' : r.at ? `${r.done.length} parties lues sur ${r.all.length}` : '';
    return h('li', {}, h('a', { class: `tone-${toneOf(lib, l)}`, href: `#cours/${l.key}` }, l.lesson.label || !l.lesson.order ? null : h('i', { 'aria-hidden': 'true' }, String(l.lesson.order)), jp(emblem(l.lesson), 'emblem'),
      h('span', { class: 'sr' }, [lessonName(l.lesson), l.lesson.title, state].filter(Boolean).join(', ')), h('strong', { 'aria-hidden': 'true' }, mixed(shortTitle(l.lesson))), r.finished ? stamp() : l === resume ? ribbon() : null));
  };
  const card = (l: LessonRef): HTMLElement => {
    const r = readingOf(lib, store.save, l), name = lessonName(l.lesson);
    return h('a', { class: `latest tone-${toneOf(lib, l)}`, href: `#cours/${l.key}${r.at && r.next ? `/${r.next}` : ''}` }, jp(emblem(l.lesson), 'emblem'),
      h('span', {}, h('small', {}, name, name ? ', ' : null, mixed(shortTitle(l.lesson))), h('strong', {}, r.next ? `${r.at ? 'Continuer' : 'Commencer'} ${WITH[r.next]}` : 'Leçon lue'),
        h('span', { class: 'parts-read', role: 'img', 'aria-label': `Parties lues : ${r.done.length} sur ${r.all.length}` }, ...r.all.map((s) => h('i', { class: r.done.includes(s) ? 'on' : '' })))), ribbon());
  };

  function draw(limit = PAGE): void {
    if (input.value.trim()) {
      const found = lib.search(input.value);
      body.replaceChildren(h('p', { class: 'hint' }, found.length ? `${found.length} résultat${found.length > 1 ? 's' : ''}` : 'Rien trouvé. Essaie en français, en kana ou en kanji.'),
        h('div', { class: 'card results' }, ...found.slice(0, limit).map((e) => entryView(e, true))));
      if (found.length > limit) body.append(button('btn', () => draw(limit + PAGE), 'Voir la suite'));
      return;
    }
    if (!resume) { body.replaceChildren(h('p', { class: 'hint' }, 'Aucune leçon. Importe un fichier depuis les réglages, en haut à droite.')); return; }
    body.replaceChildren(card(resume), h('h2', { class: 'sr' }, 'Les leçons'), h('ul', { class: 'lessons' }, ...inCourse(lib).map(tile)));
  }
  draw();
  return { el: h('main', { class: 'page' }, h('h1', { class: 'hello' }, 'Que veux-tu revoir ?'), h('label', { class: 'search' }, icon('search'), input), body) };
}
