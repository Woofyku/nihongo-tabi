import { parseRuby, toSurface } from '../domain/japanese';
import type { Tone } from '../domain/library';

/** Version d'essai en une page, sans téléchargement ni mode hors ligne. */
export const PREVIEW = import.meta.env.MODE === 'apercu';
/** Les leçons sont livrées avec le site : une nouvelle version les met à jour, sans toucher à la progression. */
export const BUNDLED = PREVIEW || import.meta.env.MODE === 'serveur';

/** `back` : adresse et nom de l'écran précédent, quand ce n'est pas simplement l'onglet. */
export interface Screen { el: HTMLElement; back?: [href: string, name: Child]; /** Ce qu'il faut montrer d'abord, au lieu du haut de la page. */ focus?: HTMLElement | null; /** La couleur du lieu : elle teinte le haut de l'écran et tout ce qui suit. */ tone?: Tone }
export type Child = Node | string | null | undefined | false;
type Props = Record<string, string | boolean | ((e: Event) => void) | undefined>;

/** Espaces insécables du français : jamais de « : », de « ? » ou de « » » seul en début de ligne. */
const french = (s: string): string => s.replace(/ (?=[:;?!»])/g, '\u00a0').replace(/« /g, '«\u00a0');
/** Fabrique un élément. Le texte passe toujours par des nœuds texte, jamais par du HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (typeof v === 'function') el.addEventListener(k, v);
    else if (v === true) el.setAttribute(k, '');
    else if (typeof v === 'string') el.setAttribute(k, v);
  }
  el.append(...children.filter((c): c is Node | string => !!c).map((c) => (typeof c === 'string' ? french(c) : c)));
  return el;
}

/** Dit si un mot se lit sans aide. Rien n'est connu tant que la page n'a pas donné ses leçons. */
let reads: (text: string, ruby: string) => boolean = () => false;
export const setReader = (f: typeof reads): void => { reads = f; };
/**
 * Toucher un mot sans furigana montre sa lecture ; le toucher encore la cache.
 * Un bouton agit aussi, un lien garde son rôle : seul un but de leçon montre d'abord la lecture.
 */
export function readOnTouch(root: HTMLElement): void {
  const under = (e: MouseEvent, line: Element | null): HTMLElement | undefined => [...line?.querySelectorAll('ruby') ?? []].find((r) => {
    const b = r.getBoundingClientRect(); // un kanji est étroit : le doigt a droit à quelques pixels de plus
    return e.clientX > b.left - 6 && e.clientX < b.right + 6 && e.clientY > b.top - 8 && e.clientY < b.bottom + 8;
  });
  root.addEventListener('click', (e) => {
    const target = e.target as Element, link = target.closest('a'), ruby = target.closest('ruby') ?? (link ? null : under(e, target.closest('.jp')));
    if (!ruby || (link && !ruby.closest('.goals'))) return;
    const hidden = getComputedStyle(ruby.querySelector('rt')!).display === 'none';
    if (link && hidden) { e.preventDefault(); e.stopPropagation(); }
    if (hidden || !link) ruby.classList.toggle('shown', hidden);
  }, true);
}
/** Texte japonais avec furigana, ceux des kanji connus à part ; `lang` évite les variantes chinoises des kanji. */
export function jp(text: string, className = ''): HTMLElement {
  const el = h('span', { lang: 'ja', class: `jp ${className}`.trim() });
  for (const p of parseRuby(text)) el.append(p.ruby ? h('ruby', { class: reads(p.text, p.ruby) && 'known' }, p.text, h('rt', {}, p.ruby)) : p.text);
  return el;
}

/** Phrase modèle, avec le mot important surligné. */
export function marked(text: string, key?: string): HTMLElement {
  const at = key ? text.indexOf(key) : -1, el = jp(at < 0 ? text : text.slice(0, at), 'model');
  if (key && at >= 0) el.append(h('mark', {}, ...jp(key).childNodes), ...jp(text.slice(at + key.length)).childNodes);
  return el;
}

const JAPANESE = /([〜\u3000-\u30ff\u3400-\u9fff\uff00-\uffef][〜[\]\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]*)/;
/** Une terminaison citée, 〜つ, ne se coupe pas après son 〜. */
const tight = (part: string): string => (part.startsWith('〜') && toSurface(part).length < 6 ? 'tight' : '');
/** Phrase française qui contient des morceaux de japonais. */
export function mixed(text: string): DocumentFragment {
  const f = document.createDocumentFragment();
  text.split(JAPANESE).forEach((part, i) => { if (part) f.append(i % 2 ? jp(part, tight(part)) : french(part)); });
  return f;
}

/** Choix dont le texte peut être japonais ou français. */
export const label = (text: string): DocumentFragment => mixed(text || '(rien)');
export const plain = toSurface;

export const button = (cls: string, onClick: () => void, ...children: Child[]): HTMLButtonElement =>
  h('button', { type: 'button', class: cls, click: () => onClick() }, ...children);

const ICONS = {
  cours: 'M4 5.5c3-1 5.5-.6 8 1.2 2.5-1.8 5-2.2 8-1.2V18c-3-1-5.5-.6-8 1.2C9.5 17.4 7 17 4 18zM12 6.7v12.5',
  reperes: 'M5.500 4h3A1.500 1.500 0 0 1 10 5.500v3A1.500 1.500 0 0 1 8.500 10h-3A1.500 1.500 0 0 1 4 8.500v-3A1.500 1.500 0 0 1 5.500 4zM15.500 4h3A1.500 1.500 0 0 1 20 5.500v3a1.500 1.500 0 0 1-1.500 1.500h-3A1.500 1.500 0 0 1 14 8.500v-3A1.500 1.500 0 0 1 15.500 4zM5.500 14h3a1.500 1.500 0 0 1 1.500 1.500v3A1.500 1.500 0 0 1 8.500 20h-3A1.500 1.500 0 0 1 4 18.500v-3A1.500 1.500 0 0 1 5.500 14zM15.500 14h3a1.500 1.500 0 0 1 1.500 1.500v3a1.500 1.500 0 0 1-1.500 1.500h-3a1.500 1.500 0 0 1-1.500-1.500v-3a1.500 1.500 0 0 1 1.500-1.500z',
  exercices: 'M5 19l1-4L16.5 4.5l3 3L9 18z',
  reglages: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  search: 'M4.500 11a6.500 6.500 0 1 0 13 0a6.500 6.500 0 1 0-13 0M16 16l4 4',
  back: 'M14.500 5.500L8 12l6.500 6.500',
  say: 'M4 9.500h3.500L12 5.500v13l-4.500-4H4zM15.500 9a4.200 4.200 0 0 1 0 6M18.200 6.300a8 8 0 0 1 0 11.400',
} as const;
export type IconName = keyof typeof ICONS;

export type Shape = [tag: 'path' | 'ellipse' | 'circle' | 'text', attrs: Record<string, string>, text?: string];
export function svg(cls: string, viewBox: string, shapes: Shape[]): SVGSVGElement {
  const make = (tag: string, attrs: Record<string, string>): SVGElement => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  };
  const root = make('svg', { class: cls, viewBox, 'aria-hidden': 'true' }) as SVGSVGElement;
  root.append(...shapes.map(([tag, attrs, text]) => { const el = make(tag, attrs); if (text) el.textContent = text; return el; }));
  return root;
}
export const icon = (name: IconName): SVGSVGElement => svg('icon', '0 0 24 24', [['path', { d: ICONS[name] }]]);

/** Titre d'un écran, avec une information à droite si besoin. */
export const heading = (title: Child, side?: Child): HTMLElement => h('header', { class: 'heading' }, h('div', {}, h('h1', {}, title)), side);

/** Rubriques ouvertes, pour les retrouver telles quelles en revenant d'une fiche. */
const opened = new Set<string>();
/** Oublie les rubriques ouvertes ailleurs que sous cette adresse. */
export const forget = (hash: string): void => { for (const k of opened) if (!k.startsWith(`${hash}|`)) opened.delete(k); };

/** Retient si une rubrique est ouverte, et prépare son contenu à la première ouverture. */
export function remember<T extends HTMLDetailsElement>(box: T, name: string, build: () => void, open = false): T {
  const key = `${location.hash}|${name}`;
  let built = false;
  const once = (): void => { if (!built) { built = true; build(); } };
  box.addEventListener('toggle', () => { if (box.open) { once(); opened.add(key); } else opened.delete(key); });
  if (open || opened.has(key)) { once(); box.open = true; }
  return box;
}
/** Une ligne à déplier. Son contenu n'est fabriqué qu'à l'ouverture. */
export function fold(name: string, title: Child, side: string | null, content: () => Child[], open = false): HTMLDetailsElement {
  const box = h('details', { class: 'fold', 'data-fold': name }, h('summary', {}, h('span', { class: 'fold-title' }, title), side ? h('span', { class: 'hint' }, side) : null));
  return remember(box, name, () => box.append(h('div', { class: 'fold-body' }, ...content())), open);
}
/** Une ligne qui mène ailleurs, à ranger parmi les rubriques. */
export const goTo = (href: string, title: Child, side?: string): HTMLElement => h('a', { class: 'fold go', href }, h('span', { class: 'fold-title' }, title), h('span', { class: 'hint' }, side));
/** Des lignes dans une seule carte. */
export const rows = (...items: Child[]): HTMLElement => h('div', { class: 'card rows' }, ...items);

/** Des tuiles, deux par ligne. Celle que l'on ouvre prend toute la largeur. */
export const tiles = (...items: Child[]): HTMLElement => h('div', { class: 'tiles' }, ...items);

/** Le nom d'une tuile fermée, puis un exemple de ce qu'elle contient. */
export const named = (name: string, bit: string): HTMLElement => h('span', { class: 'themed' }, h('strong', {}, name), h('span', { class: 'first aided', 'aria-hidden': 'true' }, jp(bit)));

/** « Forme : sens » sur deux lignes, le japonais d'abord. */
export function twoLines(title: string): HTMLElement {
  const [first, ...rest] = title.split(' : ');
  return h('span', { class: /^(?:[A-Z] )?[〜ぁ-ヿ一-鿿]/.test(first!) ? 'two-lines ja' : 'two-lines' }, h('strong', {}, mixed(first!)), rest.length ? h('small', {}, mixed(rest.join(' : '))) : null);
}

/** Choix exclusif entre quelques vues d'un même écran. */
export function segments(label: string, names: readonly string[], active: string, pick: (name: string) => void, extra?: (name: string) => Child): HTMLElement {
  const box = h('div', { class: 'segments', role: 'group', 'aria-label': label });
  const buttons = names.map((n) => { const b = button('', () => { mark(n); pick(n); }, h('span', {}, mixed(n)), extra?.(n)); return b; });
  const mark = (name: string): void => buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(names[i] === name)));
  mark(active); box.append(...buttons);
  return box;
}

/** Le bloc « base + terminaison », en deux tuiles. */
export const assembled = (stem: string, ending: string, cls = ''): HTMLElement =>
  h('div', { class: `pair ${cls}`.trim() }, stem && jp(stem, 'stem'), jp(ending, 'ending'));

export function confirmDialog(message: string, yes: string): Promise<boolean> {
  return new Promise((ok) => {
    const d = h('dialog', { class: 'confirm' }, h('p', {}, message), h('div', { class: 'row' },
      button('btn ghost', () => d.close('no'), 'Annuler'), button('btn danger', () => d.close('yes'), yes)));
    d.addEventListener('close', () => { ok(d.returnValue === 'yes'); d.remove(); });
    document.body.append(d); d.showModal();
  });
}

let timer = 0;
export function toast(message: string, bad = false): void {
  const el = document.getElementById('toast')!;
  el.textContent = message; el.className = bad ? 'show bad' : 'show';
  clearTimeout(timer); timer = window.setTimeout(() => { el.className = ''; }, 5000);
}

/** « 24 décembre », « 1er janvier ». */
export const dayName = (d: Date): string => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }).replace(/^1 /, '1er ');
