import { toKana } from '../domain/japanese';
import type { Line } from '../domain/demos';
import { button, h, jp, mixed, svg, type Child, type Shape } from './dom';
import { sayButton } from './voice';

/** Le mouvement des animations : une scène de 200 sur 112, sol vers y = 94, et des éléments posés sur leur pied. */
export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
const at = (x: number, y: number, k: number): string => `translate(${x}px, ${y}px) scale(${k})`;

export interface Actor {
  el: SVGGElement;
  /** Glisse vers un point. */ to(x: number, y: number, k?: number): Actor;
  /** Y va en sautant. */ hop(x: number, y: number, k?: number): void;
  /** Refait le trajet depuis le début. */ travel(from: [number, number], to: [number, number], ms: number, up?: number): void;
  show(on: boolean): Actor;
}
/** Des dessins réunis en un seul élément, que l'on déplace d'un bloc. `parts` : des éléments à l'intérieur. */
export function actor(shapes: Shape[], x = 0, y = 0, k = 1, ...parts: Actor[]): Actor {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'g'), now = { x, y, k };
  el.classList.add('mv'); el.append(...svg('', '0 0 1 1', shapes).children, ...parts.map((p) => p.el));
  const place = (nx: number, ny: number, nk: number): void => { Object.assign(now, { x: nx, y: ny, k: nk }); el.style.transform = at(nx, ny, nk); };
  const arc = (a: [number, number, number], b: [number, number, number], ms: number, up: number): void => {
    if (calm() || !el.animate) return;
    const mid = at((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - up, (a[2] + b[2]) / 2);
    el.animate(up ? [{ transform: at(...a), easing: 'ease-out' }, { transform: mid, easing: 'ease-in' }, { transform: at(...b) }] : [{ transform: at(...a) }, { transform: at(...b) }], { duration: ms, easing: up ? 'linear' : 'ease-in-out' });
  };
  const me: Actor = {
    el, to: (nx, ny, nk = now.k) => { place(nx, ny, nk); return me; },
    hop: (nx, ny, nk = now.k) => { const old = { ...now }; place(nx, ny, nk); arc([old.x, old.y, old.k], [nx, ny, nk], 520, 16); },
    travel: (a, b, ms, up = 0) => { place(b[0], b[1], now.k); arc([...a, now.k], [...b, now.k], ms, up); },
    show: (on) => { el.style.opacity = on ? '1' : '0'; return me; },
  };
  return me.to(x, y, k);
}

export interface Stage { el: HTMLElement; add(...all: Actor[]): void }
export function stage(label: string, back: Shape[] = []): Stage {
  const root = svg('', '0 0 200 112', back);
  return { el: h('div', { class: 'demo-stage', role: 'img', 'aria-label': label }, root), add: (...all) => root.append(...all.map((a) => a.el)) };
}

/** La phrase sous la scène. Le morceau qui vient de changer est surligné. */
export function board(): { el: HTMLElement; say: (line: Line, more?: Child) => void } {
  const el = h('div', { class: 'demo-say', 'aria-live': 'polite' });
  let old: string[] | null = null;
  return { el, say: ({ parts, fr }, more) => {
    const text = h('p', { class: 'model use' });
    parts.forEach((p, i) => { if (p) text.append(old && old[i] !== p ? h('mark', {}, jp(p)) : jp(p), ' '); });
    old = parts;
    el.replaceChildren(h('div', {}, text, h('p', { class: 'fr' }, fr), more ? h('p', { class: 'hint' }, typeof more === 'string' ? mixed(more) : more) : null), sayButton(parts.filter(Boolean).join(' ')));
  } };
}

/** Choix exclusif, en pastilles. */
export function chips<T extends string>(label: string, all: readonly { id: T; name: string }[], first: T, pick: (id: T) => void): HTMLElement {
  const list = all.map(({ id, name }) => { const b = button('chip', () => { mark(id); pick(id); }, h('span', {}, mixed(name))); return [id, b] as const; });
  const mark = (id: T): void => list.forEach(([x, b]) => b.setAttribute('aria-pressed', String(x === id)));
  mark(first);
  return h('div', { class: 'chips', role: 'group', 'aria-label': label }, ...list.map(([, b]) => b));
}
/** Une réglette, que l'on fait glisser du doigt. */
export function slider(label: string, [min, max, value]: [number, number, number], move: (v: number) => void, name: Child = null, step = 1): { el: HTMLElement; set: (v: number) => void } {
  const input = h('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value), 'aria-label': label, input: () => move(Number(input.value)) });
  return { el: h('label', { class: 'slider' }, name ? h('span', {}, name) : null, input), set: (v) => { input.value = String(v); } };
}
/** Un texte dans la scène : les furigana n'y tiennent pas, on écrit donc en kana. */
export const inScene = (text: string): string => toKana(text);
