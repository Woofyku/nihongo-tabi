import { parseRuby, toSurface } from '../domain/japanese';

export interface Screen { el: HTMLElement }
type Child = Node | string | null | undefined | false;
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
/** Phrase française qui contient des morceaux de japonais. */
export function mixed(text: string): DocumentFragment {
  const f = document.createDocumentFragment();
  text.split(JAPANESE).forEach((part, i) => { if (part) f.append(i % 2 ? jp(part) : part); });
  return f;
}

/** Choix dont le texte peut être japonais ou français. */
export const label = (text: string): DocumentFragment => mixed(text || '(rien)');
export const plain = toSurface;

export const button = (cls: string, onClick: () => void, ...children: Child[]): HTMLButtonElement =>
  h('button', { type: 'button', class: cls, click: () => onClick() }, ...children);

/** Panneau de gare : l'en-tête de chaque écran. */
export function sign(ja: string, title: string, side?: Child): HTMLElement {
  return h('header', { class: 'sign' }, h('div', { class: 'sign-name' }, jp(ja), h('h1', {}, title)), h('div', { class: 'sign-band' }, h('i')), side && h('div', { class: 'sign-side' }, side));
}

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
