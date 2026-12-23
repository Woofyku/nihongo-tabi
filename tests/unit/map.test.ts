import { describe, expect, it } from 'vitest';
import { GATES, MAP, NPCS, START, findPath, pathToNpc, walkable } from '../../src/game/map';

describe('carte de la gare', () => {
  it('est rectangulaire et complète', () => {
    expect(new Set(MAP.map((r) => r.length))).toEqual(new Set([15]));
    expect(Object.keys(NPCS)).toHaveLength(4);
    expect(Object.keys(GATES)).toHaveLength(3);
    expect(walkable(START, [])).toBe(true);
  });
  it.each([1, 2, 3, 4])('le personnage %i est joignable si et seulement si les portes avant lui sont ouvertes', (slot) => {
    const needed = [1, 2, 3].filter((g) => g < slot);
    expect(pathToNpc(START, slot, needed)).not.toBeNull();
    if (needed.length) expect(pathToNpc(START, slot, needed.slice(0, -1))).toBeNull();
  });
  it('trouve le plus court chemin sans traverser les murs', () => {
    const p = findPath({ x: 1, y: 22 }, { x: 4, y: 22 }, [])!;
    expect(p).toHaveLength(3);
    expect(p.every((t) => walkable(t, []))).toBe(true);
    expect(findPath(START, { x: 0, y: 0 }, [])).toBeNull();
    expect(findPath(START, { x: -5, y: 99 }, [])).toBeNull();
  });
});
