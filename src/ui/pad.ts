import { FAULTS, judge, pathPoints, wellDrawn, type Mode, type Point } from '../domain/strokes';
import { button, h, svg, type Shape } from './dom';

export interface PadResult { ok: boolean; faults: number }
interface Options { mode: Mode; /** Une fois fini, proposer de recommencer. */ again?: boolean; /** Appelé une fois le dernier trait juste. */ done: (r: PadResult) => void }

const GUIDE: Shape = ['path', { class: 'guide', d: 'M54.500 4v101M4 54.500h101' }];
/** Un trait refusé deux fois : on le montre. */
const HELP_AFTER = 2;

/** Une case où tracer le kanji au doigt, trait par trait. Chaque trait juste prend la forme du modèle. */
export function padView(strokes: readonly string[], { mode, again = false, done }: Options): HTMLElement {
  const models = strokes.map(pathPoints);
  let turn = 0, faults = 0, misses = 0, helped = false, drawing: Point[] | null = null;
  const board = svg('pad', '0 0 109 109', [GUIDE]);
  board.removeAttribute('aria-hidden'); board.setAttribute('role', 'img');
  const say = h('p', { class: 'pad-say', role: 'status' }), tools = h('div', { class: 'pair-buttons' });
  const layer = (shapes: Shape[]): Element[] => [...svg('', '0 0 1 1', shapes).children];
  const trace = (ps: readonly Point[]): string => ps.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function draw(message = ''): void {
    const over = turn >= strokes.length, show = !over && (mode === 'modele' || helped), start = models[Math.min(turn, strokes.length - 1)]![0]!;
    board.replaceChildren(...layer([GUIDE, ...(mode === 'modele' ? strokes.slice(turn).map((d): Shape => ['path', { d, class: 'ghost' }]) : []),
      ...strokes.slice(0, turn).map((d): Shape => ['path', { d, class: 'done' }]),
      ...(show ? [['path', { d: strokes[turn]!, class: 'hint-stroke' }], ['circle', { class: 'from', cx: String(start[0]), cy: String(start[1]), r: '4' }]] as Shape[] : [])]));
    board.setAttribute('aria-label', over ? 'Kanji terminé' : `Case à dessiner, trait ${turn + 1} sur ${strokes.length}`);
    say.textContent = message || (over ? '' : turn ? `Trait ${turn + 1} sur ${strokes.length}` : mode === 'modele' ? 'Suis le trait, depuis le point.' : 'Trace le premier trait.');
    tools.replaceChildren(...(over && !again ? [] : over ? [button('btn', () => restart(), 'Recommencer')] : [mode === 'memoire' ? button('btn', help, 'Un indice') : null, button('btn', () => restart(), 'Recommencer')]).filter((b): b is HTMLButtonElement => !!b));
  }
  function help(): void { if (!helped) { helped = true; faults++; } draw('Voici le trait. À toi.'); }
  function restart(): void { turn = faults = misses = 0; helped = false; draw(); }

  function submit(points: Point[]): void {
    const fault = judge(points, models, turn, mode);
    if (!fault) {
      turn++; misses = 0; helped = false; draw(turn === strokes.length ? (faults ? `Terminé, avec ${faults} hésitation${faults > 1 ? 's' : ''}.` : 'Terminé, sans hésiter.') : '');
      if (turn === strokes.length) done({ ok: wellDrawn(strokes.length, faults), faults });
      return;
    }
    // Un simple appui n'est pas une erreur, sauf s'il répète la même hésitation.
    if (points.length > 2) { faults++; misses++; }
    if (misses >= HELP_AFTER) helped = true;
    draw(FAULTS[fault]);
    const wrong = layer([['path', { d: trace(points), class: 'wrong' }]])[0] as SVGPathElement;
    board.append(wrong);
    if (calm || !wrong.animate) setTimeout(() => wrong.remove(), 600); else void wrong.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-in' }).finished.then(() => wrong.remove(), () => undefined);
  }

  const at = (e: PointerEvent): Point => { const r = board.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 109, ((e.clientY - r.top) / r.height) * 109]; };
  let live: SVGPathElement | null = null, finger = -1;
  board.addEventListener('pointerdown', (e) => {
    if (turn >= strokes.length || drawing) return;
    e.preventDefault(); board.setPointerCapture(e.pointerId);
    finger = e.pointerId; drawing = [at(e)]; live = layer([['path', { d: trace(drawing), class: 'live' }]])[0] as SVGPathElement; board.append(live);
  });
  board.addEventListener('pointermove', (e) => {
    if (!drawing || e.pointerId !== finger) return; // la paume posée à côté ne compte pas
    // Les points intermédiaires d'un geste rapide, quand le navigateur les donne.
    const all = e.getCoalescedEvents?.() ?? []; drawing.push(...(all.length ? all : [e]).map(at)); live!.setAttribute('d', trace(drawing));
  });
  const end = (e: PointerEvent, keep: boolean): void => { if (e.pointerId !== finger) return; const points = drawing; drawing = null; live?.remove(); if (points && keep) submit(points); };
  board.addEventListener('pointerup', (e) => end(e, true)); board.addEventListener('pointercancel', (e) => end(e, false));
  draw();
  return h('div', { class: 'pad-box', 'data-mode': mode }, board as unknown as HTMLElement, say, tools);
}
