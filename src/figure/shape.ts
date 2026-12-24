import type { Part } from '../domain/body';

/** Personnage décrit par des volumes simples fondus ensemble, puis transformé en maillage. Hauteur : 2 unités. */
export type V3 = [number, number, number];
type Field = (p: V3) => number;

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const mix = (a: V3, b: V3, t: number): V3 => add(a, sub(b, a), t);
const flip = (p: V3): V3 => [-p[0], p[1], p[2]];

const ball = (o: V3, r: V3): Field => (p) => {
  const x = (p[0] - o[0]) / r[0], y = (p[1] - o[1]) / r[1], z = (p[2] - o[2]) / r[2];
  const k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / r[0], y / r[1], z / r[2]);
  return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
const limb = (a: V3, b: V3, ra: number, rb: number): Field => {
  const ab = sub(b, a), len = dot(ab, ab);
  return (p) => { const ap = sub(p, a), t = Math.min(1, Math.max(0, dot(ap, ab) / len)); return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t) - ra - (rb - ra) * t; };
};
const smooth = (a: number, b: number, k: number): number => { const t = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - t * t * k * 0.25; };
const blend = (k: number, ...fs: Field[]): Field => (p) => fs.reduce((d, f) => smooth(d, f(p), k), 1e3);
const both = (a: Field, b: Field, k = 0.012): Field => (p) => -smooth(-a(p), -b(p), k);
const either = (...fs: Field[]): Field => (p) => Math.min(...fs.map((f) => f(p)));
const grow = (f: Field, r: number): Field => (p) => f(p) - r;
/** Demi-espace : garde ce qui est derrière le plan. */
const behind = (o: V3, n: V3): Field => { const u = unit(n); return (p) => dot(sub(p, o), u); };
const mirrored = (f: Field): Field => (p) => Math.min(f(p), f(flip(p)));

// ---------- Squelette ----------
const HIP: V3 = [0.095, 0.88, 0], KNEE: V3 = [0.112, 0.5, 0.012], ANKLE: V3 = [0.12, 0.1, -0.012];
const SHOULDER: V3 = [0.205, 1.395, 0];
/** Un bras le long du corps, l'autre levé pour montrer la main. */
const ARMS: { shoulder: V3; elbow: V3; wrist: V3; out: V3 }[] = [
  { shoulder: flip(SHOULDER), elbow: [-0.345, 1.125, -0.01], wrist: [-0.425, 0.885, 0.06], out: [0.3, 0, 1] },
  { shoulder: SHOULDER, elbow: [0.425, 1.21, 0.01], wrist: [0.475, 1.475, 0.055], out: [0, 0, 1] },
];
const HEAD: V3 = [0, 1.75, 0];

const torso = blend(0.09, ball([0, 1.27, 0], [0.19, 0.19, 0.118]), ball([0, 1.05, 0.008], [0.168, 0.19, 0.118]), ball([0, 0.9, -0.004], [0.178, 0.13, 0.122]), limb([-0.17, 1.385, 0], [0.17, 1.385, 0], 0.062, 0.062));
const leg = blend(0.03, limb(HIP, KNEE, 0.094, 0.066), limb(KNEE, ANKLE, 0.064, 0.042), ball([KNEE[0], KNEE[1], 0.03], [0.05, 0.05, 0.05]));
const foot = blend(0.04, limb([0.12, 0.045, -0.03], [0.132, 0.038, 0.115], 0.042, 0.042), ball(ANKLE, [0.045, 0.06, 0.05]));
const arm = (a: (typeof ARMS)[number]): Field => blend(0.03, limb(a.shoulder, a.elbow, 0.058, 0.043), limb(a.elbow, a.wrist, 0.043, 0.031));

interface Hand { palm: Field; fingers: Field; tip: V3; centre: V3; out: V3 }
const hand = (a: (typeof ARMS)[number], side: 1 | -1): Hand => {
  const u = unit(sub(a.wrist, a.elbow)), v = unit(cross(u, unit(a.out))), w = cross(v, u);
  const at = (along: number, wide: number, out = 0): V3 => add(add(add(a.wrist, u, along), v, wide * side), w, out);
  const palm = blend(0.02, limb(at(0, 0), at(0.03, 0), 0.03, 0.034), limb(at(0.045, -0.02), at(0.08, -0.024), 0.024, 0.021), limb(at(0.045, 0.02), at(0.08, 0.024), 0.024, 0.021));
  const long = [0.062, 0.078, 0.074, 0.056];
  const finger = long.map((n, i) => limb(at(0.092, (i - 1.5) * 0.0225), at(0.092 + n, (i - 1.5) * 0.033, 0.008), 0.0128, 0.0108));
  const thumb = limb(at(0.035, -0.034), at(0.088, -0.074, 0.012), 0.0155, 0.0125);
  return { palm, fingers: either(...finger, thumb), tip: at(0.15, 0.004, 0.012), centre: at(0.055, 0, 0.03), out: w };
};
const HANDS = [hand(ARMS[0]!, 1), hand(ARMS[1]!, 1)];

const skull = blend(0.05, ball(HEAD, [0.168, 0.196, 0.176]), ball([0, 1.67, 0.03], [0.115, 0.1, 0.11]));
const ears = mirrored(ball([0.168, 1.735, -0.008], [0.026, 0.046, 0.034]));
const nose = ball([0, 1.722, 0.18], [0.022, 0.03, 0.03]);
const cap = both(both(grow(blend(0.05, ball([0, 1.768, -0.012], [0.172, 0.198, 0.18])), 0.012), behind([0, 1.745, 0], [0, -1, 0.62]), 0.02), (p) => -(skull(p) + 0.03));
const tuft = blend(0.04, limb([-0.05, 1.955, 0.06], [0.05, 1.965, 0.1], 0.036, 0.018), limb([0.03, 1.965, 0.02], [0.1, 1.93, 0.08], 0.034, 0.014), limb([-0.1, 1.9, 0.09], [-0.01, 1.935, 0.13], 0.03, 0.016));

const sleeve = (a: (typeof ARMS)[number]): Field => { const end = mix(a.shoulder, a.elbow, 0.56); return both(limb(a.shoulder, a.elbow, 0.076, 0.069), behind(end, sub(a.elbow, a.shoulder))); };
const shirt = both(both(blend(0.03, grow(torso, 0.016), sleeve(ARMS[0]!), sleeve(ARMS[1]!)), behind([0, 0.9, 0], [0, -1, 0])), (p) => -ball([0, 1.5, 0.02], [0.085, 0.075, 0.09])(p), 0.02);
const shorts = both(both(blend(0.03, grow(ball([0, 0.9, -0.004], [0.178, 0.13, 0.122]), 0.012), mirrored(limb(HIP, KNEE, 0.116, 0.098))), behind([0, 0.955, 0], [0, 1, 0])), behind([0, 0.665, 0], [0, -1, 0]));

const SKIN: V3 = [0.98, 0.835, 0.745], HAIR: V3 = [0.29, 0.25, 0.345], LILAC: V3 = [0.78, 0.68, 0.915], NAVY: V3 = [0.455, 0.52, 0.85], INK: V3 = [0.14, 0.15, 0.23], WHITE: V3 = [1, 1, 1];

interface Solid { name: string; field: Field; min: V3; max: V3; cell: number; color: V3 }
const solid = (name: string, field: Field, min: V3, max: V3, cell: number, color: V3): Solid => ({ name, field, min, max, cell, color });
const around = (name: string, field: Field, o: V3, r: V3, cell: number, color: V3): Solid => solid(name, field, add(o, r, -1), add(o, r), cell, color);
/** Position sur le visage : la profondeur suit la courbe de la tête. */
const onFace = (x: number, y: number, lift: number): V3 => {
  let z = 0.26;
  for (let i = 0; i < 12; i++) z -= skull([x, y, z]);
  return [x, y, z + lift];
};
const brow = limb(onFace(0.035, 1.822, 0.001), onFace(0.098, 1.818, 0.001), 0.0095, 0.006);
const stache = limb(onFace(0.008, 1.689, 0.006), onFace(0.066, 1.679, 0.002), 0.013, 0.005);
const EYE = onFace(0.064, 1.762, -0.002), MOUTH = onFace(0, 1.644, -0.004), TEETH = onFace(0, 1.657, 0);
const PARTS_SOLID: Solid[] = [
  solid('peau', blend(0.035, torso, mirrored(leg), mirrored(foot), arm(ARMS[0]!), arm(ARMS[1]!), limb([0, 1.4, -0.004], [0, 1.6, 0], 0.062, 0.058)), [-0.52, -0.03, -0.2], [0.56, 1.64, 0.2], 0.021, SKIN),
  solid('tete', blend(0.02, skull, ears, nose), [-0.23, 1.5, -0.23], [0.23, 1.99, 0.26], 0.0145, SKIN),
  solid('cheveux', blend(0.03, cap, tuft), [-0.24, 1.55, -0.24], [0.24, 2.05, 0.24], 0.0135, HAIR),
  solid('haut', shirt, [-0.42, 0.88, -0.2], [0.46, 1.52, 0.2], 0.0165, LILAC),
  solid('short', shorts, [-0.28, 0.63, -0.2], [0.28, 1.0, 0.2], 0.0165, NAVY),
  ...HANDS.map((h) => around('main', blend(0.012, h.palm, h.fingers), h.centre, [0.15, 0.15, 0.1], 0.0072, SKIN)),
  ...[1, -1].flatMap((s) => {
    const side = (p: V3): V3 => [p[0] * s, p[1], p[2]];
    const mirror = (f: Field): Field => (p) => f(side(p));
    return [
      around('yeux', mirror(ball(EYE, [0.0165, 0.025, 0.012])), side(EYE), [0.03, 0.036, 0.024], 0.0045, INK), around('yeux', ball(add(side(EYE), [0.005, 0.009, 0.0105]), [0.0055, 0.0065, 0.004]), add(side(EYE), [0.005, 0.009, 0.0105]), [0.011, 0.012, 0.009], 0.0022, WHITE),
      around('sourcils', mirror(brow), side(onFace(0.066, 1.82, 0)), [0.055, 0.03, 0.04], 0.0048, HAIR), around('moustache', mirror(stache), side(onFace(0.036, 1.684, 0)), [0.05, 0.03, 0.04], 0.0048, HAIR),
    ];
  }),
  around('bouche', ball(MOUTH, [0.05, 0.03, 0.014]), MOUTH, [0.062, 0.042, 0.03], 0.0052, [0.62, 0.25, 0.3]),
  around('dents', ball(TEETH, [0.04, 0.012, 0.014]), TEETH, [0.05, 0.024, 0.026], 0.0042, WHITE),
];

// ---------- Du volume au maillage (« surface nets ») ----------
export interface Mesh { position: Float32Array; normal: Float32Array; color: Float32Array; index: Uint16Array; solids: { name: string; from: number; to: number }[] }

/** Direction de la surface, avec quatre mesures en tétraèdre au lieu de six. */
function gradient(f: Field, [x, y, z]: V3, e: number): V3 {
  const a = f([x + e, y - e, z - e]), b = f([x - e, y - e, z + e]), c = f([x - e, y + e, z - e]), d = f([x + e, y + e, z + e]);
  return unit([a - b - c + d, -a - b + c + d, -a + b - c + d]);
}

/** Construit le maillage volume par volume, en rendant la main entre deux pour ne pas figer le téléphone. */
export function* meshSteps(): Generator<number, Mesh> {
  const position: number[] = [], normal: number[] = [], color: number[] = [], index: number[] = [];
  const solids: Mesh['solids'] = [];
  for (const { name, field, min, max, cell, color: tint } of PARTS_SOLID) {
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
    yield solids.length / PARTS_SOLID.length;
  }
  return { position: new Float32Array(position), normal: new Float32Array(normal), color: new Float32Array(color), index: new Uint16Array(index), solids };
}

export function buildMesh(): Mesh {
  const steps = meshSteps();
  for (;;) { const s = steps.next(); if (s.done) return s.value; }
}

// ---------- Zones nommées ----------
export type View = 'corps' | 'tete';
interface Zone { view: View; side: 'left' | 'right'; anchor: V3; normal: V3; only?: string[]; zone: Field }
const everywhere: Field = () => -1;
const zone = (view: View, side: 'left' | 'right', anchor: V3, normal: V3, area: Field, only?: string[]): Zone => ({ view, side, anchor, normal: unit(normal), zone: area, ...(only ? { only } : {}) });
const HEAD_SOLIDS = ['tete', 'cheveux', 'yeux', 'sourcils', 'bouche', 'dents', 'moustache'];
const [LOW, HIGH] = [ARMS[0]!, ARMS[1]!];

/** Le côté est celui de l'écran quand le personnage nous fait face. */
export const ZONES: Record<Part, Zone> = {
  kami: zone('tete', 'left', [-0.12, 1.92, 0.05], [-0.5, 0.7, 0.4], everywhere, ['cheveux']),
  mayu: zone('tete', 'left', onFace(-0.07, 1.82, 0.01), [-0.3, 0, 1], everywhere, ['sourcils']),
  me: zone('tete', 'left', onFace(-0.064, 1.762, 0.012), [-0.3, 0, 1], everywhere, ['yeux']),
  hige: zone('tete', 'left', onFace(-0.05, 1.682, 0.01), [-0.2, 0, 1], everywhere, ['moustache']),
  ha: zone('tete', 'left', onFace(-0.018, 1.657, 0.012), [0, 0, 1], everywhere, ['dents']),
  atama: zone('tete', 'right', [0.1, 1.93, 0.05], [0.5, 0.7, 0.4], everywhere, HEAD_SOLIDS),
  hana: zone('tete', 'right', [0, 1.722, 0.21], [0, 0, 1], ball([0, 1.725, 0.195], [0.032, 0.038, 0.04]), ['tete']),
  mimi: zone('tete', 'right', [0.194, 1.735, 0], [1, 0, 0.45], mirrored(ball([0.18, 1.735, -0.008], [0.032, 0.056, 0.045])), ['tete']),
  kuchi: zone('tete', 'right', onFace(0.034, 1.638, 0.01), [0, -0.1, 1], ball(MOUTH, [0.07, 0.045, 0.04]), ['bouche', 'dents', 'tete']),
  kubi: zone('tete', 'right', [0.035, 1.525, 0.05], [0.5, 0, 1], ball([0, 1.535, 0], [0.12, 0.06, 0.12]), ['peau']),
  kata: zone('corps', 'left', [-0.2, 1.452, 0.03], [-0.3, 0.8, 0.5], mirrored(ball([0.21, 1.41, 0], [0.09, 0.085, 0.1])), ['haut', 'peau']),
  mune: zone('corps', 'left', [-0.055, 1.31, 0.13], [0, 0, 1], ball([0, 1.3, 0.11], [0.165, 0.085, 0.09]), ['haut']),
  ude: zone('corps', 'left', mix(LOW.elbow, LOW.wrist, 0.45), [-0.7, 0, 0.7], either(grow(arm(LOW), 0.03), grow(arm(HIGH), 0.03)), ['peau', 'haut']),
  te: zone('corps', 'left', add(HANDS[0]!.centre, HANDS[0]!.out, 0.005), HANDS[0]!.out, everywhere, ['main']),
  momo: zone('corps', 'left', [-0.125, 0.72, 0.105], [-0.3, 0, 1], mirrored(limb(mix(HIP, KNEE, 0.2), mix(HIP, KNEE, 0.72), 0.13, 0.12)), ['short', 'peau']),
  ashi: zone('corps', 'left', [-0.125, 0.27, 0.05], [-0.3, 0, 1], (p) => Math.max(mirrored(either(grow(leg, 0.04), grow(foot, 0.04)))(p), p[1] - 0.83), ['peau', 'short']),
  yubi: zone('corps', 'right', HANDS[1]!.tip, HANDS[1]!.out, either(grow(HANDS[0]!.fingers, 0.007), grow(HANDS[1]!.fingers, 0.007)), ['main']),
  hiji: zone('corps', 'right', add(HIGH.elbow, [0.04, -0.02, 0.01]), [1, -0.4, 0.3], either(ball(LOW.elbow, [0.065, 0.065, 0.065]), ball(HIGH.elbow, [0.065, 0.065, 0.065])), ['peau']),
  senaka: zone('corps', 'right', [0.05, 1.22, -0.13], [0.1, 0, -1], ball([0, 1.19, -0.13], [0.16, 0.2, 0.08]), ['haut']),
  onaka: zone('corps', 'right', [0.05, 1.06, 0.135], [0, 0, 1], ball([0, 1.05, 0.12], [0.125, 0.095, 0.09]), ['haut']),
  hiza: zone('corps', 'right', [0.118, 0.505, 0.085], [0.2, 0, 1], mirrored(ball([KNEE[0], KNEE[1], 0.04], [0.085, 0.07, 0.085])), ['peau']),
};

/** Intensité de la zone en chaque point du maillage, de 0 à 1, avec un bord doux. */
export function highlight(mesh: Mesh, part: Part): Float32Array {
  const { only, zone: area } = ZONES[part];
  const out = new Float32Array(mesh.position.length / 3);
  for (const s of mesh.solids) {
    if (only && !only.includes(s.name)) continue;
    for (let i = s.from; i < s.to; i++) out[i] = Math.min(1, Math.max(0, 0.5 - area([mesh.position[i * 3]!, mesh.position[i * 3 + 1]!, mesh.position[i * 3 + 2]!]) / 0.012));
  }
  return out;
}

// ---------- Caméra ----------
export interface Camera { yaw: number; pitch: number; y: number; height: number; aspect: number }
const DEPTH = 5;
/** Point du monde vers l'écran (-1 à 1), et orientation d'une normale vers l'œil. */
export function project(c: Camera, p: V3): V3 {
  const x = p[0] * Math.cos(c.yaw) + p[2] * Math.sin(c.yaw), z = -p[0] * Math.sin(c.yaw) + p[2] * Math.cos(c.yaw), y = p[1] - c.y;
  const v = y * Math.cos(c.pitch) - z * Math.sin(c.pitch), w = y * Math.sin(c.pitch) + z * Math.cos(c.pitch);
  const k = DEPTH / (DEPTH - w) / (c.height / 2);
  return [(x * k) / c.aspect, v * k, w];
}
export const facing = (c: Camera, n: V3): number => (-n[0] * Math.sin(c.yaw) + n[2] * Math.cos(c.yaw)) * Math.cos(c.pitch) + n[1] * Math.sin(c.pitch);
export const CAMERA_DEPTH = DEPTH;
