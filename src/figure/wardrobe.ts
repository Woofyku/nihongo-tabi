import type { GarmentId } from '../domain/clothes';
import { add, around, ball, behind, blend, both, cross, either, flip, grow, limb, mirrored, mix, solid, sub, unit, type Field, type Solid, type V3 } from './fields';
import { ANKLE, ARMS, EYE, HANDS, HIP, INK, KNEE, WHITE, arm, dressed, foot, leg, torso, type Hand } from './shape';

/** La garde-robe : chaque vêtement est un volume un peu plus grand que ce qu'il couvre. Le personnage a les deux bras le long du corps. */
const LEFT = ARMS[0]!, LEFT_HAND = HANDS[0]!;
const RIGHT_HAND: Hand = { ...LEFT_HAND, palm: (p) => LEFT_HAND.palm(flip(p)), fingers: (p) => LEFT_HAND.fingers(flip(p)), centre: flip(LEFT_HAND.centre), tip: flip(LEFT_HAND.tip), out: flip(LEFT_HAND.out) };
export const mannequin = (): Solid[] => dressed([LEFT, { shoulder: flip(LEFT.shoulder), elbow: flip(LEFT.elbow), wrist: flip(LEFT.wrist), out: flip(LEFT.out) }], [LEFT_HAND, RIGHT_HAND]);

const UP: V3 = [0, 1, 0], DOWN: V3 = [0, -1, 0];
const above = (y: number): Field => behind([0, y, 0], DOWN), below = (y: number): Field => behind([0, y, 0], UP);
/** Tronc de cône ovale, pour une jupe, un bas de manteau ou de kimono. */
const flare = (top: number, bottom: number, a: [number, number], b: [number, number], folds = 0): Field => (p) => {
  const t = Math.min(1, Math.max(0, (top - p[1]) / (top - bottom))), wave = folds ? 1 + 0.045 * t * Math.cos(folds * Math.atan2(p[0], p[2])) : 1;
  const rx = (a[0] + (b[0] - a[0]) * t) * wave, rz = (a[1] + (b[1] - a[1]) * t) * wave;
  return Math.max((Math.hypot(p[0] / rx, p[2] / rz) - 1) * Math.min(rx, rz), p[1] - top, bottom - p[1]);
};
/** Manche jusqu'à `end` : 1 est le coude, 2 le poignet. */
const sleeves = (end: number, r: number, open = r): Field => {
  const stop = end > 1 ? mix(LEFT.elbow, LEFT.wrist, end - 1) : mix(LEFT.shoulder, LEFT.elbow, end);
  return mirrored(both(blend(0.03, limb(LEFT.shoulder, LEFT.elbow, r + 0.012, r), limb(LEFT.elbow, LEFT.wrist, r, open)), behind(stop, sub(LEFT.wrist, LEFT.elbow))));
};
const collarHole = ball([0, 1.505, 0.02], [0.088, 0.075, 0.095]);
const top = (thick: number, hem: number, sleeve: Field, hole: Field = collarHole): Field => both(both(blend(0.03, grow(torso, thick), sleeve), above(hem)), (p) => -hole(p), 0.02);
const ring = (o: V3, r: [number, number], tube: number, slope = 0): Field => (p) => { const x = p[0] - o[0], z = p[2] - o[2], n = Math.hypot(x / r[0], z / r[1]) || 1e-6; return Math.hypot(x - x / n, p[1] - o[1] + slope * z, z - z / n) - tube; };

/** Une pièce posée sur un tissu : une cravate, une bande, un bouton. `area` est dessinée de face, `front` la garde devant. */
const patch = (cloth: Field, lift: number, area: (x: number, y: number) => number, front = true): Field => (p) => Math.max(cloth(p) - lift, -cloth(p) - 0.02, area(p[0], p[1]), front ? -p[2] : -9);
type Area = (x: number, y: number) => number;
const disc = (x: number, y: number, r: number): Area => (a, b) => Math.hypot(a - x, b - y) - r;
const band = (from: number, to: number): Area => (_, y) => Math.max(from - y, y - to);
const stroke = (a: [number, number], b: [number, number], ra: number, rb = ra): Area => { const f = limb([a[0], a[1], 0], [b[0], b[1], 0], ra, rb); return (x, y) => f([x, y, 0]); };
const any = (...all: Area[]): Area => (x, y) => Math.min(...all.map((f) => f(x, y)));

const BODY_MIN: V3 = [-0.52, 0.8, -0.25], BODY_MAX: V3 = [0.52, 1.56, 0.28], LEGS_MIN: V3 = [-0.34, -0.03, -0.28], LEGS_MAX: V3 = [0.34, 1.04, 0.28], FRONT_MIN: V3 = [-0.2, 0.78, 0.03], FRONT_MAX: V3 = [0.2, 1.56, 0.26];
const CLOTH = 0.0165, FINE = 0.0085;
const c = (hex: number): V3 => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

const shirt = top(0.025, 0.85, sleeves(1.86, 0.074, 0.052));
const sweater = top(0.036, 0.87, sleeves(1.88, 0.082, 0.058), ball([0, 1.52, 0.012], [0.076, 0.07, 0.08]));
const coat = both(both(blend(0.05, grow(torso, 0.054), sleeves(1.9, 0.094, 0.074), flare(1.0, 0.56, [0.2, 0.16], [0.262, 0.2])), above(0.57)), (p) => -blend(0.02, ball([0, 1.5, 0.03], [0.085, 0.1, 0.12]), limb([0, 1.42, 0.2], [0, 1.3, 0.22], 0.07, 0.02))(p), 0.02);
const TRUNK = blend(0.045, grow(torso, 0.044), flare(1.1, 0.13, [0.232, 0.176], [0.215, 0.178]));
const robe = both(both(blend(0.045, grow(torso, 0.044), sleeves(1.72, 0.094, 0.13), flare(1.1, 0.13, [0.232, 0.176], [0.215, 0.178])), above(0.135)), (p) => -blend(0.02, ball([0, 1.51, 0.03], [0.078, 0.08, 0.1]), limb([0, 1.44, 0.2], [0, 1.34, 0.22], 0.055, 0.014))(p), 0.02);
const trousers = both(both(blend(0.03, grow(torso, 0.038), mirrored(blend(0.03, limb(HIP, KNEE, 0.123, 0.094), limb(KNEE, ANKLE, 0.094, 0.082)))), below(0.965)), above(0.085));
const skirt = both(blend(0.02, flare(0.985, 0.52, [0.2, 0.156], [0.3, 0.255], 14), both(grow(torso, 0.036), above(0.8))), below(0.985));
const sock = grow(blend(0.03, leg, foot), 0.009), shoe = grow(foot, 0.021);
const FINGERS = add(LEFT_HAND.centre, LEFT_HAND.out, -0.02);

const scarfArea = any(stroke([0.055, 1.46], [0.075, 1.17], 0.038));
const cherry: [number, number, number][] = [[0.09, 0.32, 0.026], [0.13, 0.42, 0.019], [-0.09, 0.27, 0.021], [0.03, 0.22, 0.016], [-0.12, 0.52, 0.017], [0.11, 0.66, 0.018], [-0.08, 1.24, 0.016]];

const WARDROBE: Record<GarmentId, () => Solid[]> = {
  boushi: () => [
    solid('chapeau', blend(0.02, both(ball([0, 1.8, -0.008], [0.205, 0.235, 0.212]), above(1.862), 0.02), ball([0, 1.868, 0], [0.315, 0.018, 0.315])), [-0.34, 1.83, -0.34], [0.34, 2.06, 0.34], 0.0125, c(0xf3d9a0)),
    solid('ruban', both(both(ball([0, 1.8, -0.008], [0.213, 0.243, 0.22]), above(1.872)), below(1.915)), [-0.24, 1.86, -0.24], [0.24, 1.93, 0.24], 0.01, c(0xe0665c)),
  ],
  megane: () => [around('lunettes', mirrored(either(
    (p) => { const x = p[0] - EYE[0], y = p[1] - EYE[1], z = p[2] - EYE[2] - 0.024; return Math.hypot(Math.hypot(x, y) - 0.045, z) - 0.0068; },
    limb([0, 1.768, EYE[2] + 0.032], [0.02, 1.768, EYE[2] + 0.026], 0.0065, 0.0065), limb([0.108, 1.768, EYE[2] + 0.022], [0.186, 1.762, 0.02], 0.0065, 0.0065), limb([0.186, 1.762, 0.02], [0.182, 1.74, -0.05], 0.0065, 0.0065))), [0, 1.765, 0.08], [0.22, 0.07, 0.16], 0.0055, INK)],
  mafuraa: () => [
    solid('echarpe', either(blend(0.03, ring([0, 1.505, 0.008], [0.096, 0.098], 0.044, 0.18), ring([0, 1.475, 0.012], [0.108, 0.108], 0.038, 0.22)), patch(grow(torso, 0), 0.078, scarfArea)), [-0.2, 1.1, -0.2], [0.2, 1.58, 0.24], 0.012, c(0x7fb08c)),
    solid('rayures', either(patch(torso, 0.083, (x, y) => Math.max(scarfArea(x, y) + 0.0005, band(1.2, 1.222)(x, y))), patch(torso, 0.083, (x, y) => Math.max(scarfArea(x, y) + 0.0005, band(1.245, 1.262)(x, y)))), [0, 1.17, 0.05], [0.15, 1.29, 0.24], 0.0065, c(0xf6ecd2)),
  ],
  nekutai: () => [solid('cravate', either(patch(grow(torso, 0.022), 0.022, any(stroke([0, 1.445], [0, 1.43], 0.03, 0.018), (x, y) => Math.max(Math.abs(x) - (0.017 + (1.42 - y) * 0.075), y - 1.43, 1.13 - y + Math.abs(x) * 0.8))), both(ring([0, 1.478, 0.004], [0.084, 0.084], 0.0105, 0.16), (p) => 0.03 - p[1] + 1.4)), FRONT_MIN.map((v, i) => (i === 2 ? -0.12 : v)) as V3, FRONT_MAX, FINE, c(0xd9574f))],
  shatsu: () => [
    solid('chemise', shirt, BODY_MIN, BODY_MAX, CLOTH, c(0xf4f6ff)),
    solid('col', both(blend(0.012, ring([0, 1.478, 0.002], [0.083, 0.08], 0.017, 0.12), mirrored(limb([0.03, 1.452, 0.094], [0.072, 1.408, 0.128], 0.017, 0.011))), (p) => 0.014 - Math.hypot(p[0], Math.max(0, p[2] < 0 ? 1 : 0))), [-0.13, 1.37, -0.12], [0.13, 1.53, 0.17], FINE, c(0xdfe5fb)),
    solid('boutons', patch(shirt, 0.008, any(...[1.33, 1.22, 1.11, 1.0, 0.9].map((y) => disc(0, y, 0.0105)))), [-0.03, 0.87, 0.06], [0.03, 1.36, 0.2], 0.0058, c(0x8c97d6)),
  ],
  seetaa: () => [
    solid('pull', sweater, BODY_MIN, BODY_MAX, CLOTH, c(0xee9079)), solid('col', ring([0, 1.478, 0.004], [0.08, 0.08], 0.022, 0.14), [-0.13, 1.41, -0.13], [0.13, 1.54, 0.14], 0.011, c(0xe07a63)),
    solid('bandes', either(patch(grow(torso, 0.036), 0.006, band(1.2, 1.232), false), patch(grow(torso, 0.036), 0.006, band(1.255, 1.27), false)), [-0.25, 1.17, -0.2], [0.25, 1.3, 0.2], 0.0095, c(0xfdf1e4)),
  ],
  kooto: () => [
    solid('manteau', coat, [-0.54, 0.54, -0.26], [0.54, 1.56, 0.29], 0.018, c(0xd3a878)),
solid('revers', blend(0.015, ring([0, 1.475, 0], [0.106, 0.1], 0.025, 0.16), mirrored(limb([0.045, 1.452, 0.118], [0.105, 1.385, 0.155], 0.028, 0.016))), [-0.18, 1.33, -0.17], [0.18, 1.56, 0.22], 0.0105, c(0xbf9161)),
    solid('fermeture', patch(coat, 0.004, (x, y) => Math.max(Math.abs(x) - 0.005, y - 1.24)), [-0.02, 0.56, 0.08], [0.02, 1.26, 0.28], 0.0075, c(0xb0855a)),
    solid('boutons', patch(coat, 0.013, any(...[1.17, 1.02, 0.87, 0.72].map((y) => disc(-0.045, y, 0.0165)))), [-0.08, 0.68, 0.08], [-0.01, 1.2, 0.28], 0.007, c(0x6d5342)),
  ],
  kimono: () => [
    solid('kimono', robe, [-0.62, 0.1, -0.27], [0.62, 1.56, 0.3], 0.0185, c(0x5b69b8)),
    // Le côté gauche passe par-dessus le droit : le grand bord part de l'épaule gauche, à droite pour qui regarde.
    solid('col', either(patch(robe, 0.013, any(stroke([-0.058, 1.47], [-0.012, 1.3], 0.0165), stroke([0.058, 1.47], [-0.055, 1.17], 0.0165)))), [-0.12, 1.13, -0.03], [0.12, 1.53, 0.25], FINE, c(0xfaf3ea)),
    solid('bord', patch(robe, 0.005, (x, y) => Math.max(Math.abs(x + 0.075) - 0.0055, y - 1.0)), [-0.1, 0.1, -0.03], [-0.05, 1.03, 0.26], 0.008, c(0x424e97)),
    solid('fleurs', patch(robe, 0.005, any(...cherry.map(([x, y, r]) => disc(x, y, r)))), [-0.17, 0.18, 0.05], [0.17, 1.28, 0.26], 0.0085, c(0xf7c6d2)),
    solid('obi', patch(TRUNK, 0.016, band(1.0, 1.15), false), [-0.29, 0.97, -0.24], [0.29, 1.18, 0.25], 0.0125, c(0xf2c766)),
    solid('cordon', patch(TRUNK, 0.024, band(1.066, 1.084), false), [-0.29, 1.04, -0.25], [0.29, 1.11, 0.26], 0.0095, c(0xd9574f)),
    solid('noeud', blend(0.02, ball([0, 1.09, -0.225], [0.1, 0.085, 0.04])), [-0.13, 0.98, -0.29], [0.13, 1.2, -0.16], 0.0125, c(0xe9b84f)),
  ],
  zubon: () => [
    solid('pantalon', trousers, LEGS_MIN, LEGS_MAX, CLOTH, c(0x58648f)),
    solid('ceinture', patch(trousers, 0.007, band(0.925, 0.96), false), [-0.26, 0.9, -0.21], [0.26, 0.985, 0.2], 0.0095, c(0x6d5342)),
    solid('boucle', patch(trousers, 0.014, (x, y) => Math.max(Math.abs(x) - 0.021, Math.abs(y - 0.943) - 0.016)), [-0.04, 0.91, -0.03], [0.04, 0.99, 0.21], 0.0065, c(0xf2c766)),
  ],
  sukaato: () => [solid('jupe', skirt, [-0.36, 0.49, -0.31], [0.36, 1.01, 0.31], 0.0145, c(0xe88ba4)), solid('ceinture', patch(grow(torso, 0.036), 0.01, band(0.95, 0.985), false), [-0.26, 0.93, -0.21], [0.26, 1.01, 0.2], 0.0095, c(0xd06d89))],
  kutsushita: () => [
    solid('chaussettes', mirrored(both(sock, below(0.32))), [-0.23, -0.03, -0.11], [0.23, 0.35, 0.2], 0.0115, c(0xfbfbff)),
    solid('rayures', mirrored(patch(grow(leg, 0.009), 0.005, any(band(0.262, 0.28), band(0.292, 0.308)), false)), [-0.21, 0.24, -0.09], [0.21, 0.33, 0.1], 0.0075, c(0xe0665c)),
  ],
  kutsu: () => [
    solid('chaussures', mirrored(both(shoe, below(0.112))), [-0.23, -0.04, -0.13], [0.23, 0.14, 0.21], 0.0115, c(0x8a5f49)),
    solid('semelles', mirrored(both(grow(foot, 0.027), below(0.012))), [-0.24, -0.06, -0.14], [0.24, 0.03, 0.22], 0.0105, c(0xfdf6ec)),
    solid('lacets', mirrored(either(limb([0.108, 0.098, 0.066], [0.152, 0.098, 0.066], 0.0075, 0.0075), limb([0.11, 0.09, 0.094], [0.154, 0.09, 0.094], 0.0075, 0.0075))), [-0.18, 0.06, 0.03], [0.18, 0.12, 0.12], 0.0062, c(0xfdf6ec)),
  ],
  tebukuro: () => {
    const u = unit(sub(LEFT.wrist, LEFT.elbow)), cuff = limb(add(LEFT.wrist, u, -0.052), add(LEFT.wrist, u, 0.01), 0.047, 0.04), glove = blend(0.02, grow(LEFT_HAND.palm, 0.011), cuff), whole = either(blend(0.012, glove, grow(LEFT_HAND.fingers, 0.0085)));
    return [whole, (p: V3) => whole(flip(p))].map((f, i) => around('gants', f, i ? flip(FINGERS) : FINGERS, [0.17, 0.2, 0.13], 0.0082, c(0xe0665c)));
  },
  tokei: () => {
    // Au poignet gauche, donc à droite pour qui regarde.
    const [e, w] = [flip(LEFT.elbow), flip(LEFT.wrist)], u = unit(sub(w, e)), o = mix(e, w, 0.93), out = unit(cross(u, cross([0.35, 0, 1], u))), face = add(o, out, 0.048);
    const strap: Field = both((p) => arm({ ...LEFT, shoulder: flip(LEFT.shoulder), elbow: e, wrist: w })(p) - 0.02, (p) => Math.abs((p[0] - o[0]) * u[0] + (p[1] - o[1]) * u[1] + (p[2] - o[2]) * u[2]) - 0.013);
    const dial = (r: number, half: number, lift: number): Field => { const q = add(face, out, lift); return (p) => { const v = sub(p, q), h = v[0] * out[0] + v[1] * out[1] + v[2] * out[2]; return Math.max(Math.hypot(...add(v, out, -h)) - r, Math.abs(h) - half); }; };
    const r: V3 = [0.09, 0.07, 0.09];
    return [around('bracelet', either(strap, dial(0.034, 0.011, 0)), o, r, 0.0068, c(0x6d5342)), around('cadran', dial(0.027, 0.004, 0.0115), face, [0.05, 0.05, 0.05], 0.0046, WHITE),
      around('aiguilles', (p) => Math.max(either(limb(add(face, out, 0.015), add(add(face, out, 0.015), u, -0.02), 0.0032, 0.0028), limb(add(face, out, 0.015), add(add(face, out, 0.015), cross(u, out), 0.014), 0.0032, 0.0028))(p)), face, [0.04, 0.04, 0.04], 0.0032, INK)];
  },
};
export const garmentSolids = (id: GarmentId): Solid[] => WARDROBE[id]();

/** D'où arrive chaque vêtement. */
export const ENTRY: Record<GarmentId, V3> = {
  boushi: [0, 0.3, 0], megane: [0, 0, 0.35], mafuraa: [0, 0.25, 0], nekutai: [0, 0, 0.3], shatsu: [0, 0.28, 0], seetaa: [0, 0.28, 0], kooto: [0, 0.2, -0.25], kimono: [0, 0.2, -0.25],
  zubon: [0, -0.28, 0], sukaato: [0, -0.28, 0], kutsushita: [0, -0.16, 0], kutsu: [0, -0.16, 0.05], tebukuro: [0, -0.22, 0], tokei: [0.12, -0.12, 0],
};
