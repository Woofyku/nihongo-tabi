/**
 * Plan de la gare. Le joueur part du quai (en bas) et remonte jusqu'au konbini.
 * 1-4 : personnages · A-C : portes · @ : départ
 */
export const MAP = [
  '###############',
  '#kkkkkhhhkkkkk#',
  '#......4......#',
  '#.............#',
  '#.kk.kk.kk.kk.#',
  '#.............#',
  '#ggggggCgggggg#',
  '#.............#',
  '#..p.....3..p.#',
  '#.............#',
  '#######B#######',
  '#.............#',
  '#.bb.2.....bb.#',
  '#.............#',
  '#.p.........p.#',
  '#ttttttAtttttt#',
  '#m...........m#',
  '#....cc1cc....#',
  '#.............#',
  '#.p.........p.#',
  '#.............#',
  '#..bb..@..bb..#',
  '#.............#',
  'yyyyyyyyyyyyyyy',
  '===============',
  '===============',
] as const;

export interface Tile { x: number; y: number }
export const WIDTH = MAP[0].length;
export const HEIGHT = MAP.length;

const find = (c: string): Tile => {
  const y = MAP.findIndex((r) => r.includes(c));
  return { x: MAP[y]!.indexOf(c), y };
};
export const START: Tile = find('@');
export const NPCS: Record<number, Tile> = { 1: find('1'), 2: find('2'), 3: find('3'), 4: find('4') };
export const GATES: Record<number, Tile> = { 1: find('A'), 2: find('B'), 3: find('C') };

export const tileAt = (t: Tile): string => MAP[t.y]?.[t.x] ?? '#';

export function walkable(t: Tile, open: readonly number[]): boolean {
  const c = tileAt(t);
  if (c === '.' || c === '@') return true;
  const gate = 'ABC'.indexOf(c) + 1;
  return gate > 0 && open.includes(gate);
}

const AROUND = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
export const adjacent = (a: Tile, b: Tile): boolean => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

/** Parcours en largeur ; le chemin exclut le départ. */
export function findPath(from: Tile, to: Tile, open: readonly number[]): Tile[] | null {
  if (!walkable(to, open)) return null;
  const id = (t: Tile): number => t.y * WIDTH + t.x;
  const prev = new Map<number, Tile | null>([[id(from), null]]);
  const queue = [from];
  for (const t of queue) {
    if (t.x === to.x && t.y === to.y) {
      const path: Tile[] = [];
      for (let c: Tile = t; prev.get(id(c)); c = prev.get(id(c))!) path.unshift(c);
      return path;
    }
    for (const [dx, dy] of AROUND) {
      const n = { x: t.x + dx, y: t.y + dy };
      if (!prev.has(id(n)) && walkable(n, open)) { prev.set(id(n), t); queue.push(n); }
    }
  }
  return null;
}

export function pathToNpc(from: Tile, slot: number, open: readonly number[]): Tile[] | null {
  const npc = NPCS[slot]!;
  if (adjacent(from, npc)) return [];
  return AROUND
    .map(([dx, dy]) => findPath(from, { x: npc.x + dx, y: npc.y + dy }, open))
    .filter((p) => p !== null)
    .sort((a, b) => a.length - b.length)[0] ?? null;
}
