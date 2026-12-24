import { describe, expect, it } from 'vitest';
import { PARTS } from '../../src/domain/body';
import { ZONES, buildMesh, facing, highlight, project } from '../../src/figure/shape';

const start = performance.now();
const mesh = buildMesh();
const ms = performance.now() - start;

describe('personnage en 3D', () => {
  it('se construit vite, avec un maillage propre', () => {
    const n = mesh.position.length / 3;
    console.log(`${n} points, ${mesh.index.length / 3} triangles, ${ms.toFixed(0)} ms`);
    expect(n).toBeGreaterThan(5000); expect(n).toBeLessThan(65_536); expect(ms).toBeLessThan(1500);
    expect(mesh.position.every(Number.isFinite) && mesh.normal.every(Number.isFinite)).toBe(true);
    expect(mesh.index.reduce((a, b) => Math.max(a, b), 0)).toBeLessThan(n); expect(mesh.index.length % 3).toBe(0);
  });
  it('les faces sont tournées vers l’extérieur', () => {
    let good = 0;
    for (let i = 0; i < mesh.index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => { const j = mesh.index[i + k]! * 3; return [mesh.position[j]!, mesh.position[j + 1]!, mesh.position[j + 2]!]; }) as [number[], number[], number[]];
      const u = b.map((v, k) => v - a[k]!), v = c.map((w, k) => w - a[k]!), m = mesh.index[i]! * 3;
      const cross = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
      if (cross[0]! * mesh.normal[m]! + cross[1]! * mesh.normal[m + 1]! + cross[2]! * mesh.normal[m + 2]! >= 0) good++;
    }
    expect(good / (mesh.index.length / 3)).toBeGreaterThan(0.97);
  });
  it.each(PARTS)('%s : une zone visible, et un repère posé dessus', (part) => {
    const w = highlight(mesh, part);
    expect(w.filter((v) => v > 0.9).length, 'points allumés').toBeGreaterThan(10);
    const [x, y, z] = ZONES[part].anchor;
    let near = Infinity;
    for (let i = 0; i < w.length; i++) if (w[i]! > 0.5) near = Math.min(near, Math.hypot(mesh.position[i * 3]! - x, mesh.position[i * 3 + 1]! - y, mesh.position[i * 3 + 2]! - z));
    expect(near, 'distance du repère').toBeLessThan(0.05);
  });
  it('la caméra : de face on voit le ventre, de dos on voit le dos', () => {
    const front = { yaw: 0, pitch: 0, y: 1, height: 2.2, aspect: 0.7 }, turned = { ...front, yaw: Math.PI };
    expect(facing(front, ZONES.onaka.normal)).toBeGreaterThan(0.9); expect(facing(front, ZONES.senaka.normal)).toBeLessThan(-0.9);
    expect(facing(turned, ZONES.senaka.normal)).toBeGreaterThan(0.9);
    for (const p of PARTS) for (const axis of [0, 1]) expect(Math.abs(project(front, ZONES[p].anchor)[axis]!)).toBeLessThan(1);
    expect(project(front, [0.3, 1, 0])[0]).toBeGreaterThan(0); expect(project(turned, [0.3, 1, 0])[0]).toBeLessThan(0);
  });
  it('chaque côté de l’écran garde une liste lisible', () => {
    for (const view of ['corps', 'tete'] as const) for (const side of ['left', 'right'] as const) expect(PARTS.filter((p) => ZONES[p].view === view && ZONES[p].side === side).length).toBeLessThanOrEqual(6);
  });
});
