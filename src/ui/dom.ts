import { parseRuby, toSurface } from '../domain/japanese';

/** Version d'essai en une page, sans téléchargement ni mode hors ligne. */
export const PREVIEW = import.meta.env.MODE === 'apercu';

export interface Screen { el: HTMLElement }
export type Child = Node | string | null | undefined | false;
type Props = Record<string, string | boolean | ((e: Event) => void) | undefined>;

/** Fabrique un élément. Le texte passe toujours par des nœuds texte, jamais par du HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (typeof v === 'function') el.addEventListener(k, v);
    else if (v === true) el.setAttribute(k, '');
    else if (typeof v === 'string') el.setAttribute(k, v);
  }
  el.append(...children.filter((c): c is Node | string => !!c));
  return el;
}

/** Texte japonais avec furigana ; `lang` évite les variantes chinoises des kanji. */
export function jp(text: string, className = ''): HTMLElement {
  const el = h('span', { lang: 'ja', class: `jp ${className}`.trim() });
  for (const p of parseRuby(text)) el.append(p.ruby ? h('ruby', {}, p.text, h('rt', {}, p.ruby)) : p.text);
  return el;
}

const JAPANESE = /([〜\u3000-\u30ff\u3400-\u9fff\uff00-\uffef][〜[\]\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]*)/;
/** Espaces insécables du français : jamais de « : » ou de « » » seul en début de ligne. */
const french = (s: string): string => s.replace(/ (?=[:;?!»])/g, '\u00a0').replace(/« /g, '«\u00a0');
/** Phrase française qui contient des morceaux de japonais. */
export function mixed(text: string): DocumentFragment {
  const f = document.createDocumentFragment();
  text.split(JAPANESE).forEach((part, i) => { if (part) f.append(i % 2 ? jp(part) : french(part)); });
  return f;
}

/** Choix dont le texte peut être japonais ou français. */
export const label = (text: string): DocumentFragment => mixed(text || '(rien)');
export const plain = toSurface;

export const button = (cls: string, onClick: () => void, ...children: Child[]): HTMLButtonElement =>
  h('button', { type: 'button', class: cls, click: () => onClick() }, ...children);

const ICONS = {
  cours: 'M4 5.5c3-1 5.5-.6 8 1.2 2.5-1.8 5-2.2 8-1.2V18c-3-1-5.5-.6-8 1.2C9.5 17.4 7 17 4 18zM12 6.7v12.5',
  verbes: 'M3.5 10a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2zM15 12h6M18 9v6',
  adjectifs: 'M3.5 9.5a6 6 0 1 0 12 0a6 6 0 1 0-12 0M14.5 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0M5 19.500l3.500-1.500',
  compter: 'M6 5v14M10 5v14M14 5v14M18 5v14M3.5 15.5l17-7',
  exercices: 'M5 19l1-4L16.5 4.5l3 3L9 18z',
  cartes: 'M6.500 7h7A2.500 2.500 0 0 1 16 9.500v8a2.500 2.500 0 0 1-2.500 2.500h-7A2.500 2.500 0 0 1 4 17.500v-8A2.500 2.500 0 0 1 6.500 7zM8 4h9.500A2.500 2.500 0 0 1 20 6.500V16',
  reglages: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  search: 'M4.500 11a6.500 6.500 0 1 0 13 0a6.500 6.500 0 1 0-13 0M16 16l4 4',
  back: 'M14.500 5.500L8 12l6.500 6.500',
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
export const heading = (title: string, side?: Child): HTMLElement => h('header', { class: 'heading' }, h('h1', {}, title), side);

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
