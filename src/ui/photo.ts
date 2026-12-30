import type { GarmentId } from '../domain/clothes';
import { h } from './dom';

/** Les photos des vêtements, prises une seule fois par visite. */
const shots = new Map<GarmentId, HTMLCanvasElement>();
export const keepShot = (id: GarmentId, shot: HTMLCanvasElement | null): HTMLCanvasElement | null => { if (shot && !shots.has(id)) shots.set(id, shot); return shots.get(id) ?? null; };

/** La photo d'un vêtement, à poser n'importe où. Sans WebGL, la place disparaît : le texte à côté suffit toujours. */
export function garmentPhoto(id: GarmentId): HTMLElement {
  const box = h('span', { class: 'photo garment', 'aria-hidden': 'true' });
  const place = (shot: HTMLCanvasElement | null): void => {
    if (!shot) { box.hidden = true; return; }
    const copy = document.createElement('canvas'); // une image ne peut être qu'à un seul endroit de la page
    copy.width = shot.width; copy.height = shot.height; copy.getContext('2d')!.drawImage(shot, 0, 0); box.replaceChildren(copy);
  };
  const ready = shots.get(id);
  if (ready) place(ready); else void import('../figure/dresser').then((m) => m.portrait(id)).then((shot) => place(keepShot(id, shot)), () => place(null));
  return box;
}
