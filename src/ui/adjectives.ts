import type { AppStore } from '../storage/store';
import { ADJ_FORMS, adjForms, adjective, type AdjForm } from '../domain/adjectives';
import { taught, type Entry } from '../domain/library';
import type { VocabItem } from '../domain/pack';
import { assembled, button, fold, h, heading, jp, mixed, segments, tiles, type Child, type Screen } from './dom';
import { demoPlace, demoStill } from './entry';
import { sceneView } from './scene';

type Adj = Entry<VocabItem>;
/** Ce que l'on fait avec un adjectif, montré par une animation. */
const SHOWS = [['comparer', 'Comparer'], ['devenir', 'Devenir'], ['air', 'Avoir l’air']] as const;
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
  if (!all.length) return h('main', { class: 'page aided' }, heading('Adjectifs'), h('p', { class: 'hint' }, 'Tes adjectifs apparaîtront ici dès qu’une leçon en contiendra.'));
  const scope = lib.lesson(path);
  const filters: { name: string; keep: (e: Adj) => boolean }[] = [
    ...(scope ? [{ name: scope.lesson.order ? `Leçon ${scope.lesson.order}` : scope.lesson.title, keep: (e: Adj) => e.lesson === scope }] : []),
    { name: 'Tous', keep: () => true }, { name: 'en い', keep: (e) => e.item.adj === 'i' }, { name: 'en な', keep: (e) => e.item.adj === 'na' },
  ];
  let active = 0;
  const body = h('div', { class: 'section' });
  const face = (e: Adj): HTMLElement => h('a', { href: link(e), 'data-key': e.key }, e.item.scene ? sceneView(e.item.scene) : null, jp(taught(e.item)), french(e.item));

  function draw(): void {
    // Un mot par carte, ou deux quand le contraire est connu. Les leçons récentes d'abord.
    const done = new Set<Adj>(), themes = new Map<string, Adj[][]>();
    const kept = lib.lessons.slice().reverse().flatMap((l) => all.filter((e) => e.lesson === l && filters[active]!.keep(e)));
    for (const e of kept) {
      if (done.has(e)) continue;
      const other = lib.opposite(e);
      const both = other && !done.has(other) ? [e, other] : [e];
      both.forEach((x) => done.add(x));
      const theme = e.item.theme ?? '';
      themes.set(theme, [...(themes.get(theme) ?? []), both]);
    }
    const duos = (list: Adj[][]): HTMLElement => h('ul', { class: 'duos' }, ...list.map((both) => h('li', { class: `duo ${both.length === 1 ? 'solo' : ''}`.trim() }, ...both.map(face))));
    // Les thèmes fournis d'abord, le premier ouvert ; ceux d'une seule leçon le sont tous.
    const big = (list: Adj[][]): number => Number(list.length > 2);
    // Fermé, un thème montre ses deux premiers dessins.
    const cover = (name: string, list: Adj[][]): HTMLElement => h('span', { class: 'themed' }, h('strong', {}, mixed(name || 'Adjectifs')), h('span', { class: 'strip duet', 'aria-hidden': 'true' }, ...list.flat().filter((e) => e.item.scene).slice(0, 2).map((e) => sceneView(e.item.scene!))));
    body.replaceChildren(tiles(...[...themes].sort((a, b) => big(b[1]) - big(a[1])).map(([name, list], i) => fold(`${filters[active]!.name}-${name}`, cover(name, list), String(list.flat().length), () => [duos(list)], !i || (!!scope && !active)))));
  }
  draw();
  return h('main', { class: 'page aided' }, heading('Adjectifs', h('span', { class: 'count' }, String(all.length))), segments('Filtrer', filters.map((f) => f.name), filters[0]!.name, (n) => { active = filters.findIndex((f) => f.name === n); draw(); }), body,
    h('h2', {}, 'Dans une phrase'), h('div', { class: 'three' }, tiles(...SHOWS.map(([id, name]) => fold(`montre-${id}`, h('span', { class: 'staged' }, demoStill(id), h('strong', {}, name)), null, () => demoPlace(lib, id))))),
    h('a', { class: 'btn primary', href: '#exercices/theme/adjectifs' }, 'S’exercer'));
}

function sheet(store: AppStore, e: Adj): HTMLElement {
  const v = e.item, other = store.library.opposite(e);
  let form: AdjForm = 'desu';
  const result = h('div', { class: 'section center', 'aria-live': 'polite' });
  const grid = h('div', { class: 'forms' });
  function draw(): void {
    const c = adjective(v.jp, v.adj!, form);
    result.replaceChildren(assembled(c.stem, c.ending, 'large'), h('p', { class: 'rule' }, mixed(c.rule)));
    grid.replaceChildren(...adjForms(v.jp, v.adj!).map((f) => {
      const x = adjective(v.jp, v.adj!, f);
      const b = button('form', () => { form = f; draw(); }, h('span', { class: 'word' }, jp(x.stem, 'stem'), jp(x.ending, 'ending')), h('small', {}, ADJ_FORMS[f].label));
      b.dataset['form'] = f; b.setAttribute('aria-pressed', String(f === form));
      return b;
    }));
  }
  draw();
  return h('main', { class: 'page aided' }, h('section', { class: 'card hero' }, v.scene ? sceneView(v.scene) : null, h('h1', {}, jp(taught(v))), h('p', { class: 'meaning' }, h('strong', {}, v.fr), h('br'), h('span', { class: 'hint' }, mixed(`adjectif en ${v.adj === 'i' ? 'い' : 'な'}`))),
      v.note ? h('p', { class: 'note' }, mixed(v.note)) : null),
    h('section', { class: 'card' }, h('h2', {}, 'Ses formes'), result, grid),
    other ? h('section', { class: 'section' }, h('h2', {}, 'Le contraire'), h('a', { class: 'card opposite', href: link(other) }, other.item.scene ? sceneView(other.item.scene) : null, h('span', {}, jp(taught(other.item)), french(other.item)))) : null,
    h('a', { class: 'link', href: `#cours/${e.lesson.key}` }, mixed(e.lesson.lesson.title)));
}
