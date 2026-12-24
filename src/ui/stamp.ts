import { svg } from './dom';

const at = (r: number, a: number): string => `${(24 + r * Math.cos(a)).toFixed(1)} ${(24 + r * Math.sin(a)).toFixed(1)}`;
/** はなまる : la fleur que les professeurs japonais dessinent sur un devoir réussi. Une spirale, puis huit pétales. */
const HANAMARU = `M${Array.from({ length: 54 }, (_, i) => at(1 + i * 0.155, i / 4 - 1)).join('L')}M${at(13.4, 0)}${Array.from({ length: 8 }, (_, i) => `A6 6.6 0 0 1 ${at(13.4, (i + 1) * Math.PI / 4)}`).join('')}`;

/** Réservé à une leçon entièrement lue. */
export const stamp = (): SVGSVGElement => svg('hanamaru', '5 5 38 38', [['path', { d: HANAMARU }]]);
