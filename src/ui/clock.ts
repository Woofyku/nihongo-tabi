import { digits, hourKana, minuteKana, otherWay, type Time } from '../domain/clock';
import type { AppStore } from '../storage/store';
import { demoPlace } from './entry';
import { assembled, button, h, heading, jp, mixed, svg, type Screen, type Shape } from './dom';

/** Cadran à aiguilles. La description donne l'heure en chiffres, jamais sa lecture. */
export function clockView(t: Time): HTMLElement {
  const at = (turn: number, r: number): string => { const a = 2 * Math.PI * turn; return `${(60 + r * Math.sin(a)).toFixed(1)} ${(60 - r * Math.cos(a)).toFixed(1)}`; };
  const line = (cls: string, turn: number, from: number, to: number): Shape => ['path', { class: cls, d: `M${at(turn, from)}L${at(turn, to)}` }];
  return h('div', { class: 'clock', role: 'img', 'aria-label': `Horloge : ${digits(t)}` }, svg('', '0 0 120 120', [
    ['circle', { class: 'dial', cx: '60', cy: '60', r: '56' }],
    ...Array.from({ length: 12 }, (_, i) => line('mark', i / 12, 48, 51)),
    ...[12, 3, 6, 9].map((n): Shape => { const [x, y] = at(n / 12, 40).split(' '); return ['text', { x: x!, y: (Number(y) + 4).toFixed(1) }, String(n)]; }),
    line('hour', (t.h % 12) / 12 + t.m / 720, 0, 26), line('minute', t.m / 60, 0, 42), ['circle', { class: 'pin', cx: '60', cy: '60', r: '4' }],
  ]), h('strong', {}, digits(t)));
}

/** `#heure` : régler l'horloge et lire l'heure en toutes lettres. */
export function clockScreen(store: AppStore, now = new Date()): Screen {
  const time: Time = { h: now.getHours() % 12 || 12, m: now.getMinutes() };
  const face = h('div', { class: 'section center', 'aria-live': 'polite' });
  function draw(): void {
    const other = otherWay(time.h, time.m);
    face.replaceChildren(clockView(time), time.m ? assembled(hourKana(time.h), minuteKana(time.m), 'large') : h('div', { class: 'pair large' }, jp(hourKana(time.h), 'stem')), h('p', { class: 'hint' }, ...(other ? ['On dit aussi ', jp(other), '.'] : ['\u00a0'])));
    hours.sync(); minutes.sync();
  }
  function knob(label: string, get: () => number, set: (n: number) => void, min: number, count: number): { el: HTMLElement; sync: () => void } {
    const range = h('input', { type: 'range', min: String(min), max: String(min + count - 1), 'aria-label': label, input: () => { set(Number(range.value)); draw(); } });
    const step = (d: number): void => { set(min + ((get() - min + d + count) % count)); draw(); };
    const small = (sign: string, d: number, title: string): HTMLElement => { const b = button('btn step-btn', () => step(d), sign); b.setAttribute('aria-label', title); return b; };
    return { el: h('div', { class: 'knob' }, h('span', { class: 'hint' }, label), h('div', {}, small('−', -1, `${label} : moins un`), range, small('+', 1, `${label} : plus un`))), sync: () => { range.value = String(get()); } };
  }
  const hours = knob('Heures', () => time.h, (n) => { time.h = n; }, 1, 12), minutes = knob('Minutes', () => time.m, (n) => { time.m = n; }, 0, 60);
  draw();
  const rule = (...text: string[]): HTMLElement => h('ul', { class: 'points card' }, ...text.map((x) => h('li', {}, mixed(x))));
  return { el: h('main', { class: 'page' }, heading('L’heure'),
    h('section', { class: 'card' }, face, hours.el, minutes.el),
    h('section', { class: 'section' }, h('h2', {}, 'Ce qui change'), rule('Trois heures à part : 4 se dit よじ, 7 しちじ et 9 くじ.', 'Après 2, 5, 7 et 9, on dit ふん. Après 1, 3, 4, 6, 8 et 10, on dit ぷん.', 'Les dizaines donnent じゅっぷん : にじゅっぷん, さんじゅっぷん.', 'La demie : はん. Avant l’heure : ごふんまえ, « moins cinq ».', 'Matin ou après-midi, devant l’heure : 午前[ごぜん] くじ, 午後[ごご] ろくじ.')),
    h('section', { class: 'section' }, h('h2', {}, 'De quand à quand'), h('div', { class: 'card' }, ...demoPlace(store.library, 'duree'))),
    h('a', { class: 'btn', href: '#compter' }, 'Voir les tableaux complets'), h('a', { class: 'btn primary', href: '#exercices/theme/heure' }, 'S’exercer')) };
}
