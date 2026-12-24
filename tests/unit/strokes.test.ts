import { describe, expect, it } from 'vitest';
import { judge, pathPoints, resample, wellDrawn, type Point } from '../../src/domain/strokes';
import { demoRaw } from '../helpers';

const move = (ps: Point[], dx: number, dy: number, k = 1): Point[] => ps.map(([x, y]) => [x * k + dx, y * k + dy]);
/** Une main qui tremble un peu. */
const shaky = (ps: Point[], by = 2): Point[] => ps.map(([x, y], i) => [x + Math.sin(i * 1.7) * by, y + Math.cos(i * 2.3) * by]);
const signs: { char: string; strokes: string[] }[] = demoRaw().lessons[0].kanji;

describe('lire un tracé', () => {
  it('droites, horizontales, verticales, en absolu et en relatif', () => {
    expect(pathPoints('M10,20 30,20V50h-10l-5,5')).toEqual([[10, 20], [30, 20], [30, 50], [20, 50], [15, 55]]);
  });
  it('courbes : elles passent par leur arrivée, et s prolonge la précédente', () => {
    const c = pathPoints('M10,10c0,20 20,20 20,0s20-20 20,0');
    expect(c.at(-1)).toEqual([50, 10]); expect(Math.max(...c.slice(0, 13).map((p) => p[1]))).toBeCloseTo(25, 0); expect(Math.min(...c.slice(13).map((p) => p[1]))).toBeCloseTo(-5, 0);
    expect(pathPoints('M10,10C10.5.5-3-4 20,20').at(-1)).toEqual([20, 20]);
  });
  it('répartit les points à distance égale', () => {
    const r = resample([[0, 0], [1, 0], [2, 0], [90, 0]], 10);
    expect(r).toHaveLength(10); r.forEach((p, i) => expect(p[0]).toBeCloseTo(i * 10, 5));
    expect(resample([[5, 5]], 4)).toEqual([[5, 5], [5, 5], [5, 5], [5, 5]]);
  });
});

describe('juger un trait', () => {
  const across = pathPoints('M20,50h70'), down = pathPoints('M55,15v80'), dot = pathPoints('M30,20l8,9');
  const models = [across, down, dot];
  it('accepte une main hésitante, un peu décalée', () => {
    for (const mode of ['modele', 'memoire'] as const) { expect(judge(shaky(across), models, 0, mode)).toBeNull(); expect(judge(move(down, 7, -5), models, 1, mode)).toBeNull(); expect(judge(shaky(dot, 1), models, 2, mode)).toBeNull(); }
  });
  it('un petit trait tracé d’une main qui tremble reste juste', () => {
    const short = pathPoints('M20,20l12,8'), hand = Array.from({ length: 16 }, (_, i) => [20 + i * 0.8 + 2 * Math.sin(i * 1.3), 20 + i * 0.53 + 2 * Math.cos(i * 1.1)] as const);
    expect(judge(hand, [short], 0, 'modele')).toBeNull();
  });
  it('dit ce qui ne va pas', () => {
    expect(judge([...across].reverse(), models, 0, 'modele')).toBe('sens');
    expect(judge(down, models, 0, 'modele')).toBe('ordre');
    expect(judge(pathPoints('M20,50h12'), models, 0, 'modele')).toBe('court');
    expect(judge(move(across, 0, 32), models, 0, 'modele')).toBe('place');
    expect(judge(pathPoints('M20,20l40,60 30-60'), models, 0, 'modele')).toBe('forme');
    expect(judge([[50, 50]], models, 0, 'modele')).toBe('court');
  });
  it('de mémoire, plus souple sur la position', () => { const off = move(across, 0, 20); expect(judge(off, models, 0, 'modele')).toBe('place'); expect(judge(off, models, 0, 'memoire')).toBeNull(); });
  it.each(signs.map((k) => [k.char, k.strokes] as const))('%s : tracé fidèle accepté trait par trait, à l’envers refusé', (_, strokes) => {
    const all = strokes.map(pathPoints);
    all.forEach((m, i) => {
      expect(judge(m, all, i, 'modele'), `trait ${i + 1}`).toBeNull(); expect(judge(shaky(m, 1.5), all, i, 'modele'), `trait ${i + 1} tremblé`).toBeNull();
      expect(judge([...m].reverse(), all, i, 'modele'), `trait ${i + 1} à l’envers`).not.toBeNull();
    });
  });
  it('une hésitation pour quatre traits', () => { expect([wellDrawn(4, 1), wellDrawn(4, 2), wellDrawn(3, 1), wellDrawn(12, 3)]).toEqual([true, false, false, true]); });
});
