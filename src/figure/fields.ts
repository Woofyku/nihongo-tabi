/** Volumes simples, fondus ensemble puis transformés en maillage. */
export type V3 = [number, number, number];
export type Field = (p: V3) => number;

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
export const mix = (a: V3, b: V3, t: number): V3 => add(a, sub(b, a), t);
export const flip = (p: V3): V3 => [-p[0], p[1], p[2]];

export const ball = (o: V3, r: V3): Field => (p) => {
  const x = (p[0] - o[0]) / r[0], y = (p[1] - o[1]) / r[1], z = (p[2] - o[2]) / r[2];
  const k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / r[0], y / r[1], z / r[2]);
  return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
export const limb = (a: V3, b: V3, ra: number, rb: number): Field => {
  const ab = sub(b, a), len = dot(ab, ab);
  return (p) => { const ap = sub(p, a), t = Math.min(1, Math.max(0, dot(ap, ab) / len)); return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t) - ra - (rb - ra) * t; };
};
export const smooth = (a: number, b: number, k: number): number => { const t = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - t * t * k * 0.25; };
export const blend = (k: number, ...fs: Field[]): Field => (p) => fs.reduce((d, f) => smooth(d, f(p), k), 1e3);
export const both = (a: Field, b: Field, k = 0.012): Field => (p) => -smooth(-a(p), -b(p), k);
export const either = (...fs: Field[]): Field => (p) => Math.min(...fs.map((f) => f(p)));
export const grow = (f: Field, r: number): Field => (p) => f(p) - r;
/** Demi-espace : garde ce qui est derrière le plan. */
export const behind = (o: V3, n: V3): Field => { const u = unit(n); return (p) => dot(sub(p, o), u); };
export const mirrored = (f: Field): Field => (p) => Math.min(f(p), f(flip(p)));

export interface Solid { name: string; field: Field; min: V3; max: V3; cell: number; color: V3 }
export const solid = (name: string, field: Field, min: V3, max: V3, cell: number, color: V3): Solid => ({ name, field, min, max, cell, color });
export const around = (name: string, field: Field, o: V3, r: V3, cell: number, color: V3): Solid => solid(name, field, add(o, r, -1), add(o, r), cell, color);

// ---------- Du volume au maillage (« surface nets ») ----------
export interface Mesh { position: Float32Array; normal: Float32Array; color: Float32Array; index: Uint16Array; solids: { name: string; from: number; to: number }[] }

/** Direction de la surface, avec quatre mesures en tétraèdre au lieu de six. */
function gradient(f: Field, [x, y, z]: V3, e: number): V3 {
  const a = f([x + e, y - e, z - e]), b = f([x - e, y - e, z + e]), c = f([x - e, y + e, z - e]), d = f([x + e, y + e, z + e]);
  return unit([a - b - c + d, -a - b + c + d, -a + b - c + d]);
}

/** Construit le maillage volume par volume, en rendant la main entre deux pour ne pas figer le téléphone. */
export function* meshSteps(volumes: readonly Solid[]): Generator<number, Mesh> {
  const position: number[] = [], normal: number[] = [], color: number[] = [], index: number[] = [];
  const solids: Mesh['solids'] = [];
  for (const { name, field, min, max, cell, color: tint } of volumes) {
    const from = position.length / 3;
    const [nx, ny, nz] = [0, 1, 2].map((k) => Math.ceil((max[k]! - min[k]!) / cell) + 1) as V3;
    const at = (i: number, j: number, k: number): number => i + nx * (j + ny * k);
    const value = new Float32Array(nx * ny * nz), vertex = new Int32Array(nx * ny * nz).fill(-1);
    // Un bloc entier loin de la surface est rempli d'un coup : seul le voisinage de la peau est calculé finement.
    const B = 4, far = cell * (B - 1) * 0.5 * Math.sqrt(3) * 1.6;
    for (let bk = 0; bk < nz; bk += B) for (let bj = 0; bj < ny; bj += B) for (let bi = 0; bi < nx; bi += B) {
      const half = (B - 1) / 2, middle = field([min[0] + (bi + half) * cell, min[1] + (bj + half) * cell, min[2] + (bk + half) * cell]);
      const flat = Math.abs(middle) > far;
      for (let k = bk; k < Math.min(bk + B, nz); k++) for (let j = bj; j < Math.min(bj + B, ny); j++) for (let i = bi; i < Math.min(bi + B, nx); i++) {
        value[at(i, j, k)] = flat ? middle : field([min[0] + i * cell, min[1] + j * cell, min[2] + k * cell]);
      }
    }
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let n = 0, x = 0, y = 0, z = 0, inside = 0;
      const corner = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => { const v = value[at(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))]!; if (v < 0) inside++; return v; });
      if (inside === 0 || inside === 8) continue;
      for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) {
        if (a & bit) continue;
        const b = a | bit, va = corner[a]!, vb = corner[b]!;
        if (va < 0 === vb < 0) continue;
        const t = va / (va - vb); n++;
        x += (a & 1) + (bit === 1 ? t : 0); y += ((a >> 1) & 1) + (bit === 2 ? t : 0); z += (a >> 2) + (bit === 4 ? t : 0);
      }
      let p: V3 = [min[0] + (i + x / n) * cell, min[1] + (j + y / n) * cell, min[2] + (k + z / n) * cell];
      // Colle le point à la vraie surface : le résultat est lisse malgré une grille grossière.
      p = add(p, gradient(field, p, cell * 0.15), -Math.max(-cell / 2, Math.min(cell / 2, field(p))));
      vertex[at(i, j, k)] = position.length / 3;
      position.push(...p); normal.push(...gradient(field, p, cell * 0.35)); color.push(...tint);
    }
    const quad = (a: number, b: number, c: number, d: number, turn: boolean): void => { const q = [a, b, c, d].map((v) => vertex[v]!); if (q.some((v) => v < 0)) return; index.push(...(turn ? [q[0]!, q[2]!, q[1]!, q[0]!, q[3]!, q[2]!] : [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!])); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const inside = value[at(i, j, k)]! < 0;
      if (inside !== value[at(i + 1, j, k)]! < 0) quad(at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k), !inside);
      if (inside !== value[at(i, j + 1, k)]! < 0) quad(at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1), !inside);
      if (inside !== value[at(i, j, k + 1)]! < 0) quad(at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k), !inside);
    }
    solids.push({ name, from, to: position.length / 3 });
    yield solids.length / volumes.length;
  }
  return { position: new Float32Array(position), normal: new Float32Array(normal), color: new Float32Array(color), index: new Uint16Array(index), solids };
}

/** Le même calcul, en rendant la main au navigateur entre deux volumes. */
export async function meshOf(volumes: readonly Solid[]): Promise<Mesh> {
  const steps = meshSteps(volumes);
  for (;;) {
    const s = steps.next();
    if (s.done) return s.value;
    await new Promise((ok) => setTimeout(ok));
  }
}
