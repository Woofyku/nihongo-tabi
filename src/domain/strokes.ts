/** Comparer un trait dessiné au doigt à celui du modèle. Tout se mesure dans la case de 109 des tracés. */
export type Point = readonly [x: number, y: number];
export type Mode = 'modele' | 'memoire';
/** Pourquoi un trait est refusé : trop court, à l'envers, pas encore son tour, mal placé ou d'une autre forme. */
export type Fault = 'court' | 'sens' | 'ordre' | 'place' | 'forme';

const N = 24;
const gap = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lengthOf = (ps: readonly Point[]): number => ps.slice(1).reduce((n, q, i) => n + gap(ps[i]!, q), 0);

/** Les points d'un chemin SVG : déplacements, droites et courbes, seuls tracés acceptés dans une leçon. */
export function pathPoints(d: string): Point[] {
  const out: Point[] = [];
  let at: Point = [0, 0], start: Point = at, handle: Point | null = null;
  const curve = (...c: Point[]): void => {
    for (let i = 1; i <= 12; i++) {
      const t = i / 12, u = 1 - t, from = at;
      const w = c.length === 3 ? [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3] : [u * u, 2 * u * t, t * t];
      const all = [from, ...c]; out.push([w.reduce((n, k, j) => n + k * all[j]![0], 0), w.reduce((n, k, j) => n + k * all[j]![1], 0)]);
    }
    handle = c.at(-2)!; at = c.at(-1)!;
  };
  for (const [, op, rest] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
    const n = (rest!.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number), kind = op!.toUpperCase(), near = op !== kind;
    const size = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2 }[kind] ?? 0;
    for (let i = 0; size && i + size <= n.length; i += size) {
      const [ox, oy] = near ? at : [0, 0], p = (k: number): Point => [n[i + k]! + ox, n[i + k + 1]! + oy];
      const mirror: Point = handle ? [2 * at[0] - (handle as Point)[0], 2 * at[1] - (handle as Point)[1]] : at;
      if (kind === 'C') curve(p(0), p(2), p(4)); else if (kind === 'S') curve(mirror, p(0), p(2)); else if (kind === 'Q') curve(p(0), p(2)); else if (kind === 'T') curve(mirror, p(0));
      else { at = kind === 'H' ? [n[i]! + ox, at[1]] : kind === 'V' ? [at[0], n[i]! + oy] : p(0); if (kind === 'M' && !i) start = at; out.push(at); handle = null; }
    }
  }
  return out.length ? out : [start];
}

/** Autant de points, à distance égale : deux traits deviennent comparables quelle que soit la vitesse du doigt. */
export function resample(ps: readonly Point[], n = N): Point[] {
  const total = lengthOf(ps);
  if (!total) return Array.from({ length: n }, () => ps[0]!);
  const out: Point[] = [ps[0]!];
  let done = 0, i = 1, from = ps[0]!;
  while (out.length < n - 1) {
    const goal = (total * out.length) / (n - 1), to = ps[i]!, step = gap(from, to);
    if (done + step >= goal && step) { const t = (goal - done) / step; from = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]; done = goal; out.push(from); }
    else { done += step; from = to; i = Math.min(i + 1, ps.length - 1); }
  }
  return [...out, ps.at(-1)!];
}

const centre = (ps: readonly Point[]): Point => [ps.reduce((n, q) => n + q[0], 0) / ps.length, ps.reduce((n, q) => n + q[1], 0) / ps.length];
/** Écart moyen entre deux traits ramenés au même centre : la forme et le sens, sans la position. */
function drift(a: readonly Point[], b: readonly Point[]): number {
  const p = centre(a), q = centre(b);
  return a.reduce((n, s, i) => n + Math.hypot(s[0] - p[0] - b[i]![0] + q[0], s[1] - p[1] - b[i]![1] + q[1]), 0) / a.length;
}

interface Match { ok: boolean; place: number; shape: number }
/** De mémoire, on est plus souple sur la position. Un petit trait supporte moins d'écart de forme qu'un grand. */
function compare(drawn: readonly Point[], model: readonly Point[], mode: Mode): Match {
  const a = resample(drawn), b = resample(model), long = lengthOf(b);
  const place = gap(centre(a), centre(b)), shape = drift(a, b), size = lengthOf(a);
  const free = mode === 'memoire' ? 1.35 : 1;
  // À l'envers, un petit trait ressemble encore à lui-même : le bon sens doit rester le plus proche.
  const forward = shape <= drift([...a].reverse(), b);
  return { ok: forward && place < 17 * free && shape < Math.min(15, 5.5 + long * 0.13) * free && size > long * 0.45 && size < long * 2.2 + 10, place, shape };
}

/** Oublie les tremblements : un doigt lent laisse des dizaines de points presque au même endroit. */
const steady = (ps: readonly Point[]): Point[] => {
  const out: Point[] = [ps[0]!];
  for (const q of ps.slice(1)) if (gap(out.at(-1)!, q) >= 3) out.push(q);
  return out.length > 1 && gap(out.at(-1)!, ps.at(-1)!) < 1.5 ? [...out.slice(0, -1), ps.at(-1)!] : [...out, ps.at(-1)!];
};

/** Juge le trait numéro `turn` parmi ceux du modèle. `null` : il est bon. */
export function judge(raw: readonly Point[], models: readonly (readonly Point[])[], turn: number, mode: Mode): Fault | null {
  const drawn = steady(raw), model = models[turn]!, long = lengthOf(model);
  if (lengthOf(drawn) < Math.max(3, long * 0.3)) return 'court';
  const now = compare(drawn, model, mode);
  const later = models.slice(turn + 1).map((m) => compare(drawn, m, mode)).filter((m) => m.ok);
  // Deux traits voisins se ressemblent, comme dans 三 : on garde celui dont le dessin est nettement le plus proche.
  if (now.ok) return later.some((m) => m.place + m.shape < (now.place + now.shape) * 0.4) ? 'ordre' : null;
  if (compare([...drawn].reverse(), model, mode).ok) return 'sens';
  if (later.length) return 'ordre';
  return now.place >= 17 && now.shape < Math.min(15, 5.5 + long * 0.13) ? 'place' : 'forme';
}

export const FAULTS: Record<Fault, string> = {
  court: 'Trop court : va jusqu’au bout du trait.', sens: 'Bon trait, mais dans l’autre sens.', ordre: 'Ce trait vient plus tard.', place: 'Bonne forme, mais pas au bon endroit.', forme: 'Pas tout à fait. Regarde le trait en couleur.',
};
/** Un tracé réussi : une hésitation pour quatre traits, au plus. */
export const wellDrawn = (strokes: number, faults: number): boolean => faults <= Math.floor(strokes / 4);
