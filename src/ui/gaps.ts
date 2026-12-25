import type { AppStore } from '../storage/store';
import { conjugate } from '../domain/conjugation';
import { isWeak, lessonToReview, notionPage, notions, weakest, type Notion } from '../domain/gaps';
import { lessonName, taught } from '../domain/library';
import type { CounterItem, GrammarItem, KanjiItem, VocabItem } from '../domain/pack';
import { fold, goTo, h, heading, jp, mixed, rows, type Child, type Screen } from './dom';

const SHOWN = 3;
/** Ce qui a été manqué, écrit comme dans la leçon. */
function missed(store: AppStore, key: string, notion: string): HTMLElement | null {
  const line = (a: Child, b: Child): HTMLElement => h('li', {}, a, h('span', { class: 'hint' }, b));
  const lib = store.library, e = lib.get(key);
  if (e) {
    const v = e.item as VocabItem;
    if (e.kind === 'vocab') return line(jp(notion === 'forme/masu' && v.group ? conjugate({ jp: v.jp, group: v.group }, 'masu').jp : taught(v), 'aided'), v.fr);
    return e.kind === 'kanji' ? line(jp((e.item as KanjiItem).char), (e.item as KanjiItem).fr) : line(mixed((e.item as GrammarItem).title ?? (e.item as CounterItem).jp), null);
  }
  const [kind, path] = key.split(':') as [string, string?], [pack, id, item] = (path ?? '').split('/'), lesson = lib.lesson(`${pack}/${id}`)?.lesson;
  const q = kind === 'quiz' ? lesson?.quiz?.find((x) => x.id === item) : undefined, s = kind === 'phrase' ? lesson?.sentences.find((x) => x.id === item) : undefined;
  return q ? h('li', {}, h('span', {}, mixed(q.explain))) : s ? h('li', {}, h('span', { class: 'two-lines' }, jp(s.tokens.join('')), h('small', {}, s.fr))) : null;
}

const scoreOf = (n: Notion): string => `${n.right} sur ${n.total}`;
/** Une notion : son nom, son score ; dessous, les erreurs récentes, où relire, et de quoi s'exercer. */
export function notionRow(store: AppStore, n: Notion): HTMLElement {
  const page = notionPage(store.library, n.key);
  return fold(`notion-${n.key}`, h('strong', {}, mixed(n.name)), scoreOf(n), () => {
    const list = n.missed.slice(0, 4).map((m) => missed(store, m, n.key)).filter((x) => x !== null);
    return [list.length ? h('p', { class: 'hint' }, 'Manqué récemment') : null, list.length ? h('ul', { class: 'words' }, ...list) : null,
      h('div', { class: 'pair-buttons' }, h('a', { class: 'btn', href: page.href }, page.name), h('a', { class: 'btn primary', href: `#exercices/notion/${n.key}` }, 'M’exercer'))];
  });
}
const lessonRow = (store: AppStore): Child => {
  const best = lessonToReview(store.library, store.save);
  return best && goTo(`#cours/${best.lesson.key}`, h('span', { class: 'two-lines' }, h('small', {}, 'Leçon à relire'), h('strong', {}, lessonName(best.lesson.lesson) || mixed(best.lesson.lesson.title))), `${best.count} notions`);
};

/** Sur Réviser : trois points à retravailler, pas plus. Rien si tout va bien. */
export function gapsCard(store: AppStore): Child {
  const weak = weakest(store.library, store.save), any = Object.keys(store.save.answers).length;
  if (!weak.length) return any ? h('a', { class: 'btn quiet', href: '#exercices/bilan' }, 'Voir mon bilan') : h('p', { class: 'hint' }, 'Après quelques exercices, tes points à retravailler s’afficheront ici.');
  return h('section', { class: 'section' }, h('h2', {}, 'À retravailler'), rows(...weak.slice(0, SHOWN).map((n) => notionRow(store, n)), lessonRow(store), goTo('#exercices/bilan', 'Tout mon bilan')));
}

/** `#exercices/bilan` : toutes les notions travaillées, des plus fragiles aux plus sûres. */
export function reportScreen(store: AppStore): Screen {
  const all = notions(store.library, store.save), weak = all.filter(isWeak), firm = all.filter((n) => !isWeak(n));
  const back: Screen['back'] = ['#exercices', 'Réviser'];
  if (!all.length) return { el: h('main', { class: 'page' }, heading('Mon bilan'), h('p', { class: 'hint' }, 'Il se remplit avec tes réponses. Commence par une série mélangée.'), h('a', { class: 'btn primary', href: '#exercices/theme/melange' }, 'Série mélangée, 10 questions')), back };
  return { el: h('main', { class: 'page' }, heading('Mon bilan'), h('p', { class: 'hint' }, 'Le score compte tes bonnes réponses parmi les dernières. Une notion quitte la liste dès que tu la réussis.'),
    ...(weak.length ? [h('h2', {}, 'À retravailler'), rows(lessonRow(store), ...weak.map((n) => notionRow(store, n)))] : [h('p', {}, 'Rien à retravailler pour le moment.')]),
    ...(firm.length ? [h('h2', {}, 'Ça tient'), rows(...firm.reverse().map((n) => notionRow(store, n)))] : [])), back };
}
