import type { AppStore } from '../storage/store';
import { toKana } from '../domain/japanese';
import type { ScaleItem } from '../domain/pack';
import { spoken, toRomaji } from '../domain/romaji';
import { button, h, heading, icon, jp, mixed, type Screen } from './dom';

/** Une échelle, de la marche la plus forte à la plus faible. Toucher une marche montre la phrase entière. */
export function scaleView(s: ScaleItem, romaji: boolean): HTMLElement {
  const panel = h('div', { class: 'spoken', 'aria-live': 'polite' });
  const steps = s.rows.map((r, i) => {
    const no = /(ません|ない|ないです)。?$/.test(toKana(r.end));
    const size = Math.round(((s.rows.length - 1 - i) / (s.rows.length - 1)) * 10);
    const b = button(`step ${no ? 'no' : ''}`.trim(), () => show(i), r.word ? jp(r.word) : h('span', { class: 'bare' }, 'sans mot'), h('span', { class: `bar size-${size}` }));
    b.setAttribute('aria-label', r.word ?? `sans mot : ${r.fr}`);
    return b;
  });
  function show(i: number): void {
    const r = s.rows[i]!;
    steps.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    panel.replaceChildren(h('p', { class: 'say' }, jp(s.start), ' ', ...(r.word ? [jp(r.word, 'ending'), ' '] : []), jp(r.end)),
      ...(romaji ? [h('small', {}, toRomaji(spoken(toKana([s.start, r.word, r.end].filter(Boolean).join(' ')))))] : []), h('p', { class: 'fr' }, r.fr));
  }
  show(0);
  return h('article', { class: 'card scale' }, h('h3', {}, mixed(s.title), s.jp ? ' ' : null, s.jp ? jp(s.jp) : null), h('div', { class: 'steps', role: 'group', 'aria-label': s.title }, ...steps), panel, s.note ? h('p', { class: 'note' }, mixed(s.note)) : null);
}

/** `#nuances` : toutes les échelles des leçons, les plus récentes d'abord. */
export function nuancesScreen(store: AppStore): Screen {
  const all = store.library.lessons.flatMap((l) => l.lesson.scales ?? []).reverse();
  return { el: h('main', { class: 'page' }, h('a', { class: 'back-link', href: '#cours' }, icon('back'), 'Mes cours'), heading('Nuances'),
    h('p', { class: 'hint' }, all.length ? 'Du plus fort au plus faible. Touche une marche pour voir la phrase.' : 'Les échelles de nuance apparaîtront ici dès qu’une leçon en contiendra.'),
    ...all.map((s) => scaleView(s, store.save.settings.romaji)), all.length > 0 && h('a', { class: 'btn primary', href: '#exercices' }, 'Passer aux exercices')) };
}
