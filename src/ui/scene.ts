import { ACTION_SCENES, ADJ_SCENES, COUNTER_SCENES, type Scene } from '../domain/pack';
import { h, svg, type Shape } from './dom';

const fill = (d: string, color: string): Shape => ['path', { d, fill: color }];
const line = (d: string, color: string, width = '3'): Shape => ['path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }];
const circle = (cx: number, cy: number, r: number, color: string): Shape => ['circle', { cx: String(cx), cy: String(cy), r: String(r), fill: color }];
const INK = '#23273a', BLUE = '#c3d2fa', LIGHT = '#dde7ff', DEEP = '#9db1f0', LILAC = '#bfa6e2', PEACH = '#f2a07e', SKIN = '#f7d5c0';

const box = (x: number, y: number, w: number, d: number): Shape[] => [
  fill(`M${x} ${y}h${w}v${d}h-${w}z`, BLUE), fill(`M${x} ${y}l11-10h${w}l-11 10z`, LIGHT), fill(`M${x + w} ${y}l11-10v${d}l-11 10z`, DEEP),
];
const table = (x: number, y: number): Shape[] => [
  fill(`M${x + 14} ${y - 4}h5v36h-5zM${x + 68} ${y - 4}h5v36h-5z`, '#a88bd3'), fill(`M${x} ${y}l14-13h64l-14 13z`, '#dccbf2'),
  fill(`M${x} ${y}h64v7h-64z`, LILAC), fill(`M${x + 64} ${y}l14-13v7l-14 13z`, '#a88bd3'), fill(`M${x + 2} ${y + 7}h6v36h-6zM${x + 56} ${y + 7}h6v36h-6z`, LILAC),
];
const ball = (x: number, y: number, r = 13): Shape[] => [
  circle(x, y, r, PEACH), circle(x - 4, y - 2, 1.7, INK), circle(x + 4, y - 2, 1.7, INK), line(`M${x - 4} ${y + 4}q4 4 8 0`, INK, '1.8'),
];
const house: Shape[] = [fill('M28 50h56v44h-56z', BLUE), fill('M19 52l37-30 37 30z', DEEP), fill('M48 66h16v28h-16z', '#fff')];
/** De dos, pour que sa droite soit aussi la nôtre. */
const fromBehind: Shape[] = [
  fill('M60 100v-16a20 20 0 0 1 40 0v16z', LILAC), fill('M74 54h12v14h-12z', SKIN), circle(63, 44, 4, SKIN), circle(97, 44, 4, SKIN), circle(80, 40, 17, '#4a4058'),
  fill('M76 26q4 26-1 46q5 5 10 0q-5-20-1-46z', '#6a5d7d'), circle(80, 27, 4, PEACH),
];
const person = (x: number, y: number, color: string, side: 1 | -1): Shape[] => [
  fill(`M${x - 14} ${y + 54}v-18a14 14 0 0 1 28 0v18z`, color), circle(x, y + 8, 13, SKIN), fill(`M${x - 13} ${y + 7}a13 13 0 0 1 26 0q-13-9-26 0z`, '#4a4058'),
  circle(x + side * 6, y + 10, 1.6, INK), circle(x + side * 0.5, y + 10, 1.6, INK), line(`M${x + side * 1} ${y + 15}q${side * 3} 2 ${side * 5} 0`, INK, '1.6'),
];
const book = (x: number, y: number): Shape[] => [fill(`M${x} ${y}h20v26h-20z`, PEACH), fill(`M${x} ${y}h4v26h-4z`, '#d97f5b'), line(`M${x + 8} ${y + 7}h8M${x + 8} ${y + 12}h8`, '#fff', '2')];
const bubble = (x: number, y: number): Shape[] => [fill(`M${x} ${y}h26a6 6 0 0 1 6 6v6a6 6 0 0 1-6 6h-16l-7 7v-7h-3a6 6 0 0 1-6-6v-6a6 6 0 0 1 6-6z`, '#fff'), ...[4, 13, 22].map((d) => circle(x + d, y + 9, 2, DEEP))];
const talk = (y: number): Shape[] => [...person(36, y, '#7484d8', 1), ...person(124, y, LILAC, -1)];

type Basic = Exclude<Scene, (typeof ADJ_SCENES)[number] | (typeof ACTION_SCENES)[number] | (typeof COUNTER_SCENES)[number]>;
const DRAWINGS: Record<Basic, Shape[]> = {
  ue: [...table(41, 57), ...ball(80, 38)],
  shita: [...table(41, 42), ...ball(74, 74)],
  naka: [...box(44, 30, 64, 62), fill('M51 37h50v48h-50z', '#7d93e2'), ...ball(76, 71)],
  soto: [...house, ...ball(124, 81)],
  mae: [...box(48, 28, 60, 56), ...ball(76, 86, 15)],
  ushiro: [...ball(119, 58, 17), ...box(40, 34, 64, 58)],
  yoko: [...box(28, 42, 56, 50), ...ball(122, 79)],
  migi: [...fromBehind, ...ball(128, 87)],
  hidari: [...fromBehind, ...ball(32, 87)],
  aida: [...box(8, 50, 38, 42), ...box(104, 50, 38, 42), ...ball(80, 79)],
  kore: [...talk(42), ...book(46, 68), line('M38 84h14', SKIN, '6'), ...bubble(48, 14)],
  sore: [...talk(42), ...book(94, 68), line('M122 84h-14', SKIN, '6'), line('M48 82l20-3', SKIN, '6'), ...bubble(48, 14)],
  are: [...talk(52), fill('M66 40q22-16 44 0z', '#c6dcbd'), ...book(78, 8), line('M48 90l16-18', SKIN, '6'), ...bubble(8, 22)],
};
const TALK: readonly Scene[] = ['kore', 'sore', 'are'];

/** Dessin d'une situation. La description ne donne pas la réponse. */
export function sceneView(name: Scene): HTMLElement {
  if (!(name in DRAWINGS)) {
    // Les dessins des adjectifs et des verbes se chargent à part, pour que le site démarre vite.
    const verb = (ACTION_SCENES as readonly string[]).includes(name), count = name.startsWith('c-');
    const box = h('div', { class: 'scene', role: 'img', 'aria-label': verb ? 'Dessin d’une action' : count ? 'Ce que l’on compte' : 'Dessin d’un adjectif' }, svg('', '0 0 160 104', []));
    const shapes = count ? import('./tallies').then((m) => m.tally(name as (typeof COUNTER_SCENES)[number])) : verb ? import('./actions').then((m) => m.action(name as (typeof ACTION_SCENES)[number])) : import('./drawings').then((m) => m.drawing(name as (typeof ADJ_SCENES)[number]));
    void shapes.then((all) => { box.replaceChildren(svg('', '0 0 160 104', all)); }, () => undefined);
    return box;
  }
  const talk = TALK.includes(name);
  return h('div', { class: 'scene', role: 'img', 'aria-label': talk ? 'Deux personnes et un livre' : 'Une balle et son repère' },
    svg('', '0 0 160 104', DRAWINGS[name as Basic]), talk ? h('small', {}, 'La bulle montre qui parle.') : null);
}
