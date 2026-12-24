import type { AppStore } from '../storage/store';
import { ADJ_FORMS, ADJ_FORM_IDS, adjective, type AdjForm } from '../domain/adjectives';
import { taught, type Entry } from '../domain/library';
import { toKana } from '../domain/japanese';
import type { VocabItem } from '../domain/pack';
import { spoken, toRomaji } from '../domain/romaji';
import { assembled, button, h, heading, icon, jp, mixed, type Child, type Screen } from './dom';
import { sceneView } from './scene';

type Adj = Entry<VocabItem>;
const link = (e: Adj): string => `#adjectifs/${e.key.slice('vocab:'.length)}`;
const french = (v: VocabItem): Child => h('small', {}, v.fr);

/** `#adjectifs` : la galerie. `#adjectifs/<lot>/<leçon>` : ceux d'une leçon. `…/<mot>` : un adjectif et ses formes. */
export function adjectivesScreen(store: AppStore): Screen {
  const path = location.hash.slice(1).split('/').slice(1).join('/');
  const one = store.library.get(`vocab:${path}`) as Adj | undefined;
  return { el: one?.item.adj ? sheet(store, one) : gallery(store, path) };
}

function gallery(store: AppStore, path: string): HTMLElement {
  const lib = store.library;
  const all = lib.adjectives();
  if (!all.length) return h('main', { class: 'page' }, heading('Adjectifs'), h('p', { class: 'hint' }, 'Tes adjectifs apparaîtront ici dès qu’une leçon en contiendra.'));
  const scope = lib.lesson(path);
  const filters: { name: string; keep: (e: Adj) => boolean }[] = [
    ...(scope ? [{ name: scope.lesson.order ? `Leçon ${scope.lesson.order}` : scope.lesson.title, keep: (e: Adj) => e.lesson === scope }] : []),
    { name: 'Tous', keep: () => true }, { name: 'en い', keep: (e) => e.item.adj === 'i' }, { name: 'en な', keep: (e) => e.item.adj === 'na' },
  ];
  let active = 0;
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Filtrer' });
  const body = h('div', { class: 'section' });
  const face = (e: Adj): HTMLElement => h('a', { href: link(e), 'data-key': e.key }, e.item.scene ? sceneView(e.item.scene) : null, jp(taught(e.item)), french(e.item));

  function draw(): void {
    chips.replaceChildren(...filters.map((f, i) => { const b = button('chip', () => { active = i; draw(); }, h('span', {}, mixed(f.name))); b.setAttribute('aria-pressed', String(i === active)); return b; }));
    // Un mot par carte, ou deux quand le contraire est connu. Les leçons récentes d'abord.
    const done = new Set<Adj>(), themes = new Map<string, HTMLElement[]>();
    const kept = lib.lessons.slice().reverse().flatMap((l) => all.filter((e) => e.lesson === l && filters[active]!.keep(e)));
    for (const e of kept) {
      if (done.has(e)) continue;
      const other = lib.opposite(e);
      const both = other && !done.has(other) ? [e, other] : [e];
      both.forEach((x) => done.add(x));
      const theme = e.item.theme ?? '';
      themes.set(theme, [...(themes.get(theme) ?? []), h('li', { class: `card duo ${both.length === 1 ? 'solo' : ''}`.trim() }, ...both.map(face))]);
    }
    body.replaceChildren(...[...themes].map(([name, cards]) => h('section', { class: 'section' }, name ? h('h2', {}, mixed(name)) : null, h('ul', { class: 'duos' }, ...cards))));
  }
  draw();
  return h('main', { class: 'page' }, heading('Adjectifs', h('span', { class: 'count' }, String(all.length))), h('p', { class: 'hint' }, 'Rangés avec leur contraire. Touche un dessin pour voir ses formes.'), chips, body);
}

function sheet(store: AppStore, e: Adj): HTMLElement {
  const v = e.item, romaji = store.save.settings.romaji, other = store.library.opposite(e);
  let form: AdjForm = 'desu';
  const sound = (text: string): string => toRomaji(spoken(toKana(text.replace(' 〜', ''))));
  const result = h('div', { class: 'section center', 'aria-live': 'polite' });
  const grid = h('div', { class: 'forms' });
  function draw(): void {
    const c = adjective(v.jp, v.adj!, form);
    result.replaceChildren(assembled(c.stem, c.ending, 'large'), romaji ? h('p', { class: 'hint' }, sound(c.jp)) : '', h('p', { class: 'rule' }, mixed(c.rule)));
    grid.replaceChildren(...ADJ_FORM_IDS.map((f) => {
      const x = adjective(v.jp, v.adj!, f);
      const b = button('form', () => { form = f; draw(); }, h('span', { class: 'word' }, jp(x.stem, 'stem'), jp(x.ending, 'ending')), h('small', {}, ADJ_FORMS[f].label));
      b.dataset['form'] = f; b.setAttribute('aria-pressed', String(f === form));
      return b;
    }));
  }
  draw();
  return h('main', { class: 'page' }, h('a', { class: 'back-link', href: '#adjectifs' }, icon('back'), 'Adjectifs'),
    h('section', { class: 'card hero' }, v.scene ? sceneView(v.scene) : null, h('h1', {}, jp(taught(v))), h('p', { class: 'meaning' }, h('strong', {}, v.fr), h('br'), h('span', { class: 'hint' }, mixed(`adjectif en ${v.adj === 'i' ? 'い' : 'な'}`))),
      romaji ? h('p', { class: 'hint' }, sound(v.jp)) : null, v.note ? h('p', { class: 'note' }, mixed(v.note)) : null),
    h('section', { class: 'card' }, h('h2', {}, 'Ses formes'), result, grid),
    other ? h('section', { class: 'section' }, h('h2', {}, 'Le contraire'), h('a', { class: 'card opposite', href: link(other) }, other.item.scene ? sceneView(other.item.scene) : null, h('span', {}, jp(taught(other.item)), french(other.item)))) : null,
    h('a', { class: 'link', href: `#cours/${e.lesson.key}` }, mixed(e.lesson.lesson.title)));
}
