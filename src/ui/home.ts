import type { AppStore } from '../storage/store';
import type { Section } from '../domain/progress';
import { emblem, lessonName, type LessonRef } from '../domain/library';
import { finishedCount, readingOf, toResume } from '../domain/reading';
import { button, h, icon, jp, mixed, type Child, type Screen } from './dom';
import { entryView } from './entry';
import { stamp } from './stamp';

const PAGE = 60, RECENT = 3;
let showAll = false;
const WITH: Record<Section, string> = { essentiel: 'l’essentiel', grammaire: 'la grammaire', mots: 'les mots', kanji: 'les kanji' };

/** `#cours` : chercher, reprendre sa lecture, ou ouvrir une autre leçon. Rien de plus. */
export function homeScreen(store: AppStore): Screen {
  const lib = store.library;
  const body = h('div', { class: 'section', 'aria-live': 'polite' });
  const input = h('input', { type: 'search', placeholder: 'boire, 飲む, のむ…', 'aria-label': 'Chercher dans mes cours', autocomplete: 'off', input: () => draw() });
  // Les plus récentes d'abord : ce sont celles que l'on révise le plus.
  const resume = toResume(lib, store.save), others = [...lib.lessons].reverse().filter((l) => l !== resume);
  const tint = (l: LessonRef): string => `tint-${lib.lessons.indexOf(l) % 4}`;
  const read = (l: LessonRef) => readingOf(lib, store.save, l);

  const state = (l: LessonRef): Child => {
    const r = read(l);
    if (r.finished) return h('span', { class: 'state' }, stamp(), h('span', { class: 'sr' }, 'Leçon lue'));
    return r.at ? h('span', { class: 'state' }, `${r.done.length} sur ${r.all.length}`, h('span', { class: 'sr' }, ' parties lues')) : null;
  };
  const row = (l: LessonRef): HTMLElement => h('li', {}, h('a', { href: `#cours/${l.key}` }, jp(emblem(l.lesson), `emblem ${tint(l)}`),
    h('span', { class: 'name-of' }, h('small', {}, lessonName(l.lesson)), h('span', {}, mixed(l.lesson.title))), state(l)));
  const card = (l: LessonRef): HTMLElement => {
    const r = read(l);
    return h('a', { class: `latest ${tint(l)}`, href: `#cours/${l.key}${r.at && r.next ? `/${r.next}` : ''}` }, jp(emblem(l.lesson), 'emblem'),
      h('span', {}, h('small', {}, lessonName(l.lesson)), h('strong', {}, mixed(l.lesson.title)),
        h('span', { class: 'next' }, r.next ? `${r.at ? 'Continuer avec' : 'Commencer par'} ${WITH[r.next]}` : 'Leçon lue'),
        h('span', { class: 'parts-read', role: 'img', 'aria-label': `Parties lues : ${r.done.length} sur ${r.all.length}` }, ...r.all.map((s) => h('i', { class: r.done.includes(s) ? 'on' : '' })))));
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
    const n = finishedCount(lib, store.save), all = lib.lessons.length;
    body.replaceChildren(card(resume),
      others.length ? h('ul', { class: 'lessons' }, ...(showAll ? others : others.slice(0, RECENT)).map(row)) : '',
      others.length > RECENT && !showAll ? button('btn quiet', () => { showAll = true; draw(); }, n ? `Toutes les leçons, ${n} lue${n > 1 ? 's' : ''} sur ${all}` : `Toutes les leçons (${all})`) : '');
  }
  draw();
  return { el: h('main', { class: 'page' }, h('h1', { class: 'hello' }, 'Que veux-tu revoir ?'), h('label', { class: 'search' }, icon('search'), input), body) };
}
