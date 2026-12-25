import type { Part } from '../domain/body';

import { add, around, ball, behind, blend, both, cross, either, flip, grow, limb, meshSteps, mirrored, mix, solid, sub, unit, type Field, type Mesh, type Solid, type V3 } from './fields';

/** Le personnage : un squelette habillé de volumes. Hauteur : 2 unités. */
// ---------- Squelette ----------
export const HIP: V3 = [0.095, 0.88, 0], KNEE: V3 = [0.112, 0.5, 0.012], ANKLE: V3 = [0.12, 0.1, -0.012];
const SHOULDER: V3 = [0.205, 1.395, 0];
/** Un bras le long du corps, l'autre levé pour montrer la main. */
export interface Arm { shoulder: V3; elbow: V3; wrist: V3; out: V3 }
export const ARMS: Arm[] = [
  { shoulder: flip(SHOULDER), elbow: [-0.345, 1.125, -0.01], wrist: [-0.425, 0.885, 0.06], out: [0.3, 0, 1] },
  { shoulder: SHOULDER, elbow: [0.425, 1.21, 0.01], wrist: [0.475, 1.475, 0.055], out: [0, 0, 1] },
];
const HEAD: V3 = [0, 1.75, 0];

export const torso = blend(0.09, ball([0, 1.27, 0], [0.19, 0.19, 0.118]), ball([0, 1.05, 0.008], [0.168, 0.19, 0.118]), ball([0, 0.9, -0.004], [0.178, 0.13, 0.122]), limb([-0.17, 1.385, 0], [0.17, 1.385, 0], 0.062, 0.062));
export const leg = blend(0.03, limb(HIP, KNEE, 0.094, 0.066), limb(KNEE, ANKLE, 0.064, 0.042), ball([KNEE[0], KNEE[1], 0.03], [0.05, 0.05, 0.05]));
export const foot = blend(0.04, limb([0.12, 0.045, -0.03], [0.132, 0.038, 0.115], 0.042, 0.042), ball(ANKLE, [0.045, 0.06, 0.05]));
export const arm = (a: Arm): Field => blend(0.03, limb(a.shoulder, a.elbow, 0.058, 0.043), limb(a.elbow, a.wrist, 0.043, 0.031));

export interface Hand { palm: Field; fingers: Field; tip: V3; centre: V3; out: V3 }
const hand = (a: Arm, side: 1 | -1): Hand => {
  const u = unit(sub(a.wrist, a.elbow)), v = unit(cross(u, unit(a.out))), w = cross(v, u);
  const at = (along: number, wide: number, out = 0): V3 => add(add(add(a.wrist, u, along), v, wide * side), w, out);
  const palm = blend(0.02, limb(at(0, 0), at(0.03, 0), 0.03, 0.034), limb(at(0.045, -0.02), at(0.08, -0.024), 0.024, 0.021), limb(at(0.045, 0.02), at(0.08, 0.024), 0.024, 0.021));
  const long = [0.062, 0.078, 0.074, 0.056];
  const finger = long.map((n, i) => limb(at(0.092, (i - 1.5) * 0.0225), at(0.092 + n, (i - 1.5) * 0.033, 0.008), 0.0128, 0.0108));
  const thumb = limb(at(0.035, -0.034), at(0.088, -0.074, 0.012), 0.0155, 0.0125);
  return { palm, fingers: either(...finger, thumb), tip: at(0.15, 0.004, 0.012), centre: at(0.055, 0, 0.03), out: w };
};
export const HANDS = [hand(ARMS[0]!, 1), hand(ARMS[1]!, 1)];

const skull = blend(0.05, ball(HEAD, [0.168, 0.196, 0.176]), ball([0, 1.67, 0.03], [0.115, 0.1, 0.11]));
const ears = mirrored(ball([0.168, 1.735, -0.008], [0.026, 0.046, 0.034]));
const nose = ball([0, 1.722, 0.18], [0.022, 0.03, 0.03]);
/** Les cheveux : le front dégagé, une raie sur le côté, des mèches peignées. La nuque descend, les tempes s'arrêtent à l'oreille. */
const hairline: Field = ([x, y, z]) => { const t = Math.min(1, Math.max(0, (z + 0.1) / 0.24)); return 1.625 + 0.272 * t * t * (3 - 2 * t) - 0.05 * Math.max(0, 1 - Math.abs(z - 0.045) / 0.035) * (Math.abs(x) > 0.1 ? 1 : 0) - y; };
const PART = 0.075;
const combed: Field = (p) => ball([0, 1.768, -0.012], [0.186, 0.212, 0.194])(p) + 0.0035 * Math.cos(Math.atan2(p[1] - 1.72, p[0] - PART) * 22 + p[2] * 9);
const cap = both(both(combed, hairline, 0.02), (p) => -(skull(p) + 0.03));
const lock = (a: V3, b: V3, d: V3, r: number): Field => blend(0.02, limb(a, b, r * 0.8, r), limb(b, d, r, r * 0.35));
const tuft = blend(0.014, lock([0.07, 1.95, 0.07], [-0.02, 1.965, 0.12], [-0.125, 1.872, 0.135], 0.036), lock([0.075, 1.94, 0.1], [0.01, 1.935, 0.15], [-0.075, 1.866, 0.162], 0.03), lock([0.06, 1.965, 0.02], [-0.06, 1.965, 0.06], [-0.155, 1.86, 0.09], 0.034), lock([0.085, 1.945, 0.08], [0.125, 1.915, 0.1], [0.15, 1.855, 0.1], 0.026));

const sleeve = (a: Arm): Field => { const end = mix(a.shoulder, a.elbow, 0.56); return both(limb(a.shoulder, a.elbow, 0.076, 0.069), behind(end, sub(a.elbow, a.shoulder))); };
const shorts = both(both(blend(0.03, grow(ball([0, 0.9, -0.004], [0.178, 0.13, 0.122]), 0.012), mirrored(limb(HIP, KNEE, 0.116, 0.098))), behind([0, 0.955, 0], [0, 1, 0])), behind([0, 0.665, 0], [0, -1, 0]));

export const SKIN: V3 = [0.98, 0.835, 0.745], HAIR: V3 = [0.29, 0.25, 0.345], LILAC: V3 = [0.78, 0.68, 0.915], NAVY: V3 = [0.455, 0.52, 0.85], INK: V3 = [0.14, 0.15, 0.23], WHITE: V3 = [1, 1, 1];

/** Position sur le visage : la profondeur suit la courbe de la tête. */
const onFace = (x: number, y: number, lift: number): V3 => {
  let z = 0.26;
  for (let i = 0; i < 12; i++) z -= skull([x, y, z]);
  return [x, y, z + lift];
};
const brow = limb(onFace(0.035, 1.822, 0.001), onFace(0.098, 1.818, 0.001), 0.0095, 0.006);
const stache = limb(onFace(0.008, 1.689, 0.006), onFace(0.066, 1.679, 0.002), 0.013, 0.005);
export const EYE = onFace(0.064, 1.762, -0.002), MOUTH = onFace(0, 1.644, -0.004), TEETH = onFace(0, 1.657, 0);
/** Tout le visage : il ne dépend pas de la pose. */
const FACE: Solid[] = [
  solid('tete', blend(0.02, skull, ears, nose), [-0.23, 1.5, -0.23], [0.23, 1.99, 0.26], 0.0145, SKIN),
  solid('cheveux', blend(0.03, cap, tuft), [-0.24, 1.55, -0.24], [0.24, 2.05, 0.24], 0.0135, HAIR),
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

/** Le corps et ses habits de base, pour une pose des bras. */
export function dressed(arms: readonly Arm[], hands: readonly Hand[]): Solid[] {
  const shirt = both(both(blend(0.03, grow(torso, 0.016), ...arms.map(sleeve)), behind([0, 0.9, 0], [0, -1, 0])), (p) => -ball([0, 1.5, 0.02], [0.085, 0.075, 0.09])(p), 0.02);
  return [
    solid('peau', blend(0.035, torso, mirrored(leg), mirrored(foot), ...arms.map(arm), limb([0, 1.4, -0.004], [0, 1.6, 0], 0.062, 0.058)), [-0.52, -0.03, -0.2], [0.56, 1.64, 0.2], 0.021, SKIN),
    solid('haut', shirt, [-0.42, 0.88, -0.2], [0.46, 1.52, 0.2], 0.0165, LILAC),
    solid('short', shorts, [-0.28, 0.63, -0.2], [0.28, 1.0, 0.2], 0.0165, NAVY),
    ...hands.map((h) => around('main', blend(0.012, h.palm, h.fingers), h.centre, [0.15, 0.15, 0.1], 0.0072, SKIN)),
    ...FACE,
  ];
}
export const PARTS_SOLID = dressed(ARMS, HANDS);

export function buildMesh(): Mesh {
  const steps = meshSteps(PARTS_SOLID);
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
