import { GARMENTS, WEAR, WEAR_IDS, describe, garment, gestures, putOn, removing, takeOff, told, wearing, type Garment, type GarmentId, type WearId } from '../domain/clothes';
import { conjugate } from '../domain/conjugation';
import type { Dresser } from '../figure/dresser';
import type { Camera } from '../figure/shape';
import { button, h, heading, jp, mixed, svg, type Child, type Screen } from './dom';
import { keepShot } from './photo';
import { sayButton } from './voice';

/** La tenue reste sur le personnage le temps de la visite. */
let worn: GarmentId[] = [], last: GarmentId | null = null, verb: WearId = 'kiru';
/** Autour du corps, de haut en bas : à gauche, puis à droite. */
const LEFT: WearId[] = ['kaburu', 'kiru', 'motsu'], RIGHT: WearId[] = ['kakeru', 'tsukeru', 'haku'];

/** Un personnage à habiller. Les six verbes sont autour du corps, là où ils s'utilisent : « mettre » change selon l'endroit. Il se joue dans Les habits et dans la règle du cours. */
export function fitting(): HTMLElement[] {
  const canvas = h('canvas', { role: 'img', 'aria-label': 'Personnage en 3D à habiller. Glisse pour le faire tourner.' }), leads = svg('leads', '0 0 1 1', []);
  const spots = new Map(WEAR_IDS.map((w) => [w, button('spot', () => { verb = w; last = null; dresser?.look(w); draw(); }, jp(conjugate(WEAR[w], 'masu').jp, 'aided'), h('small', {}, WEAR[w].spot))]));
  const side = (list: WearId[], name = ''): HTMLElement => h('div', { class: `spots ${name}` }, ...list.map((w) => spots.get(w)!));
  const figure = h('div', { class: 'dresser' }, canvas, leads, h('div', { role: 'group', 'aria-label': 'Où va le vêtement', class: 'around' }, side(LEFT), side(RIGHT, 'right')));
  const now = h('div', { class: 'worn-now', 'aria-live': 'polite' }), rack = h('div', { class: 'rack', role: 'group', 'aria-label': 'Vêtements' }), more = h('div', { class: 'section' });
  let dresser: Dresser | null = null, seen: Camera | null = null, spotIn: typeof import('../figure/dresser').spotIn | null = null;

  function toggle(id: GarmentId): void {
    worn = worn.includes(id) ? takeOff(worn, id) : putOn(worn, id);
    last = id; void dresser?.wear(worn); dresser?.look(id, garment(id).wear); draw();
  }
  /** Relie le verbe choisi à son endroit ; de loin, tous les verbes. */
  function trace(c: Camera | null): void {
    seen = c;
    if (!c || !spotIn) return;
    const area = figure.getBoundingClientRect(), far = c.height > 2.1;
    leads.setAttribute('viewBox', `0 0 ${area.width} ${area.height}`);
    leads.replaceChildren(...svg('', '0 0 1 1', WEAR_IDS.flatMap((w) => {
      const at = far || w === verb ? spotIn!(c, w, w === verb ? last : null) : null, r = spots.get(w)!.getBoundingClientRect(), on = w === verb ? 'on' : '';
      if (!at) return [];
      const x = (at[0] * area.width).toFixed(1), y = (at[1] * area.height).toFixed(1), from = LEFT.includes(w) ? r.right - area.left : r.left - area.left;
      return [['path', { class: on, d: `M${from.toFixed(1)} ${Math.min(Math.max(+y, r.top - area.top + 14), r.bottom - area.top - 14).toFixed(1)}L${x} ${y}` }], ['circle', { class: on, cx: x, cy: y, r: '3.5' }]] as Parameters<typeof svg>[2];
    })).children);
  }
  function hanger(g: Garment): HTMLElement {
    const spot = h('span', { class: 'photo' }), b = button('hanger', () => toggle(g.id), spot, jp(g.jp, 'aided'), h('span', { class: 'sr' }, `, ${g.fr}`));
    b.setAttribute('aria-pressed', String(worn.includes(g.id)));
    const ready = keepShot(g.id, null);
    if (ready) spot.append(ready);
    else void dresser?.photo(g.id).then((shot) => { const mine = keepShot(g.id, shot); if (mine) spot.replaceChildren(mine); });
    return b;
  }
  function draw(): void {
    for (const [w, b] of spots) b.setAttribute('aria-pressed', String(w === verb));
    trace(seen);
    const mine = GARMENTS.filter((g) => g.wear === verb), g = last && garment(last), on = !!g && worn.includes(g.id);
    rack.replaceChildren(...mine.map(hanger));
    const spoken = (text: string, ...extra: Child[]): HTMLElement => h('div', { class: 'spoken-line' }, h('p', {}, jp(text), ...extra), sayButton(text));
    now.replaceChildren(g ? spoken(on ? wearing(g, 'masu') : removing(g), h('small', {}, told(g, on))) : h('p', { class: 'hint' }, 'Touche un vêtement pour l’essayer.'));
    more.replaceChildren(...(g ? [h('section', { class: 'card gestures' }, h('h2', {}, jp(g.jp, 'aided'), `, ${g.fr}`),
      ...[wearing(g, 'masu'), wearing(g, 'teimasu').replace(/います$/, ' います'), removing(g)].map((text, i) => h('div', {}, h('small', {}, gestures(g)[i]!), spoken(text))), ...(g.note ? [h('p', { class: 'note' }, mixed(g.note))] : []))] : []),
      ...(worn.length > 1 ? [h('section', { class: 'card outfit' }, h('small', {}, 'La tenue en une phrase'), spoken(describe(worn)))] : []),
      h('div', { class: 'pair-buttons' }, ...(dresser ? [button('btn', () => dresser!.turn(), 'Tourner')] : []), ...(worn.length ? [button('btn', () => { worn = []; last = null; void dresser?.wear(worn); dresser?.look(); draw(); }, 'Tout enlever')] : [])));
  }
  draw();
  import('../figure/dresser').then((m) => { spotIn = m.spotIn; return m.createDresser(canvas, trace); }).catch(() => null).then((d) => {
    dresser = d; figure.classList.add(d ? 'ready' : 'flat'); void d?.wear(worn); draw();
  });
  return [h('div', { class: 'fitting' }, figure, now, rack), more];
}
/** `#habits`. */
export const clothesScreen = (): Screen => ({ el: h('main', { class: 'page' }, heading('Les habits'), ...fitting(), h('a', { class: 'btn primary', href: '#exercices/notion/habits' }, 'M’exercer')) });
