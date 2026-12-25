import type { Entry, Library } from '../domain/library';
import type { VocabItem } from '../domain/pack';
import { conjugate, isException, type Verb } from '../domain/conjugation';
import { SOUND_ROWS, breaksRow, groupNumber, soundRow, type SoundForm } from '../domain/verbs';
import { button, fold, h, jp, mixed, rows, type Child } from './dom';

export type VerbEntry = Entry<VocabItem> & Verb;
export const link = (v: VerbEntry): string => `#verbes/${v.key.slice('vocab:'.length)}`;
/** Chaque verbe une seule fois, dans l'ordre des leçons. */
export const verbEntries = (lib: Library): VerbEntry[] => [...new Map(lib.vocab.flatMap((e): [string, VerbEntry][] => (e.item.group ? [[`${e.item.jp}${e.item.group}`, { ...e, jp: e.item.jp, group: e.item.group }]] : []))).values()];

/** Ce qui distingue chaque tableau. */
const SOUND_TEXT: Record<SoundForm, { intro: string; end: string; odd: (row: string) => string | undefined; two: string; three: [string, string?] }> = {
  te: {
    intro: 'Enlève ます et regarde le son juste devant : il donne la terminaison.', end: 'て', odd: (ends) => (ends === 'き' ? 'Exception : 行[い]きます donne 行[い]って.' : undefined),
    two: 'Le son devant ます est い, mais on ajoute seulement て.', three: ['して・来[き]て'],
  },
  nai: {
    intro: 'Enlève ます. Au groupe 1, le dernier son passe de la famille de い à celle de あ, puis on ajoute ない.', end: 'ない',
    odd: (ends) => (ends === 'い' ? 'Attention : い devient わ, et pas あ.' : ends === 'り' ? 'Exception : あります donne simplement ない.' : undefined),
    two: 'Le son devant ます est い, mais il ne change pas : on ajoute seulement ない.', three: ['しない・来[こ]ない', 'Attention à la lecture : 来[き]ます, mais 来[こ]ない.'],
  },
  ta: {
    intro: 'Comme la forme en て : le son devant ます donne la terminaison.', end: 'た', odd: (ends) => (ends === 'き' ? 'Exception : 行[い]きます donne 行[い]った.' : undefined),
    two: 'Le son devant ます est い, mais on ajoute seulement た.', three: ['した・来[き]た'],
  },
  dictionary: {
    intro: 'Enlève ます. Au groupe 1, le dernier son passe de la famille de い à celle de う, et rien ne s’ajoute.', end: 'る', odd: () => undefined,
    two: 'Le son devant ます est い, mais il ne change pas : on ajoute seulement る.', three: ['する・来[く]る', 'Attention à la lecture : 来[き]ます, mais 来[く]る.'],
  },
};

/** Le tableau du cours : le son devant ます donne la terminaison. On peut cacher les réponses pour s'interroger. */
export function soundTable(verbs: VerbEntry[], form: SoundForm): HTMLElement[] {
  const text = SOUND_TEXT[form];
  // Au dictionnaire, la terminaison est déjà le son qui change.
  const whole = form === 'dictionary';
  let covered = false;
  const body = h('div', { class: 'section aided' });
  const head = (from: string, to: string): HTMLElement => h('span', { class: 'te-head' }, jp(from, 'stem'), h('span', { 'aria-label': 'devient' }, '→'), jp(to, 'ending'));

  function line(v: VerbEntry): HTMLElement {
    const from = conjugate(v, 'masu').stem, to = conjugate(v, form);
    const one = v.group === 'godan';
    const answer = h('span', { class: 'to' });
    const reveal = (): void => answer.replaceChildren(jp(one && !whole ? to.stem.slice(0, -1) : to.stem, 'stem'), jp(one && !whole ? to.stem.slice(-1) + to.ending : to.ending, 'ending'));
    let hidden = covered;
    if (hidden) answer.textContent = '？'; else reveal();
    return h('a', { class: `te-line ${breaksRow(v, form) || isException(v) ? 'odd' : ''}`.trim(), href: link(v), 'data-key': v.key, click: (e) => { if (hidden) { e.preventDefault(); hidden = false; reveal(); } } },
      h('span', { class: 'from' }, jp(one ? from.slice(0, -1) : from), one ? h('mark', {}, jp(from.slice(-1))) : null, h('s', {}, jp('ます')), h('small', {}, v.item.fr)), answer);
  }
  /** Une ligne du tableau. Elle s'ouvre sur ses verbes, d'office quand on s'interroge. */
  const row = (from: string, to: string, list: VerbEntry[], note?: string): Child => (list.length ? fold(`${from}-${list.length}`, head(from, to), String(list.length), () => [note ? h('p', { class: 'note' }, mixed(note)) : null, ...list.map(line)], covered) : null);

  function draw(): void {
    const two = verbs.filter((v) => v.group === 'ichidan'), three = verbs.filter((v) => groupNumber(v) === 3);
    const one = SOUND_ROWS[form].map((r) => { const ends = r.ends.join('・'), list = verbs.filter((v) => soundRow(v, form) === r); return row(ends, r.sound + r.tail, list, ends === 'い' || list.some((v) => breaksRow(v, form)) ? text.odd(ends) : undefined); });
    toggle.textContent = covered ? 'Afficher les réponses' : 'Cacher les réponses et me tester';
    const part = (title: string, items: Child[]): HTMLElement[] => (items.some(Boolean) ? [h('h2', {}, title), rows(...items)] : []);
    body.replaceChildren(...part('Groupe 1', one), ...part('Groupe 2', [row('〜ます', `〜${text.end}`, two.filter((v) => !isException(v))),
      row('い, les exceptions', `〜${text.end}`, two.filter(isException), text.two)]), ...part('Groupe 3', [row('します・来[き]ます', text.three[0], three, text.three[1])]));
  }
  const toggle = button('btn', () => { covered = !covered; draw(); }, '');
  draw();
  return [h('p', {}, mixed(text.intro)), body, toggle, h('a', { class: 'btn primary', href: `#exercices/notion/forme/${form}` }, 'S’exercer')];
}
