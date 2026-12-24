import { type Shape } from './dom';

/** Le trait commun à tous les dessins : couleurs, personnages, petits objets. Cadre de 160 × 104, sol vers y = 94. */
export type S = Shape[];

export const INK = '#23273a', HAIR = '#4a4058', SKIN = '#f7d5c0', WHITE = '#fff', GREY = '#c9ccda', PALE = '#e4e6f0', LIGHT = '#dde7ff', BLUE = '#c3d2fa', DEEP = '#9db1f0', NAVY = '#7484d8';
export const LILAC = '#bfa6e2', MAUVE = '#dccbf2', PEACH = '#f2a07e', RED = '#e0685f', YELLOW = '#f6cf6b', SAGE = '#bcd6b0', GREEN = '#8fb27c', BROWN = '#c4966f', DARK = '#3b4068';

export const f = (d: string, fill: string): Shape => ['path', { d, fill }];
export const l = (d: string, stroke: string, w = 3): Shape => ['path', { d, fill: 'none', stroke, 'stroke-width': String(w), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }];
export const c = (x: number, y: number, r: number, fill: string): Shape => ['circle', { cx: String(x), cy: String(y), r: String(r), fill }];
export const e = (x: number, y: number, rx: number, ry: number, fill: string): Shape => ['ellipse', { cx: String(x), cy: String(y), rx: String(rx), ry: String(ry), fill }];
export const t = (x: number, y: number, size: number, text: string, fill = INK): Shape => ['text', { x: String(x), y: String(y), 'font-size': String(size), 'font-weight': '600', 'text-anchor': 'middle', fill }, text];
export const box = (x: number, y: number, w: number, hgt: number, fill: string, r = 4): Shape =>
  f(`M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${hgt - 2 * r}q0 ${r}-${r} ${r}h-${w - 2 * r}q-${r} 0-${r}-${r}v-${hgt - 2 * r}q0-${r} ${r}-${r}z`, fill);
export const back = (fill: string): Shape => f('M0 0h160v104H0z', fill);
/** Élément de comparaison, estompé. */
export const ghost = (s: S): S => s.map(([tag, a, text]): Shape => {
  const faded = { ...a, ...(a['stroke'] ? { stroke: '#d5d8e6' } : { fill: a['fill'] === WHITE ? '#f0f1f7' : '#e0e2ed' }) };
  return text ? [tag, faded, text] : [tag, faded];
});

export const star = (x: number, y: number, s = 7, fill = YELLOW): Shape => f(`M${x} ${y - s}q${s * 0.2} ${s * 0.8} ${s} ${s}q-${s * 0.8} ${s * 0.2}-${s} ${s}q-${s * 0.2}-${s * 0.8}-${s}-${s}q${s * 0.8}-${s * 0.2} ${s}-${s}z`, fill);
export const heart = (x: number, y: number, s = 6, fill = RED): Shape => f(`M${x} ${y + s}q-${s * 1.5}-${s}-${s * 1.3}-${s * 1.7}q${s * 0.5}-${s * 0.9} ${s * 1.3} 0q${s * 0.8}-${s * 0.9} ${s * 1.3} 0q${s * 0.2} ${s * 0.7}-${s * 1.3} ${s * 1.7}z`, fill);
export const drop = (x: number, y: number, s = 4, fill = '#7fb4e6'): Shape => f(`M${x} ${y - s * 1.4}q${s * 1.5} ${s * 1.8} 0 ${s * 2.4}q-${s * 1.5}-${s * 0.6} 0-${s * 2.4}z`, fill);
export const snow = (x: number, y: number, s = 5): Shape => l(`M${x - s} ${y}h${2 * s}M${x - s / 2} ${y - s * 0.87}l${s} ${s * 1.74}M${x + s / 2} ${y - s * 0.87}l-${s} ${s * 1.74}`, DEEP, 1.8);
export const tune = (x: number, y: number, fill = NAVY): S => [e(x, y, 3.6, 2.8, fill), l(`M${x + 3} ${y}v-12l6 3`, fill, 2)];
export const cross = (x: number, y: number, s: number, color = RED, w = 5): Shape => l(`M${x - s} ${y - s}l${2 * s} ${2 * s}M${x + s} ${y - s}l-${2 * s} ${2 * s}`, color, w);
export const tick = (x: number, y: number, s: number, color = GREEN, w = 5): Shape => l(`M${x - s} ${y}l${s * 0.75} ${s * 0.8} ${s * 1.3}-${s * 1.7}`, color, w);
export const sun = (x: number, y: number, r: number): S => [
  l([0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i * Math.PI) / 4, p = (k: number): string => `${(x + Math.cos(a) * r * k).toFixed(1)} ${(y + Math.sin(a) * r * k).toFixed(1)}`; return `M${p(1.4)}L${p(1.75)}`; }).join(''), YELLOW), c(x, y, r, YELLOW),
];
export const moon = (x: number, y: number, r: number): Shape => f(`M${x} ${y - r}a${r} ${r} 0 1 0 ${r} ${r * 1.2}a${r * 0.85} ${r * 0.85} 0 0 1-${r}-${r * 1.2}z`, YELLOW);
export const across = (x1: number, x2: number, y: number, color = PEACH): Shape => l(`M${x1} ${y}H${x2}M${x1 + 6} ${y - 5}l-6 5 6 5M${x2 - 6} ${y - 5}l6 5-6 5`, color, 2.5);
export const upright = (x: number, y1: number, y2: number, color = PEACH): Shape => l(`M${x} ${y1}V${y2}M${x - 5} ${y1 + 6}l5-6 5 6M${x - 5} ${y2 - 6}l5 6 5-6`, color, 2.5);
export const ground = (color = SAGE): Shape => l('M8 94H152', color, 4);

export type Mood = 'smile' | 'laugh' | 'sad' | 'flat' | 'yuck' | 'sleep' | 'worry' | 'love' | 'cool' | 'wise';
/** Nombres arrondis dans un tracé ; les signes viennent des valeurs, jamais du texte. */
export const p = (s: TemplateStringsArray, ...n: number[]): string => s.reduce((out, part, i) => out + part + (i < n.length ? String(+n[i]!.toFixed(1)) : ''), '');
export type Hair = boolean | 'long';
/** Oreilles, mèche sur le côté et joues : la même tête pour tous les personnages. */
export function face(x: number, y: number, r: number, mood: Mood, hair: Hair = true, skin = SKIN): S {
  const w = Math.max(1.5, r * 0.12), ex = r * 0.38, ey = y + r * 0.08;
  const dots: S = [e(x - ex, ey, r * 0.11, r * 0.14, INK), e(x + ex, ey, r * 0.11, r * 0.14, INK)];
  const arcs = (k: number): Shape => l(p`M${x - ex - r * 0.18} ${ey}q${r * 0.18} ${-r * k} ${r * 0.36} 0M${x + ex - r * 0.18} ${ey}q${r * 0.18} ${-r * k} ${r * 0.36} 0`, INK, w);
  const mouth = (bend: number, wide = 0.32, my = 0.46): Shape => l(p`M${x - r * wide} ${y + r * my}q${r * wide} ${r * bend} ${r * wide * 2} 0`, INK, w);
  const brows = l(p`M${x - ex - r * 0.2} ${ey - r * 0.2}l${r * 0.34} ${-r * 0.13}M${x + ex + r * 0.2} ${ey - r * 0.2}l${-r * 0.34} ${-r * 0.13}`, INK, w * 0.8);
  const grin = f(p`M${x - r * 0.36} ${y + r * 0.38}h${r * 0.72}q${-r * 0.04} ${r * 0.42} ${-r * 0.36} ${r * 0.42}t${-r * 0.36} ${-r * 0.42}z`, '#8d3b46');
  const cheeks: S = [c(x - r * 0.64, y + r * 0.38, r * 0.15, '#f4b9a6'), c(x + r * 0.64, y + r * 0.38, r * 0.15, '#f4b9a6')];
  const ring = (side: number): Shape => ['circle', { cx: String(x + side * ex), cy: String(ey), r: String(r * 0.28), fill: 'none', stroke: INK, 'stroke-width': String(w * 0.8) }];
  const parts: Record<Mood, S> = {
    smile: [...cheeks, ...dots, mouth(0.34)], laugh: [...cheeks, arcs(0.36), grin], sad: [...dots, brows, mouth(-0.32, 0.28, 0.6)], flat: [...dots, mouth(0, 0.2, 0.5)],
    yuck: [l(p`M${x - ex - r * 0.16} ${ey - r * 0.14}l${r * 0.3} ${r * 0.14} ${-r * 0.3} ${r * 0.14}M${x + ex + r * 0.16} ${ey - r * 0.14}l${-r * 0.3} ${r * 0.14} ${r * 0.3} ${r * 0.14}`, INK, w), mouth(-0.32, 0.3, 0.62)],
    sleep: [...cheeks, arcs(-0.24), mouth(0.12, 0.12, 0.5)], worry: [...dots, brows, l(p`M${x - r * 0.32} ${y + r * 0.56}q${r * 0.16} ${-r * 0.22} ${r * 0.32} 0t${r * 0.32} 0`, INK, w)],
    love: [...cheeks, heart(x - ex, ey, r * 0.2), heart(x + ex, ey, r * 0.2), grin], cool: [f(p`M${x - r * 0.78} ${ey - r * 0.2}h${r * 1.56}l${-r * 0.12} ${r * 0.4}h${-r * 0.5}l${-r * 0.16} ${-r * 0.28} ${-r * 0.16} ${r * 0.28}h${-r * 0.5}z`, INK), mouth(0.3, 0.3, 0.5)],
    wise: [...dots, ring(-1), ring(1), l(p`M${x - r * 0.1} ${ey}h${r * 0.2}`, INK, w * 0.8), mouth(0.1, 0.22, 0.56)],
  };
  const behind: S = hair === 'long' ? [f(p`M${x - r * 1.12} ${y - r * 0.1}a${r * 1.12} ${r * 1.08} 0 0 1 ${r * 2.24} 0q${r * 0.14} ${r * 0.8} ${r * 0.02} ${r * 1.22}q${-r * 0.4} ${r * 0.24} ${-r * 1.14} ${r * 0.1}t${-r * 1.14} ${-r * 0.1}q${-r * 0.12} ${-r * 0.42} ${r * 0.02} ${-r * 1.22}z`, HAIR)] : [];
  const ears: S = hair === 'long' ? [] : [c(x - r * 0.98, y + r * 0.16, r * 0.19, skin), c(x + r * 0.98, y + r * 0.16, r * 0.19, skin)];
  const fringe: S = hair ? [f(p`M${x - r * 1.05} ${y + r * 0.02}a${r * 1.05} ${r * 1.08} 0 0 1 ${r * 2.1} 0q${-r * 0.1} ${-r * 0.42} ${-r * 0.42} ${-r * 0.5}q${-r * 0.62} ${r * 0.34} ${-r * 1.2} ${r * 0.18}q${-r * 0.36} ${r * 0.02} ${-r * 0.48} ${r * 0.32}z`, HAIR)] : [];
  return [...behind, ...(hair ? ears : []), c(x, y, r, skin), ...parts[mood], ...fringe];
}
/** Personnage debout ; `y` est le centre de la tête, `arms` un tracé libre. */
export const person = (x: number, y: number, color: string, mood: Mood, arms = '', legs = false, skin = SKIN, hair: Hair = true): S => [
  ...(legs ? [l(`M${x - 6} ${y + 36}V${y + 50}M${x + 6} ${y + 36}V${y + 50}`, HAIR, 6)] : []),
  f(`M${x - 14} ${y + 40}v-14a14 14 0 0 1 28 0v14z`, color), ...(arms ? [l(arms, color, 7)] : []), ...face(x, y, 12, mood, hair, skin),
];
export const hands = (...at: [number, number][]): S => at.map(([x, y]) => c(x, y, 4, SKIN));

export const dog = (x: number, y: number, k: number): S => [
  l(`M${x + 14 * k} ${y - 10 * k}q${14 * k}-${2 * k} ${12 * k}-${14 * k}`, '#b98055', 6 * k), e(x, y - 19 * k, 17 * k, 19 * k, '#d9a679'), e(x - 9 * k, y - 4 * k, 8 * k, 4.5 * k, '#fbe9d8'), e(x + 9 * k, y - 4 * k, 8 * k, 4.5 * k, '#fbe9d8'),
  c(x, y - 48 * k, 17 * k, '#d9a679'), e(x - 17 * k, y - 45 * k, 6 * k, 13 * k, '#b98055'), e(x + 17 * k, y - 45 * k, 6 * k, 13 * k, '#b98055'), e(x, y - 42 * k, 9 * k, 7 * k, '#fbe9d8'),
  e(x, y - 45 * k, 3.2 * k, 2.4 * k, INK), c(x - 7 * k, y - 52 * k, 2 * k, INK), c(x + 7 * k, y - 52 * k, 2 * k, INK),
];
export const car = (color: string): S => [
  f('M24 78v-15q0-7 8-8l16-3 13-18q3-4 9-4h28q6 0 10 5l13 17 11 3q8 2 8 10v13z', color), f('M58 51l9-13q2-3 6-3h9v16zM88 35h9q4 0 6 3l10 13h-25z', LIGHT),
  c(52, 79, 12, INK), c(52, 79, 5, GREY), c(114, 79, 12, INK), c(114, 79, 5, GREY),
];
export const front = (x: number, y: number, k: number, color = PEACH): S => [
  f(`M${x - 12 * k} ${y - 14 * k}l${4 * k}-${11 * k}h${16 * k}l${4 * k} ${11 * k}z`, LIGHT), box(x - 16 * k, y - 15 * k, 32 * k, 13 * k, color, 4 * k),
  c(x - 10 * k, y - 9 * k, 2.5 * k, '#fff3c4'), c(x + 10 * k, y - 9 * k, 2.5 * k, '#fff3c4'), box(x - 14 * k, y - 3 * k, 7 * k, 5 * k, INK, 1.5 * k), box(x + 7 * k, y - 3 * k, 7 * k, 5 * k, INK, 1.5 * k),
];
export const pencil = (x: number, y: number, w: number): S => [
  box(x, y, 14, 18, PEACH, 3), f(`M${x + 8} ${y}h${w - 28}v18h-${w - 28}z`, YELLOW), f(`M${x + 8} ${y + 6}h${w - 28}v6h-${w - 28}z`, '#eabb4c'), f(`M${x + w - 20} ${y}l20 9-20 9z`, SKIN), f(`M${x + w - 7} ${y + 6}l7 3-7 3z`, INK),
];
export const shirt = (x: number, y: number, color: string): S => [f(`M${x - 14} ${y}l-20 10 8 17 9-4v32h34v-32l9 4 8-17-20-10q-14 9-28 0z`, color), l(`M${x - 14} ${y}q14 9 28 0`, WHITE, 2.5)];
export const tag = (x: number, y: number, text: string, color: string): S => { const w = text.length * 8 + 14; return [box(x - w / 2, y, w, 22, WHITE, 6), c(x - w / 2 + 6, y + 11, 2, GREY), t(x + 3, y + 16, 13, text, color)]; };
export const coins = (x: number, y: number, n: number): S => Array.from({ length: n }, (_, i) => [e(x, y - i * 7, 13, 5, '#dcae45'), e(x, y - i * 7 - 3, 13, 5, YELLOW)]).flat();
export const tower = (x: number, hgt: number, color: string): S => [
  box(x, 94 - hgt, 38, hgt, color, 3), ...Array.from({ length: Math.floor((hgt - 14) / 13) }, (_, i) => f(`M${x + 6} ${102 - hgt + i * 13}h7v7h-7zM${x + 16} ${102 - hgt + i * 13}h7v7h-7zM${x + 26} ${102 - hgt + i * 13}h7v7h-7z`, WHITE)), f(`M${x + 14} 84h10v10h-10z`, DARK),
];
export const tv = (fun: boolean): S => [
  l('M36 16l12 12 14-14', GREY, 3), box(12, 26, 76, 54, NAVY, 9), box(18, 32, 64, 42, fun ? '#fff3cf' : PALE, 6), l('M32 84h36', NAVY, 5),
  ...(fun ? [...face(50, 54, 15, 'laugh', false, PEACH), c(50, 53, 3.5, RED), star(28, 42, 5, NAVY), star(73, 64, 5, NAVY)] : [l('M28 46h44M28 54h44M28 62h26', GREY, 3)]),
];
export const house = (x: number, y: number, k: number): S => [f(`M${x - 24 * k} ${y}v-${34 * k}h${48 * k}v${34 * k}z`, BLUE), f(`M${x - 31 * k} ${y - 32 * k}l${31 * k}-${25 * k} ${31 * k} ${25 * k}z`, NAVY), f(`M${x - 7 * k} ${y}v-${19 * k}h${14 * k}v${19 * k}z`, WHITE)];
export const paper = (mark: string, color: string): S => [f('M46 8h68v88h-68z', WHITE), l('M46 8h68v88h-68z', GREY, 2), t(80, 34, 24, mark, color), l('M56 50h32M56 63h32M56 76h32', GREY, 3)];
export const clock = (x: number, y: number, r: number, hour: number): S => {
  const a = ((hour * 30 - 90) * Math.PI) / 180;
  return [c(x - r * 0.7, y - r * 0.85, r * 0.3, PEACH), c(x + r * 0.7, y - r * 0.85, r * 0.3, PEACH), l(`M${x - r * 0.6} ${y + r * 0.9}l-5 6M${x + r * 0.6} ${y + r * 0.9}l5 6`, PEACH, 4), c(x, y, r, PEACH), c(x, y, r * 0.82, WHITE),
    l(`M${x} ${y}V${y - r * 0.6}`, INK, 3), l(`M${x} ${y}L${(x + Math.cos(a) * r * 0.42).toFixed(1)} ${(y + Math.sin(a) * r * 0.42).toFixed(1)}`, INK, 4), c(x, y, 2.5, INK)];
};
export const tree = (x: number, w: number): S => [f(`M${x - w / 2} 94q${w * 0.2}-20 ${w * 0.08}-46h${w * 0.84}q-${w * 0.12} 26 ${w * 0.08} 46z`, BROWN), c(x - 16, 36, 17, GREEN), c(x + 16, 36, 17, GREEN), c(x, 26, 20, '#a3c491')];
export const apple = (x: number, y: number, k: number): S => [f(`M${x} ${y - 8 * k}q-${12 * k}-${7 * k}-${15 * k} ${5 * k}q0 ${17 * k} ${11 * k} ${18 * k}l${4 * k}-${2 * k} ${4 * k} ${2 * k}q${11 * k}-${1 * k} ${11 * k}-${18 * k}q-${3 * k}-${12 * k}-${15 * k}-${5 * k}z`, RED), l(`M${x} ${y - 8 * k}q0-${7 * k} ${4 * k}-${9 * k}`, BROWN, 2.5 * k)];
export const books = (x: number, y: number, thick: number, color: string): S => [box(x, y - thick, 58, thick, color, 3), f(`M${x + 6} ${y - thick + 3}h52v${thick - 6}h-52z`, WHITE), ...(thick > 14 ? [l(Array.from({ length: Math.floor((thick - 8) / 5) }, (_, i) => `M${x + 10} ${y - thick + 7 + i * 5}h44`).join(''), PALE, 1.5)] : [])];
export const bulb = (on: boolean): S => [...(on ? [l('M80 6V0M46 20l-7-7M114 20l7-7M34 50h-11M126 50h11M48 78l-7 6M112 78l7 6', YELLOW, 4)] : []), f('M80 16a30 30 0 0 0-17 55q3 3 3 9h28q0-6 3-9a30 30 0 0 0-17-55z', on ? '#ffe08a' : '#565c86'), box(67, 82, 26, 13, on ? GREY : '#6d739d', 4), l('M72 52l5 8 6-10 5 9', on ? '#d99a2b' : '#7c82ab', 2.5)];
export const weight = (x: number, y: number, k: number, text: string): S => [l(`M${x - 9 * k} ${y - 36 * k}q${9 * k}-${17 * k} ${18 * k} 0`, DARK, 6 * k), f(`M${x - 17 * k} ${y - 36 * k}h${34 * k}l${9 * k} ${36 * k}h-${52 * k}z`, DARK), t(x, y - 12 * k, 13 * k, text, WHITE)];
export const easel = (good: boolean): S => [l('M84 94l12-30M132 94l-12-30M108 12v12', BROWN, 4), box(82, 18, 52, 50, WHITE, 3), l('M82 18h52v50h-52z', BROWN, 2.5),
  ...(good ? [l('M108 62V44', GREEN, 3), f('M108 56q10-1 11-9q-9 0-11 9z', GREEN), ...[0, 1, 2, 3, 4].map((i) => c(108 + 8 * Math.cos(i * 1.257 - 1.57), 35 + 8 * Math.sin(i * 1.257 - 1.57), 5.5, PEACH)), c(108, 35, 4.5, YELLOW), star(146, 18)] : [l('M90 58q4-34 12-14t9-8 4 18-14 2 20-22', NAVY, 2.5), l('M90 28h9M116 60l8-5', RED, 2.5)])];
export const cake = (x: number, y: number): S => [f(`M${x - 18} ${y}v-18h36v18z`, '#fbe3b5'), f(`M${x - 18} ${y - 12}h36v5h-36z`, PEACH), f(`M${x - 18} ${y - 18}q0-6 6-6h24q6 0 6 6z`, WHITE), c(x, y - 27, 5, RED), e(x, y + 2, 26, 3, GREY)];
export const flower = (x: number, y: number, color = PEACH): S => [l(`M${x} ${y}V${y + 26}`, GREEN, 3), f(`M${x} ${y + 20}q10-1 11-9q-10 0-11 9z`, GREEN), ...[0, 1, 2, 3, 4].map((i) => c(x + 6 * Math.cos(i * 1.257 - 1.57), y + 6 * Math.sin(i * 1.257 - 1.57), 4.2, color)), c(x, y, 3.5, YELLOW)];
export const stains: S = [e(70, 52, 8, 6, BROWN), e(88, 66, 6, 7, '#a8794f'), e(78, 40, 4, 3, '#a8794f'), l('M44 22q-5-5 0-10t0-10M112 22q5-5 0-10t0-10', '#b9b06a', 2.5), ...[[126, 40], [34, 50], [122, 78]].flatMap(([x, y]): S => [e(x! - 4, y! - 4, 4, 2.5, GREY), e(x! + 4, y! - 4, 4, 2.5, GREY), c(x!, y!, 3, INK)])];
