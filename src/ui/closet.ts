import { GARMENTS, WEAR, WEAR_IDS, describe, garment, gestures, putOn, removing, wearing, type GarmentId } from '../domain/clothes';
import { conjugate } from '../domain/conjugation';
import type { Dresser } from '../figure/dresser';
import { button, h, heading, jp, mixed, type Screen } from './dom';

/** La tenue reste sur le personnage le temps de la visite. */
let worn: GarmentId[] = [];
let last: GarmentId | null = null;

/** `#habits` : un personnage à habiller. L'armoire est rangée par verbe, car « mettre » change selon l'endroit. */
export function clothesScreen(): Screen {
  const canvas = h('canvas', { role: 'img', 'aria-label': 'Personnage en 3D à habiller. Glisse pour le faire tourner.' });
  const figure = h('div', { class: 'dresser' }, canvas), info = h('div', { class: 'worn-info', 'aria-live': 'polite' }), closet = h('section', { class: 'card closet' }), outfit = h('div', { class: 'section' });
  let dresser: Dresser | null = null;

  function toggle(id: GarmentId): void {
    worn = worn.includes(id) ? worn.filter((x) => x !== id) : putOn(worn, id);
    last = id; void dresser?.wear(worn); draw();
  }
  function draw(): void {
    closet.replaceChildren(...WEAR_IDS.map((w) => h('div', { role: 'group', 'aria-label': WEAR[w].where }, h('p', {}, jp(conjugate(WEAR[w], 'masu').jp), h('small', {}, WEAR[w].where)),
      h('div', { class: 'chips' }, ...GARMENTS.filter((g) => g.wear === w).map((g) => { const b = button('chip', () => toggle(g.id), jp(g.jp)); b.setAttribute('aria-pressed', String(worn.includes(g.id))); b.title = g.fr; return b; })))));
    const g = last && garment(last), line = (name: string, text: string): HTMLElement => h('p', {}, h('small', {}, name), jp(text));
    info.replaceChildren(...(g ? [h('p', { class: 'garment' }, jp(g.jp, 'big'), h('strong', {}, g.fr)), ...[wearing(g, 'masu'), wearing(g, 'teimasu').replace(/います$/, ' います'), removing(g)].map((text, i) => line(gestures(g)[i]!, text))]
      : [h('p', {}, 'Touche un vêtement pour l’essayer.'), h('p', { class: 'hint' }, 'Le verbe « mettre » change selon l’endroit où il va.')]));
    outfit.replaceChildren(...(g?.note ? [h('p', { class: 'note' }, mixed(g.note))] : []), ...(worn.length > 1 ? [h('section', { class: 'card outfit' }, h('small', {}, 'La tenue en une phrase'), jp(describe(worn)))] : []),
      h('div', { class: 'pair-buttons' }, ...(dresser ? [button('btn', () => dresser!.turn(), 'Tourner')] : []), ...(worn.length ? [button('btn', () => { worn = []; last = null; void dresser?.wear(worn); draw(); }, 'Tout enlever')] : [])));
  }
  draw();
  import('../figure/dresser').then((m) => m.createDresser(canvas)).catch(() => null).then((d) => {
    dresser = d; figure.classList.add(d ? 'ready' : 'flat'); void d?.wear(worn); draw();
  });
  return { el: h('main', { class: 'page' }, heading('Les habits'), h('section', { class: 'card fitting' }, figure, info), closet, outfit, h('a', { class: 'btn primary', href: '#exercices/notion/habits' }, 'M’exercer')) };
}
