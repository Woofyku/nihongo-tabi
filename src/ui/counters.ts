import type { AppStore } from '../storage/store';
import { changesSound, isGeneric } from '../domain/counters';
import { lessonName, type Entry } from '../domain/library';
import type { CounterItem } from '../domain/pack';
import { example } from './entry';
import { h, heading, jp, mixed, type Screen } from './dom';
import { sceneView } from './scene';

type Counter = Entry<CounterItem>;
const link = (e: Counter): string => `#compter/${e.key.slice('counter:'.length)}`;

/** `#compter` : une vignette par classificateur. `#compter/<lot>/<leçon>/<id>` : ses nombres. */
export function countersScreen(store: AppStore): Screen {
  // Les derniers appris d'abord.
  const rank = new Map(store.library.lessons.map((l, i) => [l, i]));
  const all = [...store.library.counters].sort((a, b) => rank.get(b.lesson)! - rank.get(a.lesson)!);
  const one = all.find((e) => link(e) === location.hash);
  if (one) return { el: sheet(one) };
  return { el: h('main', { class: 'page aided' }, heading('Classificateurs'), ...(all.length ? [
    h('p', {}, 'En japonais, on ajoute au nombre un petit mot qui dépend de ce que l’on compte.'),
    h('ul', { class: 'counters' }, ...all.map((e) => h('li', {}, h('a', { href: link(e) }, e.item.scene ? sceneView(e.item.scene) : null, jp(e.item.jp), h('small', {}, e.item.fr))))),
    h('a', { class: 'btn primary', href: '#exercices/theme/compter' }, 'S’exercer')] : [h('p', { class: 'hint' }, 'Les mots pour compter apparaîtront ici dès qu’une leçon en contiendra.')])) };
}

function sheet(e: Counter): HTMLElement {
  const c = e.item, own = isGeneric(c), odd = (f: CounterItem['forms'][number]): boolean => !own && changesSound(c, f);
  return h('main', { class: 'page aided' }, h('header', { class: 'counter-head' }, c.scene ? sceneView(c.scene) : null, h('div', {}, h('h1', {}, jp(c.jp)), h('p', { class: 'hint' }, c.fr))),
    h('section', { class: 'card' }, c.note ? h('p', {}, mixed(c.note)) : null,
      h('div', { class: 'tally' }, ...c.forms.map((f) => h('div', { class: odd(f) ? 'odd' : '' }, h('strong', {}, f.n), h('span', {}, jp(f.jp)))), c.ask ? h('div', { class: 'ask-how' }, h('strong', {}, '？'), h('span', {}, jp(c.ask))) : null),
      c.forms.some(odd) ? h('p', { class: 'hint' }, h('span', { class: 'swatch' }), 'La prononciation change.') : null,
      ...(c.examples ?? []).map((x) => example(x.jp, x.fr))),
    c.things?.length ? h('section', { class: 'section' }, h('h2', {}, 'On compte ainsi'), h('div', { class: 'pills things' }, ...c.things.map((x) => h('span', { class: 'pill' }, jp(x.jp), h('small', {}, x.fr))))) : null,
    h('a', { class: 'link', href: `#cours/${e.lesson.key}` }, lessonName(e.lesson.lesson) || mixed(e.lesson.lesson.title)));
}
