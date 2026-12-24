import type { AppStore } from '../storage/store';
import { changesSound } from '../domain/counters';
import { spoken, toRomaji } from '../domain/romaji';
import { toKana } from '../domain/japanese';
import { button, h, heading, jp, mixed, type Screen } from './dom';

/** Tous les classificateurs des leçons. `#compter/<lot>/<leçon>/<id>` en ouvre un. */
export function countersScreen(store: AppStore): Screen {
  const all = store.library.counters;
  if (!all.length) return { el: h('main', { class: 'page' }, heading('Classificateurs'), h('p', { class: 'hint' }, 'Les mots pour compter apparaîtront ici dès qu’une leçon en contiendra.')) };
  let key = `counter:${location.hash.slice(1).split('/').slice(1).join('/')}`;
  if (!store.library.get(key)) key = all[0]!.key;
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Classificateur' });
  const body = h('div', { class: 'section', 'aria-live': 'polite' });
  const romaji = store.save.settings.romaji;

  function draw(): void {
    chips.replaceChildren(...all.map((e) => {
      const b = button('chip', () => { key = e.key; draw(); }, jp(e.item.jp));
      b.setAttribute('aria-pressed', String(e.key === key));
      return b;
    }));
    const { item: c, lesson } = all.find((e) => e.key === key)!;
    const odd = c.forms.some((f) => changesSound(c, f));
    body.replaceChildren(
      h('section', { class: 'card' }, h('h2', {}, jp(c.jp, 'big')), h('p', {}, h('strong', {}, c.fr)), c.note ? h('p', {}, mixed(c.note)) : null,
        h('div', { class: 'tally' }, ...c.forms.map((f) => h('div', { class: changesSound(c, f) ? 'odd' : '' }, h('strong', {}, f.n), h('span', {}, jp(f.jp), romaji && h('small', {}, h('br'), toRomaji(spoken(toKana(f.jp)))))))),
        odd ? h('p', { class: 'hint' }, h('span', { class: 'swatch' }), 'La prononciation change.') : null,
        c.ask ? h('p', {}, 'Combien ? ', jp(c.ask)) : null,
        ...(c.examples ?? []).map((x) => h('p', { class: 'example' }, jp(x.jp), h('span', {}, x.fr)))),
      h('a', { class: 'link', href: `#cours/${lesson.key}` }, mixed(lesson.lesson.title)));
  }
  draw();
  return { el: h('main', { class: 'page' }, heading('Classificateurs'), h('p', { class: 'hint' }, 'En japonais, on ajoute au nombre un petit mot qui dépend de ce que l’on compte.'), chips, body) };
}
