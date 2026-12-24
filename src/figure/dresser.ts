import type { GarmentId } from '../domain/clothes';
import { meshOf, type Mesh } from './fields';
import { createStage, type Layer } from './stage';
import { ENTRY, garmentSolids, mannequin } from './wardrobe';

const FRAME = { y: 1.02, height: 2.2, width: 1.12 };
let figure: Promise<Mesh> | null = null;
const cut = new Map<GarmentId, Promise<Mesh>>();
/** Un vêtement n'est cousu qu'à sa première utilisation. */
const sew = (id: GarmentId): Promise<Mesh> => cut.get(id) ?? cut.set(id, meshOf(garmentSolids(id))).get(id)!;

export interface Dresser { wear(ids: readonly GarmentId[]): Promise<void>; turn(): void }

/** Le personnage à habiller. Chaque vêtement glisse jusqu'à sa place, puis repart de la même façon. `null` sans WebGL. */
export async function createDresser(canvas: HTMLCanvasElement): Promise<Dresser | null> {
  const stage = createStage(canvas, FRAME);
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
    turn() { stage.goal.yaw += Math.PI; stage.draw(); },
  };
}
