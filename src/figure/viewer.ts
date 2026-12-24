import type { Part } from '../domain/body';
import { meshOf, type Mesh } from './fields';
import { PARTS_SOLID, ZONES, facing, highlight, project, type Camera, type View } from './shape';
import { createStage } from './stage';

const FRAMES: Record<View, { y: number; height: number }> = { corps: { y: 1.0, height: 2.24 }, tete: { y: 1.725, height: 0.84 } };
let cached: Promise<Mesh> | null = null;

export interface Viewer {
  select(part: Part | null): void;
  view(view: View): void;
  turn(): void;
  /** Partie la plus proche d'un point du cadre, en pixels. */
  near(x: number, y: number, view: View): Part | null;
}

/** Affiche le personnage. `onFrame` reçoit la caméra à chaque image, pour placer les repères. Renvoie `null` sans WebGL. */
export async function createViewer(canvas: HTMLCanvasElement, onFrame: (c: Camera) => void, onTap: (x: number, y: number) => void): Promise<Viewer | null> {
  const stage = createStage(canvas, FRAMES.corps, onFrame, onTap);
  if (!stage) return null;
  // Le maillage n'est calculé qu'une fois, par petites étapes pour garder l'écran fluide.
  const m = await (cached ??= meshOf(PARTS_SOLID)), layer = stage.add(m), { now, goal } = stage;
  return {
    select(part) {
      if (part) {
        stage.weigh(layer, highlight(m, part));
        const n = ZONES[part].normal;
        now.glow = stage.calm ? 1 : 0.2;
        // Une partie cachée, comme le dos, fait tourner le personnage.
        if (facing({ ...stage.camera(), yaw: goal.yaw }, n) < 0.2) stage.reach(Math.atan2(-n[0], n[2]));
      }
      goal.glow = part ? 1 : 0; stage.draw();
    },
    view(v) { goal.y = FRAMES[v].y; goal.height = FRAMES[v].height; stage.edge = v === 'tete' ? 0.34 : 9; stage.reach(0); stage.draw(); },
    turn() { goal.yaw += Math.PI; stage.draw(); },
    near(x, y, v) {
      const c = stage.camera();
      let best: Part | null = null, far = 44;
      for (const [part, z] of Object.entries(ZONES) as [Part, (typeof ZONES)[Part]][]) {
        if (z.view !== v || facing(c, z.normal) < 0) continue;
        const [px, py] = project(c, z.anchor);
        const d = Math.hypot(((px + 1) / 2) * canvas.clientWidth - x, ((1 - py) / 2) * canvas.clientHeight - y);
        if (d < far) { far = d; best = part; }
      }
      return best;
    },
  };
}
export { ZONES, facing, project };
export type { Camera, View };
