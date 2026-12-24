import type { ACTION_SCENES } from '../domain/pack';
import type { Shape } from './dom';
import { BLUE, BROWN, DARK, DEEP, GREEN, GREY, HAIR, INK, LIGHT, LILAC, MAUVE, NAVY, PALE, PEACH, RED, SAGE, SKIN, WHITE, YELLOW, apple, back, box, c, car, clock, drop, e, f, face, flower, front, ghost, ground, hands, heart, house, l, moon, p, person, shirt, star, sun, t, tick, tune, type S, cross } from './brush';

/** Un dessin par verbe. Le bleu fait l'action ; les verbes contraires partagent la même scène, seule la flèche change. */
type Id = (typeof ACTION_SCENES)[number];

const arrow = (x1: number, y1: number, x2: number, y2: number, color = PEACH, w = 4.5): Shape => {
  const a = Math.atan2(y2 - y1, x2 - x1), tip = (d: number): string => p`${x2 - 10 * Math.cos(a + d)} ${y2 - 10 * Math.sin(a + d)}`;
  return l(`${p`M${x1} ${y1}L${x2} ${y2}`}M${tip(0.6)}L${p`${x2} ${y2}`}L${tip(-0.6)}`, color, w);
};
/** Personnage en marche, ou qui court. `dir` : 1 vers la droite, -1 vers la gauche. */
const walker = (x: number, y: number, color: string, dir = 1, mood: Parameters<typeof face>[3] = 'smile', run = false, hair: Parameters<typeof face>[4] = true): S => [
  l(run ? p`M${x} ${y + 32}l${14 * dir} 3 ${2 * dir} 12M${x} ${y + 32}l${-9 * dir} 9 ${-13 * dir} -3` : p`M${x} ${y + 32}l${9 * dir} 17M${x} ${y + 32}l${-9 * dir} 17`, HAIR, 6),
  l(run ? p`M${x} ${y + 18}l${13 * dir} 8 ${8 * dir} -8M${x} ${y + 18}l${-13 * dir} 6 ${-5 * dir} 9` : p`M${x} ${y + 18}l${14 * dir} 11M${x} ${y + 18}l${-14 * dir} 10`, color, 6),
  l(p`M${x} ${y + 30}L${x + (run ? 4 : 0) * dir} ${y + 20}`, color, 17), ...face(x + (run ? 6 : 0) * dir, y, 12, mood, hair),
];
const speed = (x: number, y: number): Shape => l(p`M${x} ${y}h16M${x - 8} ${y + 12}h20M${x} ${y + 24}h14`, DEEP, 3);
const desk = (y = 76): S => [l(p`M22 ${y}V96M138 ${y}V96`, '#a8794f', 6), box(10, y, 140, 8, BROWN, 3)];
const openBook = (x: number, y: number, k: number): S => [
  f(p`M${x} ${y + 4 * k}q${-14 * k} ${-8 * k} ${-28 * k} ${-4 * k}v${24 * k}q${14 * k} ${-4 * k} ${28 * k} ${4 * k} ${14 * k} ${-8 * k} ${28 * k} ${-4 * k}v${-24 * k}q${-14 * k} ${-4 * k} ${-28 * k} ${4 * k}z`, WHITE),
  l(p`M${x} ${y + 4 * k}v${24 * k}M${x} ${y + 4 * k}q${-14 * k} ${-8 * k} ${-28 * k} ${-4 * k}v${24 * k}q${14 * k} ${-4 * k} ${28 * k} ${4 * k} ${14 * k} ${-8 * k} ${28 * k} ${-4 * k}v${-24 * k}q${-14 * k} ${-4 * k} ${-28 * k} ${4 * k}`, DEEP, 2),
  l(p`M${x - 22 * k} ${y + 8 * k}q${8 * k} ${-1 * k} ${16 * k} ${3 * k}M${x - 22 * k} ${y + 15 * k}q${8 * k} ${-1 * k} ${16 * k} ${3 * k}M${x + 22 * k} ${y + 8 * k}q${-8 * k} ${-1 * k} ${-16 * k} ${3 * k}M${x + 22 * k} ${y + 15 * k}q${-8 * k} ${-1 * k} ${-16 * k} ${3 * k}`, GREY, 2),
];
const cat = (x: number, y: number): S => [
  l(p`M${x + 10} ${y - 5}q14 -2 11 -18`, '#8d8fa8', 5), e(x, y - 14, 13, 15, '#a3a5bd'), c(x, y - 34, 11, '#a3a5bd'), f(p`M${x - 11} ${y - 36}l1 -13 9 6zM${x + 11} ${y - 36}l-1 -13 -9 6z`, '#a3a5bd'),
  c(x - 4, y - 35, 1.6, INK), c(x + 4, y - 35, 1.6, INK), l(p`M${x - 3} ${y - 30}q3 3 6 0`, INK, 1.5), l(p`M${x - 16} ${y - 33}h-6M${x + 16} ${y - 33}h6`, '#8d8fa8', 1.5),
];
const bouquet: S = [c(72, 40, 6, PEACH), c(88, 40, 6, RED), c(80, 34, 6.5, YELLOW), l('M72 44l8 12 8-12', GREEN, 2.5), f('M66 50h28L80 74z', MAUVE), l('M73 62h14', LILAC, 3)];
const cover = (x: number, y: number): S => [box(x - 13, y - 17, 26, 34, NAVY, 3), box(x - 8, y - 11, 16, 7, WHITE, 1), l(p`M${x - 10} ${y - 16}v32`, DARK, 2)];
/** Le même échange vu par celui qui donne (`out`) ou par celui qui reçoit. */
const trade = (out: boolean, item: S, returns = false): S => [
  ground(), ...person(30, 44, NAVY, 'laugh', 'M42 72L58 62', true), ...ghost(person(130, 44, LILAC, 'smile', 'M118 72L102 62', true, SKIN, 'long')), ...item, out ? arrow(62, 82, 98, 82) : arrow(98, 82, 62, 82),
  ...(returns ? [l(out ? 'M100 22q-20-14-40 0M66 12l-7 10 12 2' : 'M60 22q20-14 40 0M94 12l7 10-12 2', GREY, 3)] : []),
];
const lesson = (teacher: boolean): S => {
  const left = person(28, 52, teacher ? NAVY : GREY, 'smile', 'M40 78L58 54'), right = person(134, 60, teacher ? LILAC : NAVY, 'laugh', teacher ? '' : 'M122 88l-8-24', false, SKIN, 'long');
  return [box(52, 10, 62, 46, '#5f8270', 5), l('M70 24h26M83 18v26M94 28q-6 18-20 16-6-8 8-12 14-2 16 8', WHITE, 3), ...(teacher ? left : ghost(left)), ...(teacher ? ghost(right) : right)];
};
const windowPane = (open: boolean): S => [
  box(22, 10, 116, 82, BROWN, 5), box(29, 17, 102, 68, '#cfe6fb', 2), f('M29 85v-14q26-18 52-4t50-6v24z', SAGE), ...sun(52, 34, 7),
  ...(open ? [] : [f('M29 17h51v68H29z', '#ffffff99'), l('M38 48l22-22M44 60l26-26', WHITE, 3)]), f('M80 17h51v68H80z', '#ffffff99'), l(open ? 'M80 17v68M131 17v68M88 17v68' : 'M80 17v68M29 17v68M131 17v68', WHITE, 5),
  open ? arrow(40, 58, 72, 58) : arrow(72, 58, 40, 58),
];
const screen = (on: boolean): S => [
  ...(on ? [l('M10 34l-6-3M10 48H3M104 14l6-6M60 8V2M24 10l-5-6', YELLOW, 3.5)] : []), l('M44 80h30', DARK, 6), box(14, 14, 90, 60, DARK, 7), box(20, 20, 78, 48, on ? '#cfe6fb' : '#4d5276', 4),
  ...(on ? [f('M20 68V54l20-18 18 16 12-10 28 26z', GREEN), ...sun(80, 34, 6)] : [l('M34 56l24-24M48 58l14-14', '#626890', 4)]), box(122, 50, 20, 42, NAVY, 6), c(132, 60, 4, RED), l('M128 72h8M128 80h8', WHITE, 2.5), l('M118 46q-4-6-2-12M126 42q-2-5 1-10', PEACH, 3),
];
const shelf = (down: boolean): S => {
  const y = down ? 48 : 40;
  return [l('M28 82v14M112 82v14', '#a8794f', 6), box(12, 76, 118, 8, BROWN, 3), ...ghost([box(30, 64, 58, 12, GREY, 3)]), box(34, y - 6, 54, 13, RED, 3), f(p`M40 ${y - 3}h48v7h-48z`, WHITE),
    l(p`M160 ${y - 14}L104 ${y}`, NAVY, 13), l(p`M104 ${y}l-14 1`, SKIN, 10), down ? arrow(60, 14, 60, 32) : arrow(60, 32, 60, 10)];
};
const carton = (inside: boolean): S => [
  f('M44 58l-22-12 8-8 22 12zM116 58l22-12-8-8-22 12z', '#dcb58f'), box(44, 54, 72, 40, BROWN, 3), f('M44 54h72v9H44z', '#a8794f'), l('M80 70v16M72 78h16', '#dcb58f', 3),
  f('M62 16h24l-3 28H65z', '#cfe6fb'), f('M63.500 28h21l-1.500 16H65z', '#8fc3ee'), inside ? arrow(102, 16, 102, 48) : arrow(102, 48, 102, 16),
];
const train = (body: S): S => [l('M0 98h160', GREY, 4), box(62, 12, 120, 74, '#dfe4f7', 9), f('M62 56h98v12H62z', GREEN), box(112, 24, 34, 26, BLUE, 4), box(72, 22, 30, 64, DARK, 3), l('M87 22v64', '#565c86', 2), l('M74 92h20M118 92h24', DARK, 6), ...body];
const bed: S = [l('M14 40v54M148 66v28', BROWN, 7), box(16, 70, 132, 16, WHITE, 5), e(38, 68, 20, 9, WHITE)];
const bag = (x: number, y: number, color: string): S => [l(p`M${x - 6} ${y}q0 -10 6 -10t6 10`, color, 2.5), box(x - 11, y, 22, 24, color, 3), heart(x, y + 12, 4, WHITE)];
const photo = (x: number, y: number): S => [box(x - 17, y - 14, 34, 28, WHITE, 3), box(x - 14, y - 11, 28, 22, '#cfe6fb', 2), f(p`M${x - 14} ${y + 11}l10 -14 8 9 5 -5 5 10z`, NAVY)];

const ACTIONS: Record<Id, () => S> = {
  aru: () => [l('M30 66v28M130 66v28', '#a8794f', 6), box(16, 60, 128, 8, BROWN, 3), ...flower(44, 24), box(35, 42, 18, 19, DEEP, 4), box(70, 32, 9, 28, RED, 2), box(80, 36, 9, 24, GREEN, 2), box(90, 30, 9, 30, NAVY, 2), ...apple(122, 48, 0.75)],
  iru: () => [ground(), ...person(52, 44, NAVY, 'smile', 'M38 70L24 50', true), ...hands([24, 48]), ...cat(112, 94)],
  iku: () => [ground(), ...ghost(house(24, 94, 0.62)), ...walker(66, 43, NAVY), arrow(90, 58, 122, 58), l('M142 94V30', GREY, 4), f('M142 30l-22 9 22 9z', RED)],
  kuru: () => [ground(), ...person(28, 44, LILAC, 'laugh', 'M42 70L56 46', true, SKIN, 'long'), ...hands([57, 44]), arrow(104, 58, 74, 58), ...walker(130, 43, NAVY, -1, 'laugh')],
  kaeru: () => [back('#fdebdc'), c(30, 74, 18, YELLOW), f('M0 78h160v26H0z', SAGE), ...house(118, 90, 0.95), heart(118, 20, 7), ...walker(44, 42, NAVY), ...bag(27, 66, PEACH), arrow(66, 62, 86, 62)],
  taberu: () => [f('M22 104q2-32 36-32t36 32z', NAVY), ...face(58, 44, 27, 'laugh'), l('M112 104Q130 88 116 68', NAVY, 13), f('M112 28q5-6 10 0l14 26q3 8-6 8h-26q-9 0-6-8z', WHITE), f('M106 48h22v14h-22z', '#3f5a4b'), ...hands([106, 62], [128, 62]), l('M94 38h5M95 48h5', PEACH, 3)],
  nomu: () => [f('M22 104q2-32 36-32t36 32z', NAVY), ...face(58, 44, 27, 'smile'), f('M94 46h38l-5 42H99z', LIGHT), f('M95.500 58h35l-3.500 30H99z', '#f6b26b'), l('M114 104Q132 96 124 74', NAVY, 12), ...hands([120, 72]), l('M108 66L103 34 68 57', RED, 4), c(110, 72, 3, WHITE), c(114, 80, 2.500, WHITE)],
  miru: () => [ground(GREY), ...person(28, 50, NAVY, 'smile'), l('M46 50h5M58 50h5M70 50h5', PEACH, 3.5), l('M100 78h34', DARK, 5), box(84, 22, 66, 50, DARK, 7), box(90, 28, 54, 38, '#cfe6fb', 4), f('M90 66V52l16-14 14 12 10-8 14 24z', NAVY), l('M117 72v6', DARK, 5)],
  kiku: () => [f('M44 104q2-30 36-30t36 30z', NAVY), ...face(80, 46, 27, 'sleep'), l('M51 48q0-34 29-34t29 34', DARK, 6), box(43, 42, 14, 24, RED, 6), box(103, 42, 14, 24, RED, 6), ...tune(24, 40), ...tune(134, 30, PEACH), ...tune(28, 76, GREEN), ...tune(140, 70)],
  yomu: () => [...person(80, 32, NAVY, 'smile', 'M66 58Q48 62 50 78M94 58q18 4 16 20'), f('M52 72h56v32H52z', NAVY), ...openBook(80, 56, 1.15), ...hands([50, 80], [110, 80])],
  kaku: () => [box(24, 24, 82, 72, WHITE, 4), l('M36 40h56M36 54h56M36 82h40', GREY, 2.5), l('M36 68q5-10 10 0t10 0 10 0 9-2', NAVY, 3), l('M160 78L118 52', NAVY, 15), l('M84 62L118 18', YELLOW, 9), f('M78 70l2-12 8 7z', SKIN), c(79, 69, 2, INK), c(110, 48, 9, SKIN)],
  kau: () => [ground(), box(84, 20, 74, 12, RED, 3), ...[84, 114, 144].map((x) => box(x, 20, 14, 18, WHITE, 3)), l('M88 32v36M154 32v36', GREY, 3), box(84, 66, 74, 28, BROWN, 3), ...apple(98, 56, 0.6), ...apple(121, 56, 0.6), ...apple(144, 56, 0.6), ...person(40, 44, NAVY, 'laugh', 'M52 70L66 62M28 70L20 74', true), ...bag(66, 64, PEACH)],
  toru: () => [l('M118 18l10-10M130 28h12M100 14V4', YELLOW, 4), box(34, 34, 92, 56, DARK, 10), box(62, 22, 36, 16, DARK, 5), box(104, 40, 14, 8, YELLOW, 2), c(80, 62, 22, GREY), c(80, 62, 17, NAVY), c(80, 62, 9, DARK), c(74, 56, 4, WHITE), box(42, 28, 12, 7, RED, 2)],
  suu: () => [box(56, 60, 60, 13, WHITE, 3), box(34, 60, 26, 13, '#e0a263', 3), box(112, 60, 9, 13, RED, 3), l('M122 54q-12-10 0-20t-2-22M132 58q12-12 4-22', GREY, 4), e(74, 88, 42, 7, PALE)],
  au: () => [ground(), ...person(46, 44, NAVY, 'laugh', 'M34 70L22 44', true), ...person(114, 44, LILAC, 'laugh', 'M126 70l12-26', true, SKIN, 'long'), ...hands([21, 42], [139, 42]), l('M80 34v-14M68 38L58 26M92 38l10-12', YELLOW, 4)],
  benkyou: () => [...person(62, 40, NAVY, 'smile', 'M50 66L44 76M74 66l14 8'), ...desk(), ...openBook(64, 56, 0.8), l('M90 76L98 56', YELLOW, 5), l('M132 76V40l-16-12', GREY, 4), f('M104 34l16-16 10 12-16 10z', RED), box(120, 72, 24, 5, GREY, 2), f('M100 40l12-4 4 34H88z', '#fff0b8')],
  ageru: () => trade(true, bouquet), morau: () => trade(false, bouquet),
  kasu: () => trade(true, cover(80, 52), true), kariru: () => trade(false, cover(80, 52), true),
  oshieru: () => lesson(true), narau: () => lesson(false),
  kakeru: () => [f('M30 104q2-32 36-32t36 32z', NAVY), ...face(66, 46, 26, 'smile'), l('M98 100Q116 82 98 58', NAVY, 12), box(88, 32, 12, 32, DARK, 5), ...hands([98, 60]), l('M110 36q6 8 0 18M121 30q10 14 0 30M132 24q15 20 0 42', DEEP, 4)],
  okuru: () => [ground(), ...house(130, 94, 0.72), box(26, 48, 44, 36, BROWN, 4), f('M43 48h10v36H43z', '#e8c9a6'), box(56, 54, 9, 11, RED, 1), speed(4, 54), arrow(78, 66, 102, 66)],
  yobu: () => [ground(GREY), ...person(34, 44, NAVY, 'laugh', 'M46 70L60 40', true), ...hands([61, 38]), l('M70 30l8-6M74 42h10M66 20l4-8', PEACH, 3.5), ...front(119, 94, 1.55, YELLOW), box(108, 48, 22, 9, NAVY, 3)],
  hanasu: () => [...person(38, 60, NAVY, 'laugh'), ...person(122, 60, LILAC, 'laugh', '', false, SKIN, 'long'), box(38, 8, 46, 26, WHITE, 9), f('M46 32l-2 12 12-11z', WHITE), box(88, 18, 40, 24, LIGHT, 9), f('M118 40l4 9-14-8z', LIGHT), l('M48 17h26M48 25h16', NAVY, 3), l('M97 27h22M97 34h12', LILAC, 3)],
  harau: () => [box(92, 40, 58, 50, GREY, 6), box(98, 46, 46, 16, DARK, 3), t(121, 58, 11, '¥980', YELLOW), ...[0, 1, 2, 3, 4, 5].map((i) => box(100 + (i % 3) * 15, 68 + Math.floor(i / 3) * 10, 11, 7, WHITE, 2)), l('M0 96L34 72', NAVY, 14), box(30, 48, 48, 26, SAGE, 3), c(54, 61, 8, WHITE), t(54, 66, 12, '¥', GREEN), l('M30 74l14-6', SKIN, 9), arrow(66, 88, 88, 88)],
  arau: () => [l('M36 16h42q10 0 10 14', GREY, 11), box(50, 4, 18, 8, GREY, 3), l('M88 34v36', '#8fc3ee', 10), l('M0 98Q36 92 78 74M160 98q-36-6-66-24', NAVY, 14), l('M44 90Q66 84 86 72M120 88q-14-4-32-14', SKIN, 12), c(66, 66, 7, WHITE), c(108, 64, 9, WHITE), c(122, 74, 5, WHITE), c(54, 74, 4, WHITE), drop(70, 48), drop(110, 44), e(88, 98, 40, 4, '#cfe6fb')],
  akeru: () => windowPane(true), shimeru: () => windowPane(false), tsukeru: () => screen(true), kesu: () => screen(false),
  oku: () => shelf(true), toru2: () => shelf(false), ireru: () => carton(true), dasu: () => carton(false),
  noru: () => train([...walker(24, 47, NAVY), arrow(46, 60, 80, 60)]), oriru: () => train([...walker(24, 47, NAVY, -1), arrow(84, 60, 48, 60)]),
  aruku: () => [ground(), ...walker(84, 43, NAVY), e(48, 90, 7, 2.500, GREY), e(28, 90, 7, 2.500, GREY), e(10, 90, 6, 2.500, GREY), ...flower(134, 66, YELLOW)],
  hashiru: () => [ground(), ...walker(90, 42, NAVY, 1, 'laugh', true), speed(28, 46), c(54, 88, 5, PALE), c(44, 84, 4, PALE), c(40, 90, 3, PALE)],
  tenisu: () => [l('M56 62L38 94', BROWN, 8), e(74, 38, 26, 31, NAVY), e(74, 38, 21, 26, WHITE), l('M60 20v36M70 13v50M80 13v50M89 22v32M55 28h38M53 39h42M56 50h37', DEEP, 1.5), c(126, 50, 12, '#d8e06a'), l('M117 42q8 8 1 17M135 42q-8 8-1 17', WHITE, 2.5), l('M112 28l-5-8M126 28v-9M140 32l6-7', PEACH, 3)],
  toranpu: () => [f('M34 34l28-12 20 52-28 12z', WHITE), l('M34 34l28-12 20 52-28 12z', GREY, 2), f('M66 20h32v58H66z', WHITE), l('M66 20h32v58H66z', GREY, 2), f('M102 22l28 12-20 52-28-12z', WHITE), l('M102 22l28 12-20 52-28-12z', GREY, 2), f('M54 44l8 8-3 11-9-7z', INK), heart(82, 48, 9), f('M112 42l8 11-12 8-4-10z', RED), t(74, 34, 11, '7', RED), l('M80 104V92', NAVY, 16), c(80, 88, 9, SKIN)],
  shigoto: () => [...person(56, 40, DARK, 'flat', 'M70 66l18 8'), f('M50 52h12l-6 18z', WHITE), f('M54 54h4l2 12-4 5-4-5z', RED), ...desk(), f('M92 74l10-32h38l-8 32z', GREY), f('M97 70l8-24h30l-6 24z', '#cfe6fb'), box(80, 72, 54, 5, DARK, 2), box(16, 62, 24, 5, WHITE, 1), box(14, 68, 28, 6, DEEP, 1)],
  sanpo: () => [back('#e6f1fb'), f('M0 78q80-14 160 0v26H0z', SAGE), l('M20 82V56', BROWN, 7), c(20, 42, 17, GREEN), l('M146 82V62', BROWN, 6), c(146, 48, 14, GREEN), ...walker(66, 40, NAVY), l('M80 69L104 78', RED, 2.5), e(114, 80, 13, 8, '#d9a679'), c(127, 71, 7, '#d9a679'), l('M106 86v7M121 86v7', '#b98055', 4), c(129, 70, 1.300, INK), c(134, 73, 1.800, INK), l('M124 66l-3 8', '#b98055', 4), l('M102 78l-6-8', '#b98055', 3.5)],
  sentaku: () => [...sun(140, 18, 9), l('M4 22q76 14 152 0', GREY, 3), ...shirt(44, 34, DEEP), ...shirt(108, 34, PEACH), l('M30 24v10M58 26v8M94 26v8M122 24v10', BROWN, 3.5), box(56, 84, 48, 16, BROWN, 4), c(66, 82, 6, WHITE), c(78, 80, 7, WHITE), c(92, 82, 6, WHITE)],
  souji: () => [ground(GREY), ...person(54, 42, NAVY, 'smile', 'M66 68l22-10', true), ...hands([90, 57]), l('M96 28L84 74', BROWN, 5), f('M75 72l17 4 6 17H66z', YELLOW), l('M76 84v8M84 84v8', '#dcae45', 2), c(112, 86, 7, PALE), c(124, 80, 6, PALE), c(136, 87, 5, PALE), star(128, 34, 8), star(26, 26, 6)],
  unten: () => [l('M0 92h160', GREY, 4), ...car('#7fb4e6'), ...face(96, 44, 8.500, 'smile'), l('M110 56l-7-9', INK, 3), l('M2 52h14M0 64h12M4 40h10', DEEP, 3)],
  shuuri: () => [ground(GREY), l('M44 34l-12-20', GREY, 3), box(20, 34, 82, 54, PEACH, 8), c(44, 62, 16, DARK), c(44, 62, 10, GREY), box(66, 44, 28, 10, WHITE, 3), c(72, 72, 5, WHITE), c(88, 72, 5, WHITE), l('M150 30L108 62', GREY, 9), f('M110 52l-12 4-2 12 8-3 5 6-3 8 12-2 5-14z', GREY), c(148, 32, 7, NAVY), l('M108 34l-6-8M118 26l-2-10', YELLOW, 3.5)],
  kekkon: () => [...person(54, 48, DARK, 'laugh', '', true), f('M46 60h16l-8 18z', WHITE), f('M54 61l-6-3v6zM54 61l6-3v6z', RED), f('M90 42q16-26 32 0l10 54H82z', PALE), f('M106 58q12 0 13 14l11 26H82l11-26q1-14 13-14z', WHITE), ...face(106, 46, 12, 'smile', 'long'), l('M95 38q11-9 22 0', WHITE, 4), c(94, 78, 5, PEACH), c(101, 80, 5, RED), c(97, 73, 5, YELLOW), heart(80, 20, 9), star(26, 26, 7), star(136, 24, 7)],
  okiru: () => [back('#fff3dc'), ...sun(134, 24, 11), ...bed, ...person(62, 40, NAVY, 'laugh', 'M50 64L34 40M74 64l16-24'), ...hands([33, 38], [91, 38]), f('M44 72q40-14 104 0v18H44z', LILAC), l('M44 74q40-14 104 0', MAUVE, 6)],
  neru: () => [back('#4b5182'), moon(124, 26, 13), star(96, 18, 4), star(146, 48, 5), ...bed, ...face(42, 56, 14, 'sleep'), f('M54 64q46-16 94 4v24H54z', LILAC), l('M54 66q46-16 94 4', MAUVE, 6), t(74, 38, 12, 'ぐうぐう', LIGHT)],
  tsukuru: () => [...person(44, 48, WHITE, 'smile', 'M56 74l22-10'), c(36, 28, 9, WHITE), c(52, 28, 9, WHITE), c(44, 23, 10, WHITE), box(33, 30, 22, 10, WHITE, 2), l('M33 40h22', GREY, 2), ...hands([79, 64]), box(66, 84, 88, 14, GREY, 4), l('M82 66h12', INK, 6), f('M92 60h52l-6 18h-40z', DARK), e(118, 60, 26, 6, '#565c86'), e(118, 58, 19, 6, YELLOW), l('M108 46q-5-6 0-11t0-11M126 46q-5-6 0-11t0-11', GREY, 3)],
  utau: () => [f('M58 0h44l28 104H30z', '#fff3cf'), ...person(80, 38, LILAC, 'laugh', 'M92 64L102 52M68 64L48 54', true, SKIN, 'long'), l('M104 56L96 46', DARK, 5), c(95, 44, 5, DARK), ...tune(30, 40), ...tune(124, 30, PEACH), ...tune(138, 60, GREEN), ...tune(20, 78, RED)],
  hataraku: () => [ground(GREY), ...person(58, 44, DARK, 'smile', 'M70 70l24-14M46 70L38 78', true), box(47, 66, 22, 24, WHITE, 3), f('M58 58l-6-3v6zM58 58l6-3v6z', RED), ...hands([96, 56]), e(108, 51, 24, 4, GREY), f('M96 36h20q0 13-10 13t-10-13z', WHITE), l('M102 30q-3-4 0-8M110 30q-3-4 0-8', GREY, 2.5), f('M120 36h8l-1.500 13h-5z', '#8fc3ee'), l('M136 94V78M120 78h32', BROWN, 5)],
  asobu: () => [ground(), ...person(30, 44, NAVY, 'laugh', 'M42 68l16-14', true), ...person(130, 44, LILAC, 'laugh', 'M118 68l-16-14', true, SKIN, 'long'), l('M54 40q8-14 14-18M106 40q-6-12-12-17', DEEP, 3), c(80, 20, 11, RED), l('M70 16q10 8 20 0M80 9v22', WHITE, 2.5)],
  oyogu: () => [back('#dff0fd'), f('M0 60q20-10 40 0t40 0 40 0 40 0v44H0z', '#a9d3f3'), l('M66 66Q92 34 112 58', SKIN, 9), ...face(64, 52, 15, 'laugh', false), f('M49 48a15 15 0 0 1 30 0q-15-7-30 0z', RED), f('M0 72q20-10 40 0t40 0 40 0 40 0v32H0z', '#7fb9ea'), l('M14 88q10-6 20 0M70 92q10-6 20 0M118 86q10-6 20 0', WHITE, 3), drop(122, 44), drop(132, 52, 3), drop(110, 38, 3)],
  matsu: () => [ground(GREY), l('M124 94V40', GREY, 5), c(124, 26, 18, NAVY), t(124, 30, 11, 'バス', WHITE), ...person(76, 44, NAVY, 'flat', 'M64 70l4 8 14-2', true), ...clock(28, 36, 15, 4), l('M52 26h2M60 26h2M68 26h2', INK, 4)],
  motsu: () => [ground(GREY), ...person(74, 42, NAVY, 'smile', 'M86 66L104 70M62 66L50 76', true), l('M102 72v-6h14v6', DARK, 4), box(90, 72, 40, 22, RED, 5), l('M100 72v22M120 72v22', '#f0a39c', 3), ...bag(46, 76, YELLOW)],
  owaru: () => [ground(), l('M100 94V22M150 94V22', GREY, 4), box(98, 12, 54, 18, WHITE, 2), ...Array.from({ length: 12 }, (_, i) => f(p`M${98 + i * 9 - (i > 5 ? 54 - 9 : 0)} ${i > 5 ? 21 : 12}h9v9h-9z`, (i + (i > 5 ? 1 : 0)) % 2 ? WHITE : INK)), l('M100 62q24 10 50 0', RED, 4), ...walker(66, 42, NAVY, 1, 'laugh', true), star(28, 30, 8), star(44, 60, 5)],
  yasumu: () => [ground(), l('M18 94V24M142 94V24', BROWN, 8), c(18, 22, 18, GREEN), c(142, 22, 18, GREEN), l('M20 44Q80 104 140 44', RED, 4), l('M66 70q26 8 48-8', NAVY, 15), ...face(50, 56, 13, 'sleep'), f('M34 56Q80 104 126 56 80 78 34 56z', PEACH), ...tune(80, 30)],
  shinu: () => [back('#eceef6'), l('M10 94H150', GREY, 4), box(60, 20, 40, 56, '#aab0c8', 5), box(48, 74, 64, 18, '#8f96b4', 3), l('M80 32v30', PALE, 4), ...flower(30, 62, WHITE), ...flower(130, 62, WHITE), l('M72 74q-4-8 0-14M88 74q4-8 0-14', '#d5d8e6', 2)],
  isogu: () => [ground(GREY), ...walker(72, 42, DARK, 1, 'worry', true), box(28, 66, 22, 16, BROWN, 3), ...clock(132, 34, 16, 9), drop(56, 28), drop(48, 40, 3), l('M8 50h14M4 90h14', DEEP, 3)],
  abiru: () => [box(0, 0, 160, 104, '#e6f3fd', 1), l('M140 104V16q0-8-8-8h-28', GREY, 5), f('M80 18q2-10 24-10v10z', GREY), box(66, 17, 40, 6, GREY, 3), l('M70 30v10M82 28v8M94 30v10M104 28v14M64 44v8M108 50v8', '#7fb4e6', 3), ...person(86, 56, SKIN, 'laugh', 'M74 82L66 58M98 82l12-18'), c(80, 40, 6, WHITE), c(90, 38, 7, WHITE), c(98, 44, 5, WHITE), ...[56, 70, 84, 98, 112].map((x, i) => c(x, 98 + (i % 2) * 3, 10, WHITE))],
  kiru: () => [ground(GREY), f('M62 40l-26 10 4 30 16-2-4 16h56l-4-16 16 2 4-30-26-10z', LILAC), f('M80 46L70 38h20z', SKIN), l('M69 38l16 26M91 38L77 60', WHITE, 5), box(60, 62, 40, 14, RED, 2), l('M62 69h36', YELLOW, 2.5), c(50, 78, 3, WHITE), c(110, 74, 3, WHITE), c(66, 88, 3, WHITE), c(94, 86, 3, WHITE), ...face(80, 26, 14, 'smile', 'long'), star(24, 28, 8), star(138, 26, 8)],
  kiru2: () => [box(12, 72, 136, 16, BROWN, 5), l('M50 62H22', '#f0924e', 18), f('M12 54l-8-6 2 9-5 5 12 5z', GREEN), e(62, 62, 5, 10, '#f0924e'), e(62, 62, 2.500, 6, '#f8b98a'), e(76, 66, 5, 8, '#f0924e'), e(90, 68, 9, 4, '#f0924e'), e(90, 66, 6, 2, '#f8b98a'), f('M50 66V20h16q4 24-6 46z', PALE), l('M58 24V8', DARK, 10), l('M160 2L70 15', NAVY, 14), c(62, 16, 9, SKIN)],
  dekiru: () => [ground(), ...person(48, 44, NAVY, 'laugh', 'M60 70L74 42M36 70L26 76', true), ...hands([75, 39]), c(118, 46, 26, GREEN), tick(117, 46, 14, WHITE, 7), star(88, 20, 7), star(142, 84, 6)],
  wakaru: () => [f('M26 104q2-30 34-30t34 30z', NAVY), ...face(60, 50, 25, 'laugh'), l('M94 82Q110 72 104 56', NAVY, 9), ...hands([104, 53]), l('M124 8V2M106 16l-6-5M142 16l6-5M102 34h-7M146 34h7', YELLOW, 3.5), c(124, 30, 14, '#ffe08a'), box(118, 43, 12, 9, GREY, 2), l('M119 28l5 5 5-5', '#d99a2b', 2)],
  tetsudau: () => [ground(), ...person(30, 44, NAVY, 'laugh', 'M42 68l16 8', true), ...person(130, 44, LILAC, 'laugh', 'M118 68l-16 8', true, SKIN, 'long'), box(56, 50, 48, 34, BROWN, 4), f('M74 50h12v34H74z', '#e8c9a6'), heart(80, 26, 8)],
  tsukareru: () => [...desk(), l('M72 74Q78 48 44 58', NAVY, 22), ...face(42, 58, 14, 'worry'), l('M72 76H20', NAVY, 9), ...hands([18, 76]), drop(20, 40), drop(62, 34, 3), l('M100 24h34v22h-34z', GREY, 4), box(136, 31, 5, 8, GREY, 1), box(104, 28, 6, 14, RED, 1), l('M112 64q8-6 16 0t16 0', DEEP, 3)],
  deru: () => [f('M0 0h72v94H0z', '#eadfd3'), ground(), box(18, 18, 40, 76, BROWN, 3), box(23, 23, 30, 71, DARK, 1), f('M23 23L6 30v64l17 0z', '#dcb58f'), c(10, 62, 2.500, YELLOW), ...walker(92, 43, NAVY, 1, 'laugh'), arrow(116, 58, 144, 58), ...sun(140, 18, 8)],
  tomeru: () => [f('M0 74h160v30H0z', GREY), l('M126 74V52', DARK, 5), box(110, 4, 32, 52, DARK, 8), c(126, 17, 8, RED), c(126, 31, 6, '#565c86'), c(126, 44, 6, '#565c86'), l('M106 78h48', WHITE, 6), ...front(52, 94, 2.300, NAVY), l('M106 12l-8-4M104 22h-9', RED, 3)],
  miseru: () => [ground(), ...person(30, 46, NAVY, 'smile', 'M42 72L58 58', true), ...person(130, 46, LILAC, 'laugh', '', true, SKIN, 'long'), ...photo(76, 50), ...hands([58, 58]), l('M112 46h-4M104 46h-4', PEACH, 3.5), star(112, 22, 7)],
  shokuji: () => [...person(42, 36, NAVY, 'laugh'), ...person(118, 36, LILAC, 'laugh', '', false, SKIN, 'long'), box(6, 72, 148, 9, BROWN, 3), l('M20 81v15M140 81v15', '#a8794f', 6), f('M31 60h22q0 12-11 12t-11-12z', YELLOW), e(42, 60, 11, 4, WHITE), f('M107 60h22q0 12-11 12t-11-12z', YELLOW), e(118, 60, 11, 4, WHITE), e(80, 70, 20, 4, WHITE), l('M66 64h26', '#7fb4e6', 9), f('M92 64l9-7v14z', '#7fb4e6'), c(71, 63, 1.300, INK)],
  kopii: () => [ground(GREY), box(20, 40, 72, 54, GREY, 6), box(18, 28, 76, 12, '#9aa0b8', 4), l('M24 42h64', '#fff0a0', 4), box(26, 50, 22, 12, DARK, 3), c(60, 56, 4, GREEN), c(72, 56, 4, RED), box(58, 72, 34, 6, DARK, 2), ...[98, 122].flatMap((x, i): S => [box(x, 46 + i * 6, 30, 40, WHITE, 2), l(p`M${x} ${46 + i * 6}h30v40h-30z`, DEEP, 2), ...flower(x + 15, 56 + i * 6)])],
  hairu: () => [f('M88 0h72v94H88z', '#eadfd3'), ground(), box(102, 18, 40, 76, BROWN, 3), box(107, 23, 30, 71, DARK, 1), f('M137 23l17 7v64h-17z', '#dcb58f'), c(150, 62, 2.500, YELLOW), ...walker(44, 43, NAVY, 1, 'laugh'), arrow(68, 58, 98, 58), ...sun(20, 18, 8)],
  sumu: () => [ground(), f('M30 94V46h88v48z', BLUE), f('M18 48L74 8l56 40z', NAVY), box(40, 52, 40, 42, '#fff3cf', 2), f('M46 94q0-15 14-15t14 15z', NAVY), ...face(60, 68, 11, 'laugh'), box(90, 60, 20, 34, BROWN, 2), c(106, 78, 2, YELLOW), heart(74, 32, 7), f('M142 54q-13-15-13-24a13 13 0 0 1 26 0q0 9-13 24z', RED), c(142, 30, 5, WHITE)],
  shiru: () => [f('M16 104q2-30 34-30t34 30z', NAVY), ...face(50, 52, 25, 'smile'), c(82, 40, 3.500, WHITE), c(90, 32, 5, WHITE), e(124, 38, 34, 32, WHITE), f('M100 62q2-16 18-16t18 16q-18 12-36 0z', LILAC), ...face(118, 34, 13, 'smile', 'long'), tick(142, 54, 8, GREEN, 6)],
  uru: () => [ground(), box(6, 16, 86, 12, GREEN, 3), ...[20, 46, 72].map((x) => box(x, 16, 12, 18, WHITE, 3)), l('M10 28v46M88 28v46', GREY, 3), ...person(46, 48, NAVY, 'laugh', 'M58 72L92 58'), box(6, 72, 86, 22, BROWN, 3), ...apple(20, 64, 0.6), ...apple(38, 64, 0.6), ...ghost(person(134, 44, LILAC, 'smile', 'M122 70L110 62', true, SKIN, 'long')), ...apple(99, 54, 0.7), box(60, 60, 24, 13, WHITE, 2), t(72, 70, 9, '¥100', RED), arrow(98, 82, 120, 82)],
  odoru: () => [f('M20 98a60 9 0 0 1 120 0z', MAUVE), l('M72 78l-10 18M88 78l18 6', SKIN, 6), f('M68 58h24l14 24q-26 8-52 0z', RED), ...person(80, 32, RED, 'laugh', 'M92 54L112 34M68 54L46 64', false, SKIN, 'long'), ...hands([113, 32], [45, 65]), f('M66 60h28l12 22q-26 8-52 0z', RED), l('M36 26q-10 12-4 26M124 62q8-8 6-20', DEEP, 3), ...tune(28, 82), ...tune(134, 24, PEACH), ...tune(20, 40, GREEN)],
  suwaru: () => [ground(), l('M48 34v60M48 72h38M86 72v22', BROWN, 7), l('M66 46v18', NAVY, 22), l('M66 68h28', HAIR, 10), l('M94 68v24h8', HAIR, 8), l('M70 50l20 12', NAVY, 7), ...hands([92, 63]), ...face(66, 26, 13, 'laugh'), arrow(128, 26, 128, 60)],
  tamesu: () => [f('M16 104q2-32 36-32t36 32z', NAVY), ...face(52, 44, 27, 'smile'), f('M94 34h44l-22 28z', LIGHT), f('M101 43h30l-15 19z', PEACH), l('M116 62v24M105 88h22', GREY, 3.5), l('M124 38l8-16', RED, 3), c(132, 21, 4, RED), l('M76 98Q104 100 113 78', NAVY, 12), ...hands([116, 74]), t(96, 24, 22, '？', NAVY), star(148, 60, 7)],
  narabu: () => [ground(GREY), box(126, 14, 34, 80, RED, 3), box(132, 24, 26, 26, '#fff3cf', 2), l('M126 58h34', WHITE, 4), ...person(98, 44, LILAC, 'smile', '', true, SKIN, 'long'), ...person(62, 44, GREEN, 'smile', '', true), ...person(26, 44, NAVY, 'laugh', '', true), arrow(20, 16, 104, 16)],
  shinpai: () => [f('M12 104q2-30 34-30t34 30z', NAVY), ...face(46, 52, 25, 'worry'), l('M30 92Q22 84 26 74M62 92q8-8 4-18', NAVY, 9), ...hands([27, 72], [65, 72]), c(80, 36, 3.500, WHITE), c(88, 28, 5, WHITE), e(124, 32, 34, 27, WHITE), c(112, 28, 10, GREY), c(124, 23, 12, GREY), c(137, 29, 9, GREY), box(104, 28, 42, 9, GREY, 4), f('M126 36l-9 12h7l-3 9 12-13h-8l4-8z', YELLOW), drop(20, 40, 3)],
  wasureru: () => [ground(GREY), l('M14 74h58M20 74v18M66 74v18', BROWN, 6), ...bag(43, 72, RED), l('M24 40l-6-6M43 34V24M62 40l6-6', YELLOW, 4), ...walker(116, 43, NAVY), arrow(134, 74, 154, 74), t(140, 24, 22, '？', NAVY)],
  tariru: () => [ground(GREY), ...[24, 62, 100].flatMap((x): S => [l(p`M${x - 11} 58v36M${x - 11} 78h22v16`, BROWN, 6)]), ...[24, 62, 100].flatMap((x) => face(x, 28, 12, 'smile', x === 62 ? 'long' : true)), ...face(138, 28, 12, 'worry'), ...['M127 58v6M127 70v6M127 84v8', 'M133 78h5M143 78h6M149 86v6'].map((d) => l(d, RED, 4)), drop(154, 18, 3)],
  kowareru: () => [ground(GREY), l('M58 22l8 70', BROWN, 8), l('M64 62h42', BROWN, 9), l('M102 64l2 14', BROWN, 8), l('M116 92l22-6', BROWN, 8), l('M61 40h34M95 40l4 22', BROWN, 5), l('M104 80l-6 5 8 1-5 6', DARK, 2.500), l('M124 60l10-6M126 70l12 1M118 50l4-11', PEACH, 4), cross(30, 34, 9)],
  tsukau: () => [box(66, 6, 54, 92, DARK, 9), box(72, 16, 42, 66, '#cfe6fb', 3), ...[0, 1, 2, 3, 4, 5].map((i) => box(77 + (i % 2) * 18, 22 + Math.floor(i / 2) * 18, 13, 13, [PEACH, GREEN, YELLOW, NAVY, RED, LILAC][i]!, 3)), c(93, 90, 4, GREY), l('M88 47a14 14 0 1 1 28 0 14 14 0 1 1-28 0', WHITE, 3.5), l('M160 104L134 84', NAVY, 16), l('M130 80L102 48', SKIN, 11), l('M28 30l14 8M18 54h18M28 78l14-8', PEACH, 3.5)],
};

export const action = (id: Id): Shape[] => ACTIONS[id]();
