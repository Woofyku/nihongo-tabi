import { describe, expect, it } from 'vitest';
import { GARMENT_IDS, describe as sentence, type GarmentId } from '../../src/domain/clothes';
import { meshSteps, type Mesh, type Solid, type V3 } from '../../src/figure/fields';
import { ENTRY, garmentSolids, mannequin } from '../../src/figure/wardrobe';

const build = (volumes: Solid[]): Mesh => { const steps = meshSteps(volumes); for (;;) { const s = steps.next(); if (s.done) return s.value; } };
const spread = (m: Mesh, axis: number): [number, number] => { let lo = Infinity, hi = -Infinity; for (let i = axis; i < m.position.length; i += 3) { lo = Math.min(lo, m.position[i]!); hi = Math.max(hi, m.position[i]!); } return [lo, hi]; };

describe('garde-robe en 3D', () => {
  it('le personnage à habiller a les deux bras le long du corps', () => {
    const m = build(mannequin()), [left, right] = spread(m, 0);
    expect(m.position.length / 3).toBeLessThan(65_536); expect(Math.abs(left + right)).toBeLessThan(0.01);
  });
  it.each(GARMENT_IDS)('%s : un maillage complet, qui tient dans son cadre', (id) => {
    const volumes = garmentSolids(id), m = build(volumes);
    expect(m.position.length / 3).toBeGreaterThan(300); expect(m.position.length / 3).toBeLessThan(65_536);
    expect(m.position.every(Number.isFinite) && m.normal.every(Number.isFinite)).toBe(true);
    // Chaque pièce existe et ne touche pas le bord de sa boîte de calcul : sinon elle serait coupée net.
    m.solids.forEach((s, i) => {
      const { min, max, cell } = volumes[i]!;
      expect(s.to - s.from, s.name).toBeGreaterThan(20);
      for (let v = s.from; v < s.to; v++) for (const a of [0, 1, 2]) { const x = m.position[v * 3 + a]!; expect(x > min[a]! + cell * 0.5 && x < max[a]! - cell * 0.5, `${s.name}, axe ${a} : ${x}`).toBe(true); }
    });
    expect(Math.hypot(...ENTRY[id])).toBeGreaterThan(0.1);
  });
});

describe('ce qui est dessus couvre ce qui est dessous', () => {
  const meshes = new Map<string, Mesh>(), under = (id: GarmentId | 'corps'): Mesh => meshes.get(id) ?? meshes.set(id, build(id === 'corps' ? mannequin() : garmentSolids(id))).get(id)!;
  /** Dessus, dessous, et la hauteur entre laquelle rien ne doit dépasser. */
  it.each<[GarmentId, GarmentId | 'corps', number, number, string[]?]>([
    ['kooto', 'zubon', 0.6, 1.1], ['kooto', 'sukaato', 0.6, 1.1], ['kooto', 'shatsu', 0.8, 1.35], ['kooto', 'seetaa', 0.8, 1.35], ['seetaa', 'zubon', 0.89, 1.1], ['seetaa', 'sukaato', 0.89, 1.1], ['zubon', 'shatsu', 0.8, 0.94], ['suutsu', 'shatsu', 0.8, 1.1], ['suutsu', 'nekutai', 1.0, 1.14],
    ['zubon', 'corps', 0.2, 0.94, ['short', 'peau', 'haut']], ['suutsu', 'corps', 0.2, 1.1, ['short', 'peau', 'haut']], ['shatsu', 'corps', 0.88, 1.35, ['haut', 'short']], ['kimono', 'corps', 0.2, 1.1, ['short', 'peau', 'haut']], ['boushi', 'corps', 1.88, 2.2, ['cheveux', 'tete']], ['herumetto', 'corps', 1.9, 2.2, ['cheveux', 'tete']],
  ])('%s par-dessus %s', (over, below, from, to, only) => {
    const cloth = garmentSolids(over), m = under(below);
    for (const s of m.solids) {
      if (only && !only.includes(s.name)) continue;
      let worst = -9;
      for (let i = s.from; i < s.to; i++) { const p = [0, 1, 2].map((a) => m.position[i * 3 + a]!) as V3; if (p[1] > from && p[1] < to && Math.abs(p[0]) < 0.24) worst = Math.max(worst, Math.min(...cloth.map((c) => c.field(p)))); }
      expect(worst, `${s.name} dépasse`).toBeLessThan(-0.0015);
    }
  });
});

describe('la tenue en une phrase', () => {
  it('relie les vêtements d’un même verbe par と, et les verbes par て', () => {
    expect(sentence([])).toBe('');
    expect(sentence(['boushi'])).toBe('帽子[ぼうし]を かぶって います。');
    expect(sentence(['kutsu', 'shatsu', 'zubon'])).toBe('シャツを 着[き]て、ズボンと 靴[くつ]を はいて います。');
    expect(sentence(['kasa', 'tokei'])).toBe('時計[とけい]を つけて、傘[かさ]を 持[も]って います。');
  });
});
