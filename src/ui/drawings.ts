import type { ADJ_SCENES } from '../domain/pack';
import type { Shape } from './dom';

/** Un dessin original par adjectif. Cadre de 160 × 104, sol vers y = 92. Les contraires partagent la même mise en scène. */
type Id = (typeof ADJ_SCENES)[number];
type S = Shape[];

const INK = '#23273a', HAIR = '#4a4058', SKIN = '#f7d5c0', WHITE = '#fff', GREY = '#c9ccda', PALE = '#e4e6f0', LIGHT = '#dde7ff', BLUE = '#c3d2fa', DEEP = '#9db1f0', NAVY = '#7484d8';
const LILAC = '#bfa6e2', MAUVE = '#dccbf2', PEACH = '#f2a07e', RED = '#e0685f', YELLOW = '#f6cf6b', SAGE = '#bcd6b0', GREEN = '#8fb27c', BROWN = '#c4966f', DARK = '#3b4068';

const f = (d: string, fill: string): Shape => ['path', { d, fill }];
const l = (d: string, stroke: string, w = 3): Shape => ['path', { d, fill: 'none', stroke, 'stroke-width': String(w), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }];
const c = (x: number, y: number, r: number, fill: string): Shape => ['circle', { cx: String(x), cy: String(y), r: String(r), fill }];
const e = (x: number, y: number, rx: number, ry: number, fill: string): Shape => ['ellipse', { cx: String(x), cy: String(y), rx: String(rx), ry: String(ry), fill }];
const t = (x: number, y: number, size: number, text: string, fill = INK): Shape => ['text', { x: String(x), y: String(y), 'font-size': String(size), 'font-weight': '600', 'text-anchor': 'middle', fill }, text];
const box = (x: number, y: number, w: number, hgt: number, fill: string, r = 4): Shape =>
  f(`M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${hgt - 2 * r}q0 ${r}-${r} ${r}h-${w - 2 * r}q-${r} 0-${r}-${r}v-${hgt - 2 * r}q0-${r} ${r}-${r}z`, fill);
const back = (fill: string): Shape => f('M0 0h160v104H0z', fill);
/** Élément de comparaison, estompé. */
const ghost = (s: S): S => s.map(([tag, a, text]): Shape => {
  const faded = { ...a, ...(a['stroke'] ? { stroke: '#d5d8e6' } : { fill: a['fill'] === WHITE ? '#f0f1f7' : '#e0e2ed' }) };
  return text ? [tag, faded, text] : [tag, faded];
});

const star = (x: number, y: number, s = 7, fill = YELLOW): Shape => f(`M${x} ${y - s}q${s * 0.2} ${s * 0.8} ${s} ${s}q-${s * 0.8} ${s * 0.2}-${s} ${s}q-${s * 0.2}-${s * 0.8}-${s}-${s}q${s * 0.8}-${s * 0.2} ${s}-${s}z`, fill);
const heart = (x: number, y: number, s = 6, fill = RED): Shape => f(`M${x} ${y + s}q-${s * 1.5}-${s}-${s * 1.3}-${s * 1.7}q${s * 0.5}-${s * 0.9} ${s * 1.3} 0q${s * 0.8}-${s * 0.9} ${s * 1.3} 0q${s * 0.2} ${s * 0.7}-${s * 1.3} ${s * 1.7}z`, fill);
const drop = (x: number, y: number, s = 4, fill = '#7fb4e6'): Shape => f(`M${x} ${y - s * 1.4}q${s * 1.5} ${s * 1.8} 0 ${s * 2.4}q-${s * 1.5}-${s * 0.6} 0-${s * 2.4}z`, fill);
const snow = (x: number, y: number, s = 5): Shape => l(`M${x - s} ${y}h${2 * s}M${x - s / 2} ${y - s * 0.87}l${s} ${s * 1.74}M${x + s / 2} ${y - s * 0.87}l-${s} ${s * 1.74}`, DEEP, 1.8);
const tune = (x: number, y: number, fill = NAVY): S => [e(x, y, 3.6, 2.8, fill), l(`M${x + 3} ${y}v-12l6 3`, fill, 2)];
const cross = (x: number, y: number, s: number, color = RED, w = 5): Shape => l(`M${x - s} ${y - s}l${2 * s} ${2 * s}M${x + s} ${y - s}l-${2 * s} ${2 * s}`, color, w);
const tick = (x: number, y: number, s: number, color = GREEN, w = 5): Shape => l(`M${x - s} ${y}l${s * 0.75} ${s * 0.8} ${s * 1.3}-${s * 1.7}`, color, w);
const sun = (x: number, y: number, r: number): S => [
  l([0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i * Math.PI) / 4, p = (k: number): string => `${(x + Math.cos(a) * r * k).toFixed(1)} ${(y + Math.sin(a) * r * k).toFixed(1)}`; return `M${p(1.4)}L${p(1.75)}`; }).join(''), YELLOW), c(x, y, r, YELLOW),
];
const moon = (x: number, y: number, r: number): Shape => f(`M${x} ${y - r}a${r} ${r} 0 1 0 ${r} ${r * 1.2}a${r * 0.85} ${r * 0.85} 0 0 1-${r}-${r * 1.2}z`, YELLOW);
const across = (x1: number, x2: number, y: number, color = PEACH): Shape => l(`M${x1} ${y}H${x2}M${x1 + 6} ${y - 5}l-6 5 6 5M${x2 - 6} ${y - 5}l6 5-6 5`, color, 2.5);
const upright = (x: number, y1: number, y2: number, color = PEACH): Shape => l(`M${x} ${y1}V${y2}M${x - 5} ${y1 + 6}l5-6 5 6M${x - 5} ${y2 - 6}l5 6 5-6`, color, 2.5);
const ground = (color = SAGE): Shape => l('M8 94H152', color, 4);

type Mood = 'smile' | 'laugh' | 'sad' | 'flat' | 'yuck' | 'sleep' | 'worry' | 'love' | 'cool' | 'wise';
function face(x: number, y: number, r: number, mood: Mood, hair = true, skin = SKIN): S {
  const w = Math.max(1.5, r * 0.13), ex = r * 0.38, ey = y + r * 0.02;
  const dots: S = [c(x - ex, ey, r * 0.12, INK), c(x + ex, ey, r * 0.12, INK)];
  const arcs = (k: number): Shape => l(`M${x - ex - r * 0.18} ${ey}q${r * 0.18}-${r * k} ${r * 0.36} 0M${x + ex - r * 0.18} ${ey}q${r * 0.18}-${r * k} ${r * 0.36} 0`.replaceAll('--', ' '), INK, w);
  const mouth = (bend: number, wide = 0.36, my = 0.42): Shape => l(`M${x - r * wide} ${y + r * my}q${r * wide} ${r * bend} ${r * wide * 2} 0`, INK, w);
  const brows = l(`M${x - ex - r * 0.2} ${ey - r * 0.22}l${r * 0.34}-${r * 0.14}M${x + ex + r * 0.2} ${ey - r * 0.22}l-${r * 0.34}-${r * 0.14}`, INK, w * 0.8);
  const grin = f(`M${x - r * 0.4} ${y + r * 0.3}h${r * 0.8}q-${r * 0.05} ${r * 0.48}-${r * 0.4} ${r * 0.48}t-${r * 0.4}-${r * 0.48}z`, '#8d3b46');
  const parts: Record<Mood, S> = {
    smile: [...dots, mouth(0.38)], laugh: [arcs(0.34), grin], sad: [...dots, brows, mouth(-0.34, 0.3, 0.56)], flat: [...dots, mouth(0, 0.25, 0.46)],
    yuck: [l(`M${x - ex - r * 0.16} ${ey - r * 0.14}l${r * 0.3} ${r * 0.14}-${r * 0.3} ${r * 0.14}M${x + ex + r * 0.16} ${ey - r * 0.14}l-${r * 0.3} ${r * 0.14} ${r * 0.3} ${r * 0.14}`, INK, w), mouth(-0.34, 0.32, 0.56)],
    sleep: [arcs(-0.24), mouth(0.12, 0.14, 0.46)], worry: [...dots, brows, l(`M${x - r * 0.34} ${y + r * 0.5}q${r * 0.17}-${r * 0.24} ${r * 0.34} 0t${r * 0.34} 0`, INK, w)],
    love: [heart(x - ex, ey, r * 0.2), heart(x + ex, ey, r * 0.2), grin], cool: [f(`M${x - r * 0.78} ${ey - r * 0.2}h${r * 1.56}l-${r * 0.12} ${r * 0.4}h-${r * 0.5}l-${r * 0.16}-${r * 0.28}-${r * 0.16} ${r * 0.28}h-${r * 0.5}z`, INK), mouth(0.3, 0.3, 0.46)],
    wise: [...dots, ['circle', { cx: String(x - ex), cy: String(ey), r: String(r * 0.28), fill: 'none', stroke: INK, 'stroke-width': String(w * 0.8) }], ['circle', { cx: String(x + ex), cy: String(ey), r: String(r * 0.28), fill: 'none', stroke: INK, 'stroke-width': String(w * 0.8) }], l(`M${x - r * 0.1} ${ey}h${r * 0.2}`, INK, w * 0.8), mouth(0.1, 0.24, 0.52)],
  };
  return [c(x, y, r, skin), ...(hair ? [f(`M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0q-${r * 0.3}-${r * 0.5}-${r}-${r * 0.5}t-${r} ${r * 0.5}z`, HAIR)] : []), ...parts[mood]];
}
/** Personnage debout ; `y` est le centre de la tête, `arms` un tracé libre. */
const person = (x: number, y: number, color: string, mood: Mood, arms = '', legs = false, skin = SKIN): S => [
  ...(legs ? [l(`M${x - 6} ${y + 36}V${y + 50}M${x + 6} ${y + 36}V${y + 50}`, HAIR, 6)] : []),
  f(`M${x - 14} ${y + 40}v-14a14 14 0 0 1 28 0v14z`, color), ...(arms ? [l(arms, color, 7)] : []), ...face(x, y, 12, mood, true, skin),
];
const hands = (...at: [number, number][]): S => at.map(([x, y]) => c(x, y, 4, SKIN));

const dog = (x: number, y: number, k: number): S => [
  l(`M${x + 14 * k} ${y - 10 * k}q${14 * k}-${2 * k} ${12 * k}-${14 * k}`, '#b98055', 6 * k), e(x, y - 19 * k, 17 * k, 19 * k, '#d9a679'), e(x - 9 * k, y - 4 * k, 8 * k, 4.5 * k, '#fbe9d8'), e(x + 9 * k, y - 4 * k, 8 * k, 4.5 * k, '#fbe9d8'),
  c(x, y - 48 * k, 17 * k, '#d9a679'), e(x - 17 * k, y - 45 * k, 6 * k, 13 * k, '#b98055'), e(x + 17 * k, y - 45 * k, 6 * k, 13 * k, '#b98055'), e(x, y - 42 * k, 9 * k, 7 * k, '#fbe9d8'),
  e(x, y - 45 * k, 3.2 * k, 2.4 * k, INK), c(x - 7 * k, y - 52 * k, 2 * k, INK), c(x + 7 * k, y - 52 * k, 2 * k, INK),
];
const car = (color: string): S => [
  f('M24 78v-15q0-7 8-8l16-3 13-18q3-4 9-4h28q6 0 10 5l13 17 11 3q8 2 8 10v13z', color), f('M58 51l9-13q2-3 6-3h9v16zM88 35h9q4 0 6 3l10 13h-25z', LIGHT),
  c(52, 79, 12, INK), c(52, 79, 5, GREY), c(114, 79, 12, INK), c(114, 79, 5, GREY),
];
const front = (x: number, y: number, k: number, color = PEACH): S => [
  f(`M${x - 12 * k} ${y - 14 * k}l${4 * k}-${11 * k}h${16 * k}l${4 * k} ${11 * k}z`, LIGHT), box(x - 16 * k, y - 15 * k, 32 * k, 13 * k, color, 4 * k),
  c(x - 10 * k, y - 9 * k, 2.5 * k, '#fff3c4'), c(x + 10 * k, y - 9 * k, 2.5 * k, '#fff3c4'), box(x - 14 * k, y - 3 * k, 7 * k, 5 * k, INK, 1.5 * k), box(x + 7 * k, y - 3 * k, 7 * k, 5 * k, INK, 1.5 * k),
];
const pencil = (x: number, y: number, w: number): S => [
  box(x, y, 14, 18, PEACH, 3), f(`M${x + 8} ${y}h${w - 28}v18h-${w - 28}z`, YELLOW), f(`M${x + 8} ${y + 6}h${w - 28}v6h-${w - 28}z`, '#eabb4c'), f(`M${x + w - 20} ${y}l20 9-20 9z`, SKIN), f(`M${x + w - 7} ${y + 6}l7 3-7 3z`, INK),
];
const shirt = (x: number, y: number, color: string): S => [f(`M${x - 14} ${y}l-20 10 8 17 9-4v32h34v-32l9 4 8-17-20-10q-14 9-28 0z`, color), l(`M${x - 14} ${y}q14 9 28 0`, WHITE, 2.5)];
const tag = (x: number, y: number, text: string, color: string): S => { const w = text.length * 8 + 14; return [box(x - w / 2, y, w, 22, WHITE, 6), c(x - w / 2 + 6, y + 11, 2, GREY), t(x + 3, y + 16, 13, text, color)]; };
const coins = (x: number, y: number, n: number): S => Array.from({ length: n }, (_, i) => [e(x, y - i * 7, 13, 5, '#dcae45'), e(x, y - i * 7 - 3, 13, 5, YELLOW)]).flat();
const tower = (x: number, hgt: number, color: string): S => [
  box(x, 94 - hgt, 38, hgt, color, 3), ...Array.from({ length: Math.floor((hgt - 14) / 13) }, (_, i) => f(`M${x + 6} ${102 - hgt + i * 13}h7v7h-7zM${x + 16} ${102 - hgt + i * 13}h7v7h-7zM${x + 26} ${102 - hgt + i * 13}h7v7h-7z`, WHITE)), f(`M${x + 14} 84h10v10h-10z`, DARK),
];
const tv = (fun: boolean): S => [
  l('M36 16l12 12 14-14', GREY, 3), box(12, 26, 76, 54, NAVY, 9), box(18, 32, 64, 42, fun ? '#fff3cf' : PALE, 6), l('M32 84h36', NAVY, 5),
  ...(fun ? [...face(50, 54, 15, 'laugh', false, PEACH), c(50, 53, 3.5, RED), star(28, 42, 5, NAVY), star(73, 64, 5, NAVY)] : [l('M28 46h44M28 54h44M28 62h26', GREY, 3)]),
];
const house = (x: number, y: number, k: number): S => [f(`M${x - 24 * k} ${y}v-${34 * k}h${48 * k}v${34 * k}z`, BLUE), f(`M${x - 31 * k} ${y - 32 * k}l${31 * k}-${25 * k} ${31 * k} ${25 * k}z`, NAVY), f(`M${x - 7 * k} ${y}v-${19 * k}h${14 * k}v${19 * k}z`, WHITE)];
const paper = (mark: string, color: string): S => [f('M46 8h68v88h-68z', WHITE), l('M46 8h68v88h-68z', GREY, 2), t(80, 34, 24, mark, color), l('M56 50h32M56 63h32M56 76h32', GREY, 3)];
const clock = (x: number, y: number, r: number, hour: number): S => {
  const a = ((hour * 30 - 90) * Math.PI) / 180;
  return [c(x - r * 0.7, y - r * 0.85, r * 0.3, PEACH), c(x + r * 0.7, y - r * 0.85, r * 0.3, PEACH), l(`M${x - r * 0.6} ${y + r * 0.9}l-5 6M${x + r * 0.6} ${y + r * 0.9}l5 6`, PEACH, 4), c(x, y, r, PEACH), c(x, y, r * 0.82, WHITE),
    l(`M${x} ${y}V${y - r * 0.6}`, INK, 3), l(`M${x} ${y}L${(x + Math.cos(a) * r * 0.42).toFixed(1)} ${(y + Math.sin(a) * r * 0.42).toFixed(1)}`, INK, 4), c(x, y, 2.5, INK)];
};
const tree = (x: number, w: number): S => [f(`M${x - w / 2} 94q${w * 0.2}-20 ${w * 0.08}-46h${w * 0.84}q-${w * 0.12} 26 ${w * 0.08} 46z`, BROWN), c(x - 16, 36, 17, GREEN), c(x + 16, 36, 17, GREEN), c(x, 26, 20, '#a3c491')];
const apple = (x: number, y: number, k: number): S => [f(`M${x} ${y - 8 * k}q-${12 * k}-${7 * k}-${15 * k} ${5 * k}q0 ${17 * k} ${11 * k} ${18 * k}l${4 * k}-${2 * k} ${4 * k} ${2 * k}q${11 * k}-${1 * k} ${11 * k}-${18 * k}q-${3 * k}-${12 * k}-${15 * k}-${5 * k}z`, RED), l(`M${x} ${y - 8 * k}q0-${7 * k} ${4 * k}-${9 * k}`, BROWN, 2.5 * k)];
const books = (x: number, y: number, thick: number, color: string): S => [box(x, y - thick, 58, thick, color, 3), f(`M${x + 6} ${y - thick + 3}h52v${thick - 6}h-52z`, WHITE), ...(thick > 14 ? [l(Array.from({ length: Math.floor((thick - 8) / 5) }, (_, i) => `M${x + 10} ${y - thick + 7 + i * 5}h44`).join(''), PALE, 1.5)] : [])];
const bulb = (on: boolean): S => [...(on ? [l('M80 6V0M46 20l-7-7M114 20l7-7M34 50h-11M126 50h11M48 78l-7 6M112 78l7 6', YELLOW, 4)] : []), f('M80 16a30 30 0 0 0-17 55q3 3 3 9h28q0-6 3-9a30 30 0 0 0-17-55z', on ? '#ffe08a' : '#565c86'), box(67, 82, 26, 13, on ? GREY : '#6d739d', 4), l('M72 52l5 8 6-10 5 9', on ? '#d99a2b' : '#7c82ab', 2.5)];
const weight = (x: number, y: number, k: number, text: string): S => [l(`M${x - 9 * k} ${y - 36 * k}q${9 * k}-${17 * k} ${18 * k} 0`, DARK, 6 * k), f(`M${x - 17 * k} ${y - 36 * k}h${34 * k}l${9 * k} ${36 * k}h-${52 * k}z`, DARK), t(x, y - 12 * k, 13 * k, text, WHITE)];
const easel = (good: boolean): S => [l('M84 94l12-30M132 94l-12-30M108 12v12', BROWN, 4), box(82, 18, 52, 50, WHITE, 3), l('M82 18h52v50h-52z', BROWN, 2.5),
  ...(good ? [l('M108 62V44', GREEN, 3), f('M108 56q10-1 11-9q-9 0-11 9z', GREEN), ...[0, 1, 2, 3, 4].map((i) => c(108 + 8 * Math.cos(i * 1.257 - 1.57), 35 + 8 * Math.sin(i * 1.257 - 1.57), 5.5, PEACH)), c(108, 35, 4.5, YELLOW), star(146, 18)] : [l('M90 58q4-34 12-14t9-8 4 18-14 2 20-22', NAVY, 2.5), l('M90 28h9M116 60l8-5', RED, 2.5)])];
const cake = (x: number, y: number): S => [f(`M${x - 18} ${y}v-18h36v18z`, '#fbe3b5'), f(`M${x - 18} ${y - 12}h36v5h-36z`, PEACH), f(`M${x - 18} ${y - 18}q0-6 6-6h24q6 0 6 6z`, WHITE), c(x, y - 27, 5, RED), e(x, y + 2, 26, 3, GREY)];
const flower = (x: number, y: number, color = PEACH): S => [l(`M${x} ${y}V${y + 26}`, GREEN, 3), f(`M${x} ${y + 20}q10-1 11-9q-10 0-11 9z`, GREEN), ...[0, 1, 2, 3, 4].map((i) => c(x + 6 * Math.cos(i * 1.257 - 1.57), y + 6 * Math.sin(i * 1.257 - 1.57), 4.2, color)), c(x, y, 3.5, YELLOW)];
const flag = (x: number, y: number, text: string, color: string): S => [c(x, y, 13, color), t(x, y + 5, 14, text, WHITE)];
const stains: S = [e(70, 52, 8, 6, BROWN), e(88, 66, 6, 7, '#a8794f'), e(78, 40, 4, 3, '#a8794f'), l('M44 22q-5-5 0-10t0-10M112 22q5-5 0-10t0-10', '#b9b06a', 2.5), ...[[126, 40], [34, 50], [122, 78]].flatMap(([x, y]): S => [e(x! - 4, y! - 4, 4, 2.5, GREY), e(x! + 4, y! - 4, 4, 2.5, GREY), c(x!, y!, 3, INK)])];

const DRAWINGS: Record<Id, () => S> = {
  ookii: () => [ground(), ...ghost(dog(128, 93, 0.45)), ...dog(62, 93, 1.28)],
  chiisai: () => [ground(), ...ghost(dog(62, 93, 1.28)), ...dog(128, 93, 0.45)],
  atarashii: () => [ground(GREY), ...car(RED), l('M34 62h14', '#f6b7a9', 3), star(28, 30, 10), star(134, 26, 12), star(86, 16, 7)],
  furui: () => [ground(GREY), ...car('#b7a58f'), l('M66 36l8 8-6 6', INK, 1.5), f('M92 60h16v12h-16z', '#9c8871'), l('M94 62l3 3M103 62l3 3M94 68l3 3', WHITE, 1.5), c(16, 66, 6, GREY), c(9, 54, 8, PALE), c(18, 42, 6, PALE), l('M132 62l8 6', INK, 2)],
  atsui: () => [...sun(130, 26, 14), ...person(64, 44, BLUE, 'worry', 'M76 72L100 70', false, '#f5b59c'), f('M100 72l-3 16h6l1-16z', BROWN), c(103, 60, 14, PEACH), l('M95 56l16 8M103 47v26', '#f7c3ab', 2), drop(44, 36), drop(42, 54), drop(84, 34)],
  samui: () => [...person(80, 46, NAVY, 'worry', 'M68 76l22-4M92 76l-22-4', false, '#e6dcea'), f('M66 40a14 14 0 0 1 28 0z', PEACH), box(64, 37, 32, 7, '#f7c3ab', 3), c(80, 23, 5, '#f7c3ab'), box(66, 58, 28, 8, PEACH, 4), snow(28, 24, 7), snow(130, 34, 8), snow(36, 66, 6), snow(122, 76, 6), l('M52 48q-5 5 0 10M108 48q5 5 0 10', DEEP, 2)],
  atsui2: () => [e(76, 92, 42, 5, PALE), l('M102 56q18-1 16 12t-20 9', PEACH, 6), f('M46 48h58v18q0 22-20 22h-18q-20 0-20-22z', PEACH), e(75, 48, 29, 6, '#7a4b36'), l('M60 36q-6-7 0-13t0-13M76 36q-6-7 0-13t0-13M92 36q-6-7 0-13t0-13', RED, 3.5)],
  tsumetai: () => [f('M54 24h52l-7 68h-38z', LIGHT), f('M57 42h46l-5 47h-36z', '#9fd0ea'), f('M66 48l14-4 4 14-14 4zM84 60l13 3-3 13-13-3zM66 70l12 1-1 12-12-1z', WHITE), l('M88 58L100 14l12-5', PEACH, 5), snow(34, 34, 8), snow(128, 58, 8), drop(48, 70, 3), drop(110, 82, 3)],
  muzukashii: () => [box(8, 12, 92, 52, '#5f7f6d', 5), t(54, 34, 15, 'x² ÷ 7 = ?', WHITE), t(54, 54, 15, '√ 93 − 5y', WHITE), ...person(126, 54, LILAC, 'worry', 'M116 82L112 66'), ...hands([113, 64]), t(148, 34, 22, '?', PEACH)],
  yasashii: () => [box(8, 12, 92, 52, '#5f7f6d', 5), t(54, 45, 18, '1 + 1 = 2', WHITE), ...person(126, 54, LILAC, 'laugh', 'M116 82L106 70M136 82L148 62'), ...hands([148, 60]), star(146, 30)],
  tsuyoi: () => [ground(GREY), l('M30 20h100', DARK, 4), box(20, 4, 12, 32, DARK), box(34, 9, 7, 22, NAVY, 3), box(128, 4, 12, 32, DARK), box(119, 9, 7, 22, NAVY, 3), ...person(80, 44, RED, 'smile', 'M69 70L56 44 60 24M91 70L104 44 100 24', true), ...hands([60, 21], [100, 21])],
  yowai: () => [ground(GREY), ...person(80, 34, DEEP, 'worry', 'M69 62L64 76M91 62L96 76', false, '#efe0dc'), l('M74 72V88M86 72V88', HAIR, 5), l('M36 82h88', DARK, 3), box(28, 72, 9, 20, DARK, 3), box(123, 72, 9, 20, DARK, 3), ...hands([64, 80], [96, 80]), drop(58, 28), drop(103, 30), drop(56, 44, 3)],
  nagai: () => [...pencil(14, 26, 132), across(14, 146, 58), ...ghost(pencil(14, 74, 50))],
  mijikai: () => [...ghost(pencil(14, 26, 132)), ...pencil(14, 66, 50), across(14, 64, 95)],
  takai: () => [...shirt(54, 28, LILAC), star(54, 60, 8), ...tag(56, 4, '¥50000', RED), ...coins(118, 92, 10)],
  yasui: () => [...shirt(54, 28, LILAC), ...tag(54, 4, '¥100', GREEN), ...coins(118, 92, 1)],
  takai2: () => [ground(), ...ghost(tower(104, 32, NAVY)), ...tower(40, 86, NAVY), upright(24, 9, 93)],
  hikui: () => [ground(), ...ghost(tower(40, 86, NAVY)), ...tower(104, 32, NAVY), upright(152, 63, 93)],
  omoshiroi: () => [...tv(true), ...person(122, 54, SAGE, 'laugh', 'M112 84l-10-8'), t(140, 32, 13, 'ha', PEACH), t(106, 28, 11, 'ha', PEACH)],
  tsumaranai: () => [...tv(false), ...person(122, 56, SAGE, 'sleep'), t(140, 40, 15, 'z', DEEP), t(149, 26, 12, 'z', DEEP)],
  oishii: () => [...face(80, 40, 29, 'laugh'), c(60, 50, 5, '#f4b7a4'), c(100, 50, 5, '#f4b7a4'), f('M44 76h72q-4 22-36 22t-36-22z', NAVY), e(80, 76, 36, 6, WHITE), heart(28, 30, 7), heart(132, 24, 9), heart(138, 56, 5)],
  mazui: () => [...face(80, 40, 29, 'yuck', true, '#d5dfae'), f('M44 76h72q-4 22-36 22t-36-22z', NAVY), e(80, 76, 36, 6, '#9a8fb0'), c(68, 74, 3, '#7b6f94'), c(90, 76, 4, '#7b6f94'), l('M26 60q-6-8 0-15t0-15M134 60q6-8 0-15t0-15', '#a9b26a', 3)],
  tooi: () => [f('M0 58h160v46H0z', '#e3efdc'), f('M28 104q50-22 92-46h8q-24 26-44 46z', PALE), ...house(126, 58, 0.36), ...person(34, 46, PEACH, 'smile'), l('M52 74L112 54', PEACH, 2.5), t(84, 48, 12, '10 km', INK)],
  chikai: () => [f('M0 74h160v30H0z', '#e3efdc'), ...house(106, 92, 1.35), ...person(34, 46, PEACH, 'smile'), across(52, 70, 84), t(60, 74, 12, '2 m', INK)],
  hiroi: () => [back('#dcebd6'), f('M46 16h68l46 88H0z', '#c6cad9'), l('M68 20L48 100M92 20l20 80', WHITE, 2.5), ...front(80, 72, 0.9), across(16, 144, 90, INK)],
  semai: () => [back('#dcebd6'), f('M68 0h24l16 104H52z', '#c6cad9'), f('M0 0h60l-14 104H0zM100 0h60v104h-46z', GREEN), c(18, 30, 14, '#a3c491'), c(142, 40, 15, '#a3c491'), c(22, 78, 12, '#a3c491'), ...front(80, 80, 1.35), l('M50 50l6 3M110 50l-6 3M48 66l5 0M112 66l-5 0', RED, 3)],
  ii: () => [...paper('100', RED), tick(100, 51, 5, RED, 3), tick(100, 64, 5, RED, 3), tick(100, 77, 5, RED, 3), ...face(136, 72, 14, 'laugh'), star(28, 30, 9), star(28, 68, 6)],
  warui: () => [...paper('0', NAVY), cross(100, 50, 3.5, NAVY, 3), cross(100, 63, 3.5, NAVY, 3), cross(100, 76, 3.5, NAVY, 3), ...face(136, 72, 14, 'sad')],
  hayai: () => [ground(), l('M12 44h30M4 58h34M16 72h24', DEEP, 3.5), l('M70 72L50 86M112 72l20 12', MAUVE, 9), e(88, 62, 30, 17, MAUVE), c(56, 56, 7, WHITE), l('M114 38L98 16M122 38L112 13', MAUVE, 9), c(120, 48, 14, MAUVE), c(125, 45, 2.2, INK), c(134, 50, 2.5, PEACH)],
  osoi: () => [ground(), f('M40 92q0-10 12-10h50q10 0 12-16l4-22q8-4 12 2l-2 28q-4 18-20 18z', '#e8c9a6'), c(76, 56, 28, PEACH), l('M76 56q8-2 8 6t-12 8-16-14 20-20 24 20', '#f8cdb8', 5), l('M120 46l-5-16M127 47l6-15', '#e8c9a6', 4), c(115, 28, 3.5, INK), c(134, 30, 3.5, INK), l('M121 60q4 3 7 0', INK, 2)],
  hayai2: () => [back('#fdeedd'), f('M96 84a26 26 0 0 1 52 0z', YELLOW), l('M122 48v-8M96 60l-6-6M148 60l6-6', YELLOW, 4), f('M0 84h160v20H0z', SAGE), ...clock(50, 46, 32, 5)],
  osoi2: () => [back('#4b5182'), moon(124, 28, 17), star(146, 56, 5), star(104, 62, 4), star(132, 74, 5), f('M0 88h160v16H0z', DARK), ...clock(50, 46, 32, 11)],
  isogashii: () => [f('M12 78h136v8H12z', BROWN), ...person(80, 38, NAVY, 'worry', 'M69 64L46 48M91 64L114 50'), box(38, 34, 9, 18, DARK, 3), ...hands([46, 50], [114, 50]), ...[[112, 34, 8], [18, 22, -10], [132, 58, 12], [16, 52, 6], [128, 12, -8]].map(([x, y, s]) => f(`M${x} ${y}l16 ${s! / 2} -2 18 -16 ${-s! / 2}z`, WHITE)), l('M116 42l8 2M22 28l8-2M136 66l8 3M20 58l8 2', GREY, 2), f('M24 70h30v8h-30zM20 63h32v7h-32zM108 71h32v7h-32z', LIGHT), drop(62, 26), drop(99, 26)],
  hima: () => [f('M12 80h136v8H12z', BROWN), l('M66 70l-10 9h18M94 70l8 6-6-22', NAVY, 7), ...person(80, 42, NAVY, 'flat'), ...hands([94, 51], [76, 79]), box(110, 8, 34, 20, WHITE, 10), t(127, 21, 16, '…', INK), f('M112 26l12-1-6 8z', WHITE), e(28, 42, 8, 6, PEACH), e(42, 40, 8, 6, PEACH), e(30, 51, 5, 4, YELLOW), e(41, 50, 5, 4, YELLOW), l('M35 38v15M35 38l-4-7M35 38l5-7', INK, 2)],
  tanoshii: () => [l('M4 8q38 18 76 6t76-4', GREY, 2), f('M20 13l12 3-8 10zM54 18l12-1-5 11zM92 13l12-1-5 11zM128 9l12 1-7 10z', PEACH), ...face(42, 62, 17, 'laugh'), ...face(118, 62, 17, 'laugh'), ...face(80, 56, 19, 'laugh', true, '#eec3a4'), f('M70 40l10-20 10 20z', NAVY), c(80, 19, 3.5, YELLOW), f('M36 48l8-17 7 17zM110 48l8-17 7 17z', LILAC), ...tune(16, 46), ...tune(140, 44, PEACH), star(62, 90, 5), star(102, 92, 6), c(24, 88, 2.5, RED), c(138, 88, 2.5, NAVY), c(82, 92, 2.5, GREEN)],
  akarui: () => [back('#fff6d8'), ...bulb(true)],
  kurai: () => [back(DARK), ...bulb(false)],
  futoi: () => [ground(), ...ghost(tree(124, 7)), ...tree(52, 40), across(34, 70, 72, WHITE)],
  hosoi: () => [ground(), ...ghost(tree(52, 40)), ...tree(124, 7)],
  amai: () => [f('M58 54h44l-22 44z', '#e2b07a'), l('M66 60l22 22M94 60L74 82M80 56l12 12M80 56L68 68', '#c98f55', 1.8), c(66, 44, 17, '#f7c3d0'), c(94, 44, 17, '#fbe9c6'), c(80, 28, 18, PEACH), c(80, 8, 5, RED), heart(30, 40, 8), heart(130, 34, 7), star(124, 68, 6)],
  karai: () => [f('M46 34q38-14 58 16t42 34q-46 8-72-14T46 34z', RED), l('M64 42q22-2 36 18', '#ee9a90', 4), f('M50 40q-14-2-14-14l12 2 4-12 8 10 10-4q0 14-14 16z', GREEN), f('M24 92q-10-14 2-26 0 8 6 8 0-12 8-18 10 18 2 36z', PEACH), f('M28 92q-3-8 4-14 6 8 2 14z', YELLOW), f('M120 48q-8-12 2-22 1 7 6 7 0-10 6-14 9 15 2 29z', PEACH), f('M125 48q-2-6 3-11 5 6 2 11z', YELLOW)],
  ureshii: () => [...face(80, 54, 34, 'laugh'), c(56, 66, 6, '#f4b7a4'), c(104, 66, 6, '#f4b7a4'), star(24, 28, 10), star(136, 26, 12), star(28, 80, 7), star(134, 78, 8)],
  kanashii: () => [...face(80, 60, 32, 'sad'), drop(68, 80, 5), drop(94, 84, 5), f('M22 34q-12-1-10-12 3-9 13-7 6-11 18-7 9 3 9 12 10 1 9 9-1 6-9 6z', GREY), drop(22, 48, 3), drop(36, 52, 3), drop(50, 46, 3)],
  atatakai: () => [back('#fff4e2'), ...sun(116, 32, 17), l('M110 34q6 5 12 0', '#b9812a', 2), c(110, 29, 1.6, '#b9812a'), c(122, 29, 1.6, '#b9812a'), f('M0 84q80-14 160 0v20H0z', SAGE), ...flower(32, 60), ...flower(58, 54, LILAC), ...flower(84, 64, RED)],
  suzushii: () => [l('M52 66v22', GREY, 5), l('M36 92h32', GREY, 6), c(52, 44, 28, DEEP), c(52, 44, 24, LIGHT), ...[0, 1, 2].map((i) => e(52 + 11 * Math.cos(i * 2.094), 44 + 11 * Math.sin(i * 2.094), 9, 9, BLUE)), c(52, 44, 5, NAVY), l('M90 28q10-7 20 0t20 0 18-2M90 46q10-7 20 0t20 0 18-2M90 64q10-7 20 0t20 0 18-2', '#8ec5dd', 3.5), f('M120 88q2-14 20-12-2 14-20 12z', GREEN)],
  akai: () => [...apple(80, 48, 2.5), f('M88 14q14-10 26-2-10 14-26 2z', GREEN), l('M52 50q0 12 6 20', '#ef9c93', 4)],
  aoi: () => [f('M20 62q0-34 46-34t54 30q12-2 14-20 10 2 8 14 8-4 14 4-10 16-26 16-10 26-60 26-50 0-50-36z', '#5b8fd8'), f('M26 74q30 16 84 6-8 18-44 18-34 0-40-24z', LIGHT), c(44, 58, 3.5, INK), l('M36 70q5 4 11 0', INK, 2), l('M66 26V14M66 14q-10-10-16 0M66 14q10-10 16 0', '#8ec5ee', 4)],
  kiiroi: () => [f('M26 26q10 48 62 52 32 2 50-22l-6-6q-20 12-44 6Q50 46 38 20z', '#f3c93f'), f('M26 26l-3-10 9-3 6 7z', BROWN), f('M132 50l6 6 6-6-5-6z', BROWN), l('M36 34q16 34 54 38 22 2 36-8', '#fbe08a', 3)],
  shiroi: () => [back('#bfd2f2'), f('M0 88q80-12 160 0v16H0z', WHITE), c(80, 70, 25, WHITE), c(80, 34, 18, WHITE), c(74, 31, 2.2, INK), c(87, 31, 2.2, INK), f('M80 36l16 4-16 3z', PEACH), c(80, 60, 2.2, INK), c(80, 70, 2.2, INK), l('M57 62L38 50M103 62l19-12', BROWN, 3), ...[[24, 20], [128, 18], [144, 60], [16, 64], [106, 12], [48, 14]].map(([x, y]) => c(x!, y!, 3, WHITE))],
  kuroi: () => [l('M104 84q26 2 22-22', '#2b2d3c', 8), e(80, 74, 26, 22, '#2b2d3c'), c(80, 40, 22, '#2b2d3c'), f('M60 32l-2-24 18 13zM100 32l2-24-18 13z', '#2b2d3c'), e(72, 38, 4.5, 6, YELLOW), e(88, 38, 4.5, 6, YELLOW), e(72, 38, 1.5, 5, INK), e(88, 38, 1.5, 5, INK), f('M77 46h6l-3 4z', PEACH), l('M58 46l-14-2M58 51l-13 3M102 46l14-2M102 51l13 3', GREY, 1.5)],
  omoi: () => [...weight(80, 88, 1.7, '100 kg'), l('M20 92h26l6-4 8 8 8-6 10 6 9-6 9 5 7-3h37', BROWN, 4), l('M22 76l8 4M138 76l-8 4', RED, 3)],
  karui: () => [f('M34 78q8-52 74-66-4 44-44 58-14 4-24 2z', LIGHT), l('M24 90q30-46 74-70', NAVY, 2.5), l('M52 54l-4 14M66 40l0 16M80 30l4 14', DEEP, 1.8), l('M108 60q10 5 20 0M116 74q10 5 20 0M92 82q10 5 20 0', DEEP, 2.5), t(134, 34, 15, '1 g', NAVY)],
  ooi: () => [0, 1, 2].flatMap((r) => [0, 1, 2, 3, 4].flatMap((k) => apple(24 + k * 28, 20 + r * 31, 0.85))),
  sukunai: () => [0, 1, 2].flatMap((r) => [0, 1, 2, 3, 4].flatMap((k) => (r === 1 && k === 2 ? apple(80, 51, 0.85) : ghost(apple(24 + k * 28, 20 + r * 31, 0.85))))),
  katai: () => [ground(GREY), f('M22 92l6-26 22-16 28 4 20 18 4 20z', '#a9adbf'), f('M28 66l22-16 28 4-18 12z', '#c3c7d5'), l('M92 60l42-34', BROWN, 7), f('M74 40l18-14 16 22-18 13z', DARK), l('M70 32l-6-8M80 24l-2-10M62 42l-10-4', YELLOW, 3.5)],
  yawarakai: () => [ground(GREY), f('M18 66q-4-10 8-8 14 2 26 12t28 10 28-10 26-12q12-2 8 8-4 14 0 22-54 10-124 0 4-8 0-22z', LILAC), c(80, 52, 24, PEACH), c(72, 48, 2, INK), c(88, 48, 2, INK), l('M74 57q6 5 12 0', INK, 2), l('M34 48v-14M28 40l6-6 6 6M126 48v-14M120 40l6-6 6 6', MAUVE, 3)],
  usui: () => [ground(GREY), ...books(14, 92, 9, PEACH), l('M43 54v18M37 66l6 7 6-7', PEACH, 3), ...ghost(books(92, 92, 56, NAVY))],
  atsui3: () => [ground(GREY), ...ghost(books(14, 92, 9, PEACH)), ...books(92, 92, 56, NAVY), upright(82, 37, 91)],
  shizuka: () => [back('#4b5182'), moon(80, 24, 13), star(30, 20, 5), star(122, 16, 4), star(140, 40, 5), star(52, 36, 3), f('M0 90h160v14H0z', DARK), ...house(42, 90, 0.95), ...house(116, 90, 0.95), t(66, 46, 11, 'z', LIGHT), t(74, 56, 9, 'z', LIGHT)],
  nigiyaka: () => [back('#fbeadf'), l('M0 12q80 16 160 0', BROWN, 2), ...[20, 52, 84, 116, 146].flatMap((x, i): S => [e(x, 27, 9, 11, i % 2 ? YELLOW : RED), l(`M${x - 7} 24h14M${x - 7} 30h14`, WHITE, 1.2)]), ...[[22, 72, SKIN], [54, 66, '#eec3a4'], [86, 72, SKIN], [118, 66, '#eec3a4'], [144, 74, SKIN]].flatMap(([x, y, s], i) => [f(`M${Number(x) - 14} 104v-8a14 14 0 0 1 28 0v8z`, [NAVY, GREEN, LILAC, PEACH, NAVY][i]!), ...face(Number(x), Number(y), 13, 'laugh', true, String(s))]), ...tune(38, 50), ...tune(102, 52, RED), ...tune(68, 48, GREEN)],
  kantan: () => [...flag(24, 52, 'A', NAVY), l('M44 52H112M104 44l9 8-9 8', PEACH, 5), ...flag(136, 52, 'B', GREEN), star(80, 28, 8)],
  fukuzatsu: () => [...flag(18, 52, 'A', NAVY), l('M34 52C50 0 62 0 60 40S30 100 62 90 96 20 78 14 40 60 66 72 118 60 104 30 60 30 84 56 104 94 112 66', PEACH, 3.5), l('M104 70l9-6 4 10', PEACH, 3.5), ...flag(142, 52, 'B', GREEN), t(142, 88, 20, '?', INK)],
  kirei: () => [l('M80 22v-6q0-6 7-5', GREY, 3), ...shirt(80, 26, '#a9d5e8'), star(34, 32, 11), star(130, 26, 12), star(128, 76, 8), star(40, 80, 7), l('M72 46v24', WHITE, 4)],
  kitanai: () => [l('M80 22v-6q0-6 7-5', GREY, 3), ...shirt(80, 26, '#cfd0c2'), ...stains],
  benri: () => [box(80, 24, 62, 70, WHITE, 8), l('M88 24h46q8 0 8 8v54q0 8-8 8H88q-8 0-8-8V32q0-8 8-8zM80 40h62', GREY, 2.5), c(92, 32, 3, GREEN), c(102, 32, 3, PEACH), c(111, 67, 20, DEEP), c(111, 67, 15, LIGHT), l('M100 70q6-7 11 0t11 0', '#6fa9dc', 3), ...person(38, 44, PEACH, 'laugh', 'M28 72l-10-12M48 72l14-8'), ...tune(18, 28), ...tune(62, 26), c(128, 14, 4, LIGHT), c(118, 10, 2.5, LIGHT)],
  fuben: () => [...person(62, 34, PEACH, 'worry', 'M72 62l18 6M52 62l8 12'), f('M50 72h84l-8 22H58z', BROWN), l('M54 82h76', '#a97b56', 2.5), e(92, 72, 42, 6, LIGHT), f('M92 52h26v22h-26z', '#d8b48f'), l('M95 57h20M95 62h20M95 67h20', '#b98a66', 2), c(72, 68, 5, WHITE), c(82, 71, 4, WHITE), drop(42, 24), drop(82, 22), drop(40, 40, 3), clockHint(136, 24)],
  jouzu: () => [...easel(true), ...person(40, 48, NAVY, 'smile', 'M52 74L74 56'), ...hands([75, 55]), l('M75 55l8-7', BROWN, 3)],
  heta: () => [...easel(false), ...person(40, 48, NAVY, 'worry', 'M52 74L74 60'), ...hands([75, 59]), l('M75 59l8-7', BROWN, 3), drop(20, 38), drop(60, 34, 3)],
  suki: () => [...face(50, 48, 28, 'love'), ...cake(120, 88), heart(92, 26, 8), heart(116, 34, 6), heart(136, 18, 9), heart(16, 16, 6)],
  kirai: () => [...face(50, 48, 28, 'yuck'), ...cake(120, 88), cross(120, 74, 17), heart(120, 24, 13), l('M120 15l-5 8 9 5-6 9', WHITE, 3)],
  raku: () => [f('M36 94v-36q0-18 18-18h52q18 0 18 18v36z', LILAC), f('M26 94V68q0-9 10-9t10 9v12h68V68q0-9 10-9t10 9v26z', '#a98cd2'), ...person(80, 32, PEACH, 'sleep', 'M69 60L48 66M91 60L112 66'), f('M62 72h36v14q-18 5-36 0z', HAIR), ...tune(20, 34), ...tune(134, 30, PEACH)],
  taihen: () => [f('M0 104L160 46v58z', SAGE), l('M64 76l-10 12M74 72l8 8', HAIR, 6), f('M54 78q-2-22 14-26 14 0 14 20z', NAVY), ...face(78, 44, 11, 'worry'), l('M66 58l24-6', NAVY, 6), box(24, 22, 32, 28, BROWN, 3), box(30, 0, 26, 21, '#d8b48f', 3), l('M40 22v28M43 0v21', '#fbe9d8', 3), l('M56 52l-10-6', NAVY, 6), drop(96, 34), drop(100, 50, 3), drop(88, 22, 3)],
  taisetsu: () => [f('M26 60h108v32q0 4-4 4H30q-4 0-4-4z', BROWN), f('M26 60q0-6 6-6h96q6 0 6 6v6H26z', '#a97b56'), box(72, 58, 16, 16, YELLOW, 4), c(80, 65, 2.5, INK), l('M80 65v5', INK, 2), heart(80, 26, 17), star(44, 28, 8), star(118, 26, 9), l('M56 46l-6 4M104 46l6 4', YELLOW, 3)],
  muda: () => [f('M46 54h68l-7 42H53z', GREY), box(40, 47, 80, 8, '#a9adbf', 4), l('M66 62l2 26M80 62v26M94 62l-2 26', WHITE, 3), ...[[64, 32], [92, 22], [80, 40]].flatMap(([x, y]): S => [c(x!, y!, 10, YELLOW), t(x!, y! + 5, 13, '¥', '#a87716')]), l('M50 18l4 12M112 16l-6 14', DEEP, 2.5)],
  muri: () => [ground(GREY), f('M66 94q-8-46 22-70 38-20 58 12 14 34 4 58z', '#a9adbf'), f('M88 24q38-20 58 12-22-14-58-12z', '#c3c7d5'), ...person(34, 50, PEACH, 'worry', 'M46 76l22-6', false), l('M28 88l-8 6M40 88l4 6', HAIR, 6), drop(18, 38), drop(50, 34, 3), cross(114, 60, 15, RED, 6)],
  hitsuyou: () => [back('#dfe7f4'), f('M34 46q4-38 46-38t46 38q-8-8-15 0-8-8-16 0-7-8-15 0-7-8-15 0-8-8-16 0-7-8-15 0z', PEACH), l('M80 8v64q0 6 6 6', DARK, 3), ...person(66, 62, NAVY, 'smile', 'M76 88l5-14'), ...[[14, 30], [24, 60], [12, 84], [146, 26], [136, 58], [148, 84], [120, 76]].map(([x, y]) => drop(x!, y!, 4))],
  majime: () => [f('M14 82h132v8H14z', BROWN), ...person(72, 40, DARK, 'wise', 'M62 68l-4 12h16M82 68l8 12'), f('M66 54h12l-3 6 3 14h-12l3-14z', WHITE), ...hands([90, 78]), l('M90 76l10-12', PEACH, 3), f('M58 82l22-4 22 4z', WHITE), box(112, 72, 30, 10, NAVY, 2), box(114, 62, 28, 10, PEACH, 2), box(111, 52, 30, 10, GREEN, 2)],
  hen: () => [ground(), l('M66 66v22h-8M88 66v22h-8', PEACH, 4), f('M22 50q30-34 78-10l24-18q-2 16-6 26 6 12 6 26l-24-14q-48 22-78-10z', NAVY), c(48, 42, 7, WHITE), c(47, 42, 3, INK), l('M30 56q8 4 14-1', INK, 2), f('M66 26l12-14 8 16z', DEEP), box(40, 12, 22, 14, DARK, 3), box(34, 24, 34, 4, DARK, 2), t(136, 34, 26, '?', PEACH)],
  shiawase: () => [...person(56, 56, NAVY, 'laugh', 'M68 82l12-4'), ...person(104, 56, PEACH, 'laugh', 'M92 82l-12-4'), heart(80, 26, 13), ...[[22, 32], [134, 26]].flatMap(([x, y]): S => [l(`M${x} ${y! + 4}q2 10 8 14`, GREEN, 2.5), c(x! - 5, y! - 4, 6, GREEN), c(x! + 5, y! - 4, 6, GREEN), c(x! - 5, y! + 5, 6, GREEN), c(x! + 5, y! + 5, 6, GREEN)])],
  joubu: () => [f('M0 104V58h160v46h-26q-4-32-32-32h-44q-28 0-32 32z', '#a9adbf'), l('M0 70h22M8 84h12M138 70h22M140 84h12M50 65h20M90 65h20', '#8d92a8', 2), f('M0 52h160v7H0z', '#8d92a8'), box(34, 20, 58, 26, NAVY, 3), f('M94 26h16l12 11v9H94z', PEACH), f('M98 29h10l6 7h-16z', LIGHT), c(50, 47, 6, INK), c(76, 47, 6, INK), c(108, 47, 6, INK), t(63, 38, 13, '10 t', WHITE)],
  teinei: () => [ground(GREY), l('M100 58v32M110 58v32', HAIR, 7), f('M114 64H94q-4 0-7-5L64 48q-4-8 5-12 30-2 42 16 6 6 3 12z', NAVY), l('M76 50l12 24', NAVY, 7), ...hands([89, 77]), c(54, 46, 13, SKIN), f('M42 41q8-12 22-6 6 6 2 18-10-12-24-12z', HAIR), l('M47 51q3 2 5-1', INK, 2), l('M50 56l5 2', INK, 2), l('M30 66q-8-12 0-26M20 70q-11-18 0-36', DEEP, 2.5)],
  anzen: () => [f('M24 74q0-40 40-42t42 42z', YELLOW), f('M56 32q8-4 18 0v26H56z', '#e2b23f'), box(14, 72, 104, 10, '#e2b23f', 5), f('M128 20q12 0 20-7 6 34-20 48-26-14-20-48 8 7 20 7z', GREEN), tick(127, 34, 8, WHITE, 4)],
  kiken: () => [f('M80 8q5 0 8 5l42 72q4 9-6 9H36q-10 0-6-9l42-72q3-5 8-5z', YELLOW), l('M80 34v28', INK, 8), c(80, 78, 5, INK), l('M22 26l8 8M138 26l-8 8M14 52l10 3M146 52l-10 3', RED, 4)],
  hansamu: () => [f('M36 104q2-34 44-34t44 34z', DARK), f('M66 70h28l-14 30z', WHITE), f('M76 72h8l3 20-7 8-7-8z', RED), ...face(80, 42, 26, 'smile'), f('M54 38q-2-28 28-28 26 2 24 28-6-12-14-14-20 6-32 2-4 4-6 12z', HAIR), star(30, 30, 11), star(132, 28, 12), star(128, 66, 7)],
  yuumei: () => [back('#e6eefb'), f('M10 92L64 22q8-6 16 0l54 70z', '#7f94cf'), f('M46 45l18-23q8-6 16 0l18 23-9 5-8-6-9 8-9-8-9 6z', WHITE), f('M0 90h160v14H0z', SAGE), box(116, 60, 34, 24, DARK, 5), c(133, 72, 8, LIGHT), c(133, 72, 4, NAVY), box(122, 55, 12, 6, DARK, 2), star(112, 48, 13), star(28, 26, 8), star(134, 20, 9)],
  shinsetsu: () => [...person(46, 48, SAGE, 'smile', 'M58 74L78 66'), ...person(118, 48, LILAC, 'laugh', 'M106 74L96 68'), box(74, 54, 22, 18, PEACH, 3), l('M85 54v18M74 62h22M85 54q-8-9-9-2M85 54q8-9 9-2', WHITE, 2), heart(84, 26, 10)],
  genki: () => [ground(), ...sun(134, 24, 11), l('M72 66L56 82M86 66l16 10', HAIR, 7), f('M65 68V52a14 14 0 0 1 28 0v16z', PEACH), l('M68 50L48 30M90 50l20-20', PEACH, 7), ...hands([46, 27], [112, 27]), ...face(79, 28, 13, 'laugh'), l('M58 92h42', PALE, 5), l('M26 54l-10-4M28 70H16M126 62l10-4', PEACH, 3)],
  suteki: () => [f('M66 14l4 14h20l4-14 8 4-6 26 24 46q-40 14-80 0l24-46-6-26z', LILAC), f('M64 40h32v7H64z', '#8f6cc4'), heart(80, 70, 8, WHITE), star(28, 26, 11), star(134, 34, 12), star(24, 74, 7), star(140, 78, 7)],
  tokui: () => [l('M62 8l18 32L98 8', RED, 10), l('M62 8l18 32L98 8', '#f0a39c', 3), c(80, 66, 28, YELLOW), c(80, 66, 21, '#fbe3a0'), t(80, 76, 28, '1', '#b07f1c'), star(28, 40, 9), star(132, 42, 10), star(34, 80, 6), star(128, 84, 6)],
  kakkoii: () => [f('M36 104q2-34 44-34t44 34z', '#2b2d3c'), f('M66 70h28l-14 34z', WHITE), l('M66 71l10 26M94 71L84 97', GREY, 3), ...face(80, 42, 26, 'cool'), f('M54 36Q46 8 82 10q34-4 24 28-4-14-12-14-12 6-26 0-8 2-14 12z', HAIR), star(28, 34, 8, DEEP), star(134, 30, 9, DEEP), l('M20 72h12M128 72h12', DEEP, 3)],
};
function clockHint(x: number, y: number): Shape { return l(`M${x - 11} ${y}a11 11 0 1 0 22 0a11 11 0 1 0-22 0M${x} ${y - 6}v6l4 3`, DEEP, 2.5); }

export const drawing = (id: Id): Shape[] => DRAWINGS[id]();
