import type { COUNTER_SCENES } from '../domain/pack';
import { BROWN, DEEP, GREEN, GREY, INK, LIGHT, LILAC, NAVY, PEACH, RED, SKIN, WHITE, YELLOW, apple, box, c, cake, e, f, face, ground, l, person, shirt, t, type S } from './brush';

/** Ce que compte chaque classificateur, comme les vignettes du cours. */
type Id = (typeof COUNTER_SCENES)[number];
const dial = (x: number, y: number, r: number): S => [c(x, y, r, NAVY), c(x, y, r - 5, WHITE), ...[0, 1, 2, 3].map((i) => c(x + Math.round(Math.sin(i * Math.PI / 2) * (r - 11)), y - Math.round(Math.cos(i * Math.PI / 2) * (r - 11)), 2.5, GREY))];
const TALLIES: Record<Id, () => S> = {
  'c-kai': () => [box(30, 12, 100, 82, WHITE, 8), f('M30 30v-10q0-8 8-8h84q8 0 8 8v10z', PEACH), l('M54 6v12M106 6v12', INK, 4), ...[0, 1, 2].flatMap((r): S => [0, 1, 2, 3, 4].map((k) => box(39 + k * 17, 37 + r * 18, 12, 12, LIGHT, 3))), ...[[1, 0], [4, 1], [2, 2]].map(([k, r]) => l(`M${40 + k! * 17} ${43 + r! * 18}l4 5 8-11`, RED, 4))],
  'c-tsu': () => [...apple(44, 40, 1.35), c(116, 40, 21, '#f3a34f'), f('M116 24l-9-5q9-5 9 5 1-9 9-5z', GREEN), c(56, 84, 11, YELLOW), c(56, 84, 5, '#f5f5fa'), l('M67 84h38M94 84v9M104 84v9', YELLOW, 6)],
  'c-nin': () => [ground(GREY), ...person(34, 44, LILAC, 'smile', '', true, SKIN, 'long'), ...person(80, 44, NAVY, 'laugh', '', true), ...person(126, 44, GREEN, 'smile', '', true)],
  'c-ban': () => [box(34, 6, 78, 92, WHITE, 5), ...[0, 1, 2, 3].flatMap((i): S => [t(46, 27 + i * 21, 13, String(i + 1), i === 1 ? RED : INK), l(`M58 ${22 + i * 21}h42`, i === 1 ? PEACH : GREY, 4)]), l('M160 66L136 54', NAVY, 17), l('M132 52L112 44', SKIN, 9), c(132, 53, 8.500, SKIN)],
  'c-mai': () => [...shirt(108, 30, NAVY), l('M108 40v32', WHITE, 1.500), f('M12 22l44-8 6 32-44 8z', WHITE), l('M12 22l44-8 6 32-44 8zM14 23l24 14 16-22', GREY, 2.500), f('M26 62h34v30H26z', WHITE), l('M26 62h34v30H26z', PEACH, 3), c(43, 77, 8, RED)],
  'c-hai': () => [l('M52 44h10q9 0 9 11v8q0 11-9 11h-10', GREY, 6), box(16, 34, 38, 54, '#f0bd57', 6), c(22, 32, 8, WHITE), c(35, 28, 10, WHITE), c(48, 32, 8, WHITE), f('M80 44h24l-4 44H84z', LIGHT), f('M82 60h20l-2.500 28H84z', '#a9d3f3'), l('M144 66q12-2 9 9t-13 6', PEACH, 4), f('M114 60h32q0 28-16 28t-16-28z', PEACH), e(130, 60, 16, 4.500, BROWN), l('M124 50q-4-5 0-10M135 50q-4-5 0-10', GREY, 3)],
  'c-hon': () => [f('M10 30h10v13H10z', PEACH), f('M20 30h46v13H20z', YELLOW), f('M66 30l16 6.500-16 6.500z', SKIN), f('M77 34.500l5 2-5 2z', INK), f('M14 62q8 26 44 24 22-3 26-20l-7-2q-10 13-28 10-18-3-29-16z', '#f4d35e'), f('M80 58h6v9l-7-2z', BROWN), f('M118 6h16v20q10 7 10 20v42q0 6-6 6h-24q-6 0-6-6V46q0-13 10-20z', GREEN), box(108, 50, 36, 24, WHITE, 1), box(116, 2, 20, 8, YELLOW, 2)],
  'c-sai': () => [...cake(80, 90), ...[68, 92].flatMap((x): S => [l(`M${x} 62v-12`, NAVY, 3.500), c(x, 44, 4, YELLOW)]), ...face(26, 60, 15, 'laugh', 'long'), ...face(134, 60, 15, 'smile')],
  'c-ji': () => [...dial(80, 52, 44), l('M80 52V24', INK, 4), l('M80 52L64 60', RED, 7), c(80, 52, 4, INK)],
  'c-fun': () => [...dial(80, 52, 44), f('M80 52V18a34 34 0 0 1 34 34z', LIGHT), l('M80 52L66 60', GREY, 6), l('M80 52h30', RED, 5), l('M88 25a29 29 0 0 1 18 18l4-7M106 43l-7-2', DEEP, 3), c(80, 52, 4, INK)],
};

export const tally = (id: Id): S => TALLIES[id]();
