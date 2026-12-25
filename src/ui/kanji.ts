import type { AppStore } from '../storage/store';
import { lessonName, type Entry } from '../domain/library';
import type { KanjiItem } from '../domain/pack';
import { splitReading } from '../domain/kanji';
import { button, fold, h, heading, jp, mixed, segments, svg, toast, type Child, type Screen, type Shape } from './dom';
import { sayButton } from './voice';

type Sign = Entry<KanjiItem>;
const link = (e: Sign): string => `#kanji/${e.key.slice('kanji:'.length)}`;

export const kanjiGrid = (list: Sign[]): HTMLElement => h('ul', { class: 'signs' }, ...list.map((e) => h('li', {}, h('a', { href: link(e) }, jp(e.item.char, 'emblem'), h('small', {}, e.item.fr.split(', ')[0])))));

/** `#kanji` : tous les signes. `#kanji/<lot>/<leçon>/<id>` : la fiche, dans l'ordre de la feuille du cours. */
export function kanjiScreen(store: AppStore): Screen {
  const groups = store.library.kanjiGroups();
  const all = groups.flatMap((g) => g.list);
  const at = all.findIndex((e) => link(e) === location.hash);
  if (at >= 0) return { el: sheet(store, all[at]!, all[at - 1], all[at + 1]) };
  return { el: h('main', { class: 'page' }, heading('Kanji', h('span', { class: 'count' }, String(all.length))), ...(all.length ? groups.map(({ lesson, list }, i) => h('section', { class: 'card rows group' },
    fold(lesson.key, h('span', { class: 'two-lines' }, h('small', {}, lessonName(lesson.lesson)), h('strong', {}, mixed(lesson.lesson.title))), String(list.length),
      () => [lesson.lesson.sheets ? h('a', { class: 'link', href: `#cours/${lesson.key}` }, 'Lire l’introduction') : null, kanjiGrid(list)], !i)))
    : [h('p', { class: 'hint' }, 'Tes kanji apparaîtront ici dès qu’une leçon en contiendra.')])) };
}

/** Les trois rubriques de la feuille : lectures, mots, écriture, avec une case pour s'entraîner. */
function sheet(store: AppStore, e: Sign, before?: Sign, after?: Sign): HTMLElement {
  const k = e.item;
  const read = (name: string, cls: string, hint: string, list: string[]): Child => (list.length ? h('div', { class: 'reads' }, h('span', { class: 'hint' }, h('strong', {}, name), hint),
    h('span', {}, ...list.map((r) => { const [a, b] = splitReading(r); return h('span', { lang: 'ja', class: `jp ${cls}` }, a, b ? h('small', {}, `(${b})`) : null); }))) : null);
  const part = (title: string, ...content: Child[]): HTMLElement => h('section', { class: 'card' }, h('h2', {}, title), ...content);
  const step = (x: Sign | undefined, name: string): HTMLElement => (x ? h('a', { class: 'btn', href: link(x), 'aria-label': `${name} : ${x.item.fr}` }, h('span', {}, name === 'Précédent' ? '‹ ' : null, jp(x.item.char), name === 'Suivant' ? ' ›' : null)) : h('span'));
  return h('main', { class: 'page' },
    h('header', { class: 'lesson-head' }, jp(k.char, 'emblem tint-0'), h('div', {}, h('h1', {}, k.fr), k.note ? h('p', { class: 'hint' }, mixed(k.note)) : null)),
    k.on.length + k.kun.length ? part('Lectures', read('ON', 'on', 'chinoise', k.on), read('KUN', 'kun', 'japonaise', k.kun)) : null,
    k.words?.length ? part('Mots', h('ul', { class: 'words' }, ...k.words.map((w) => h('li', {}, jp(w.jp), h('span', { class: 'hint' }, w.fr), sayButton(w.jp))))) : null,
    k.strokes?.length ? part('Écriture', ...writing(k.strokes, (ok) => { void store.answer('kanji/ecriture', ok, e.key); })) : null,
    h('div', { class: 'steps-nav', role: 'group', 'aria-label': 'Autres kanji' }, step(before, 'Précédent'), step(after, 'Suivant')));
}

/** Le tracé animé, la case où dessiner, puis une vignette par trait. Seul le dessin de mémoire compte comme une réponse. */
export function writing(strokes: readonly string[], answer: (ok: boolean) => void): Child[] {
  const box = (cls: string, shapes: Shape[]): SVGSVGElement => svg(cls, '0 0 109 109', [['path', { class: 'guide', d: 'M54.500 4v101M4 54.500h101' }], ...shapes]);
  const line = (d: string, cls: string): Shape => ['path', { d, class: cls, pathLength: '1' }];
  const big = box('trace', strokes.map((d) => line(d, 'done')));
  const lines = [...big.querySelectorAll<SVGPathElement>('.done')];
  let running: Animation[] = [];
  const play = (): void => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !lines[0]?.animate) return;
    running.forEach((a) => a.cancel());
    running = lines.map((l, i) => l.animate([{ strokeDasharray: '0 1.1', opacity: 0 }, { strokeDasharray: '0 1.1', opacity: 1, offset: 0.01 }, { strokeDasharray: '1.1 0', opacity: 1 }], { duration: 520, delay: 200 + i * 620, fill: 'backwards', easing: 'ease-in-out' }));
  };
  const again = button('btn', play, 'Revoir le tracé');
  requestAnimationFrame(play);
  const stage = h('div', { class: 'section' });
  const watch = (): void => stage.replaceChildren(h('div', { class: 'trace-box' }, big, h('div', { class: 'section' }, button('btn primary', () => { void practise(); }, 'Dessiner'), again)));
  const MODES = ['Avec le modèle', 'De mémoire'] as const;
  /** La case à dessiner se charge à la première utilisation. */
  async function practise(): Promise<void> {
    const pad = await import('./pad').catch(() => { toast('La zone de dessin n’a pas pu se charger. Vérifie ta connexion.', true); return null; });
    if (!pad) return;
    const box = h('div'), open = (name: string): void => { const memory = name === MODES[1]; box.replaceChildren(pad.padView(strokes, { mode: memory ? 'memoire' : 'modele', again: true, done: ({ ok }) => { if (memory) answer(ok); } })); };
    open(MODES[0]);
    stage.replaceChildren(segments('Façon de dessiner', MODES, MODES[0], open), box, button('btn quiet', watch, 'Revoir le tracé'));
  }
  watch();
  return [h('p', { class: 'hint' }, `${strokes.length} trait${strokes.length > 1 ? 's' : ''}`), stage,
    h('ol', { class: 'frames' }, ...strokes.map((_, i) => h('li', { 'aria-label': `Trait ${i + 1}` }, box('', strokes.slice(0, i + 1).map((d, j) => line(d, j === i ? 'now' : 'done'))))))];
}
