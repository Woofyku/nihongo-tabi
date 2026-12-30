import type { GarmentId, WearId } from '../domain/clothes';
import { meshOf, type Mesh } from './fields';
import { project, type Camera } from './shape';
import { createStage, type Layer, type Stage } from './stage';
import { ENTRY, POINTS, garmentSolids, mannequin } from './wardrobe';

const FULL = { y: 0.99, height: 2.24 };
/** De près : le verbe choisi amène la caméra à l'endroit du corps, et un petit objet demande encore un pas. */
const NEAR: Partial<Record<WearId | GarmentId, { y: number; height: number }>> = {
  kaburu: { y: 1.62, height: 1.3 }, kakeru: { y: 1.7, height: 0.96 }, haku: { y: 0.46, height: 1.36 },
  kutsu: { y: 0.3, height: 0.96 }, kutsushita: { y: 0.3, height: 0.96 }, nekutai: { y: 1.36, height: 1.3 }, mafuraa: { y: 1.42, height: 1.2 }, iyaringu: { y: 1.7, height: 0.96 }, tebukuro: { y: 1.1, height: 1.9 }, tokei: { y: 1.1, height: 1.9 },
};
/** L'angle sous lequel un vêtement se reconnaît le mieux, posé seul. */
const ANGLE: Partial<Record<GarmentId, number>> = { kutsu: 0.75, kutsushita: 0.5, tokei: -0.1, megane: 0.35, herumetto: 0.4, iyaringu: 0, tebukuro: 0, nekutai: 0.12 };
let figure: Promise<Mesh> | null = null;
const cut = new Map<GarmentId, Promise<Mesh>>();
/** Un vêtement n'est cousu qu'à sa première utilisation. */
const sew = (id: GarmentId): Promise<Mesh> => cut.get(id) ?? cut.set(id, meshOf(garmentSolids(id))).get(id)!;

/** Une paire portée est loin de part et d'autre du corps : pour la photo, on la rapproche. */
function paired(mesh: Mesh): Mesh {
  let inner = 9, outer = 0;
  for (let i = 0; i < mesh.position.length; i += 3) { const x = Math.abs(mesh.position[i]!); inner = Math.min(inner, x); outer = Math.max(outer, x); }
  const by = inner - (outer - inner) * 0.18;
  return { ...mesh, position: mesh.position.map((v, i) => (i % 3 ? v : v - Math.sign(v) * by)) };
}

/** Le portrait d'un vêtement seul, pris par n'importe quelle scène. */
export async function shoot(stage: Stage, id: GarmentId): Promise<HTMLCanvasElement | null> {
  const mesh = await sew(id);
  return stage.photo(['tebukuro', 'iyaringu'].includes(id) ? paired(mesh) : mesh, 160, ANGLE[id] ?? 0.25, id === 'iyaringu' ? 1.7 : 1.12);
}

/** Un petit studio hors de vue : une seule scène pour toutes les photos demandées ailleurs que devant le personnage. */
let studio: Stage | null = null, booth: HTMLCanvasElement | null = null;
export async function portrait(id: GarmentId): Promise<HTMLCanvasElement | null> {
  await sew(id);
  if (!booth?.isConnected) {
    const mine = booth = document.createElement('canvas');
    mine.className = 'studio'; mine.setAttribute('aria-hidden', 'true'); document.body.append(mine);
    studio = createStage(mine, FULL);
    // La scène se libère en quittant l'écran, comme les autres.
    addEventListener('hashchange', () => { mine.remove(); if (booth === mine) { booth = studio = null; } }, { once: true });
  }
  return studio && shoot(studio, id);
}

export interface Dresser {
  wear(ids: readonly GarmentId[]): Promise<void>;
  /** Approche la caméra d'un endroit du corps ou d'un vêtement. */
  look(...at: (WearId | GarmentId)[]): void;
  photo(id: GarmentId): Promise<HTMLCanvasElement | null>;
  turn(): void;
}
/** Où se trouve l'endroit d'un verbe ou d'un vêtement dans le cadre, de 0 à 1. `null` hors du cadre, ou de dos. */
export function spotIn(c: Camera, w: WearId, g?: GarmentId | null): [x: number, y: number] | null {
  const [x, y] = project(c, (g && POINTS[g]) ?? POINTS[w]);
  return Math.cos(c.yaw) < 0.3 || Math.abs(x) > 0.97 || Math.abs(y) > 0.97 ? null : [(x + 1) / 2, (1 - y) / 2];
}

/** Le personnage à habiller. Chaque vêtement glisse jusqu'à sa place, puis repart de la même façon. `null` sans WebGL. */
export async function createDresser(canvas: HTMLCanvasElement, onFrame: (c: Camera) => void): Promise<Dresser | null> {
  const stage = createStage(canvas, FULL, onFrame);
  if (!stage) return null;
  stage.add(await (figure ??= meshOf(mannequin())));
  const on = new Map<GarmentId, Layer>();
  let wanted: readonly GarmentId[] = [];
  return {
    async wear(ids) {
      wanted = ids;
      for (const [id, layer] of on) if (!ids.includes(id)) { layer.goal = { shift: ENTRY[id], show: 0 }; on.delete(id); }
      stage.draw();
      for (const id of ids) {
        if (on.has(id)) continue;
        const mesh = await sew(id);
        // Entre-temps, il a pu être enlevé, ou remis par un autre appui.
        if (wanted.includes(id) && !on.has(id)) on.set(id, stage.add(mesh, ENTRY[id]));
      }
    },
    look(...at) { Object.assign(stage.goal, at.map((x) => NEAR[x]).find(Boolean) ?? FULL); stage.reach(0); stage.draw(); },
    photo: (id) => shoot(stage, id),
    turn() { stage.goal.yaw += Math.PI; stage.draw(); },
  };
}
