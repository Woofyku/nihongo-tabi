import type { AppStore } from '../storage/store';
import type { Part } from '../domain/body';
import { taught, type Entry } from '../domain/library';
import { shuffle } from '../domain/exercises';
import { toKana } from '../domain/japanese';
import type { VocabItem } from '../domain/pack';
import { spoken, toRomaji } from '../domain/romaji';
import type { Camera, View, Viewer } from '../figure/viewer';
import { button, h, heading, icon, jp, mixed, svg, type Screen } from './dom';

const VIEWS: [View, string][] = [['corps', 'Corps'], ['tete', 'Tête']];

/** `#corps` : un personnage en 3D et le nom de chaque partie. Les mots viennent des leçons, jamais du site. */
export function bodyScreen(store: AppStore): Screen {
  const words = new Map<Part, Entry<VocabItem>>();
  for (const e of store.library.vocab) if (e.item.part) words.set(e.item.part, e);
  const back = h('a', { class: 'back-link', href: '#cours' }, icon('back'), 'Mes cours');
  if (!words.size) return { el: h('main', { class: 'page' }, back, heading('Le corps'), h('p', { class: 'hint' }, 'Le personnage apparaîtra ici dès qu’une leçon contiendra les parties du corps.')) };
  const box = h('div', { class: 'section' }, heading('Le corps'), h('p', { class: 'hint', role: 'status' }, 'Le personnage arrive…'));
  // La 3D est un module à part, chargé seulement ici.
  import('../figure/viewer').then((lib) => stage(store, words, lib, box), () => box.replaceChildren(heading('Le corps'), h('p', { class: 'hint' }, 'La 3D n’a pas pu se charger. Vérifie ta connexion, puis rouvre cette page.')));
  return { el: h('main', { class: 'page' }, back, box) };
}

function stage(store: AppStore, words: Map<Part, Entry<VocabItem>>, lib: typeof import('../figure/viewer'), box: HTMLElement): void {
  const { ZONES, facing, project } = lib;
  const usable = VIEWS.filter(([v]) => [...words.keys()].some((p) => ZONES[p].view === v));
  let view = usable[0]![0], picked: Part | null = null, viewer: Viewer | null = null;
  /** En test : la partie à trouver, puis le verdict. */
  let quiz: { part: Part; touched?: Part } | null = null;
  const romaji = store.save.settings.romaji;
  const canvas = h('canvas', { role: 'img', 'aria-label': 'Personnage en 3D. Glisse pour le faire tourner.' });
  const lines = svg('leads', '0 0 1 1', []);
  const left = h('div', { class: 'names' }), right = h('div', { class: 'names right' });
  const figure = h('div', { class: 'figure' }, canvas, lines, left, right);
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Vue' });
  const info = h('section', { class: 'card about', 'aria-live': 'polite' });
  const tools = h('div', { class: 'pair-buttons' });
  const labels = new Map<Part, HTMLButtonElement>();
  const inView = (): Part[] => [...words.keys()].filter((p) => ZONES[p].view === view).sort((a, b) => ZONES[b].anchor[1] - ZONES[a].anchor[1]);
  const word = (p: Part): string => taught(words.get(p)!.item);
  const fr = (p: Part): string => words.get(p)!.item.fr;

  function pick(p: Part): void {
    if (quiz?.touched) return;
    if (quiz) quiz.touched = p;
    // Après une erreur, c'est la bonne partie qui s'allume.
    picked = quiz ? quiz.part : p;
    viewer?.select(picked); draw(); reveal();
  }
  /** Sur un petit écran, la réponse est juste sous le personnage : on la fait entrer dans la vue. */
  const reveal = (): void => info.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  function ask(): void {
    const others = inView().filter((p) => p !== quiz?.part);
    quiz = { part: shuffle(others, Math.random)[0]! }; picked = null; viewer?.select(null); draw(); reveal();
  }
  function stop(): void { quiz = null; picked = null; viewer?.select(null); draw(); }

  function draw(): void {
    chips.replaceChildren(...usable.map(([v, name]) => { const b = button('chip', () => { view = v; viewer?.view(v); if (quiz) ask(); else stop(); }, name); b.setAttribute('aria-pressed', String(v === view)); return b; }));
    labels.clear(); left.replaceChildren(); right.replaceChildren();
    inView().forEach((p, i) => {
      const secret = quiz && (!quiz.touched || (p !== quiz.touched && p !== quiz.part));
      const b = button('name', () => pick(p), ...(secret ? ['?'] : [jp(word(p)), h('small', {}, fr(p))]));
      if (secret) b.setAttribute('aria-label', `Repère ${i + 1}`);
      b.dataset['part'] = p; b.setAttribute('aria-pressed', String(p === picked));
      labels.set(p, b); (ZONES[p].side === 'left' ? left : right).append(b);
    });
    const about = (p: Part): Node[] => {
      const v = words.get(p)!.item;
      return [h('p', { class: 'say' }, jp(word(p), 'big')), ...(romaji ? [h('small', {}, toRomaji(spoken(toKana(v.jp))))] : []), h('p', {}, h('strong', {}, v.fr)), ...(v.note ? [h('p', { class: 'note' }, mixed(v.note))] : [])];
    };
    if (quiz && !quiz.touched) info.replaceChildren(h('p', { class: 'hint' }, 'Touche le bon repère.'), h('p', { class: 'say' }, jp(word(quiz.part), 'big')));
    else if (quiz) {
      const t = quiz.touched!, right = t === quiz.part;
      info.replaceChildren(h('div', { class: `verdict ${right ? 'good' : 'bad'}` }, h('strong', {}, right ? 'Exact !' : 'Pas encore.'), h('p', {}, mixed(`${word(quiz.part)} : ${fr(quiz.part)}.${right ? '' : ` Tu as touché ${word(t)}, ${fr(t)}.`}`))), button('btn primary', ask, 'Continuer'));
    }
    else info.replaceChildren(...(picked ? about(picked) : [h('p', { class: 'hint' }, viewer ? 'Touche un mot ou le personnage. Glisse pour le faire tourner.' : 'Ton navigateur n’affiche pas la 3D : voici la liste des mots.')]));
    tools.replaceChildren(...(viewer ? [button('btn', () => viewer!.turn(), 'Tourner'), quiz ? button('btn', stop, 'Arrêter le test') : button('btn', ask, 'Me tester')] : []));
    place(seen);
  }

  let seen: Camera | null = null;
  /** Relie chaque mot à sa partie, tant qu'elle est visible. */
  function place(c: Camera | null): void {
    seen = c;
    if (!c) return;
    const area = figure.getBoundingClientRect();
    lines.setAttribute('viewBox', `0 0 ${area.width} ${area.height}`);
    const marks = [...labels].flatMap(([p, b]) => {
      const z = ZONES[p], visible = facing(c, z.normal) > 0.05;
      b.classList.toggle('away', !visible);
      if (!visible) return [];
      const [x, y] = project(c, z.anchor), r = b.getBoundingClientRect();
      const px = (((x + 1) / 2) * area.width).toFixed(1), py = (((1 - y) / 2) * area.height).toFixed(1), from = z.side === 'left' ? r.right - area.left : r.left - area.left;
      const on = p === picked ? 'on' : '';
      return [['path', { class: on, d: `M${from.toFixed(1)} ${(r.top + r.height / 2 - area.top).toFixed(1)}L${px} ${py}` }], ['circle', { class: on, cx: px, cy: py, r: p === picked ? '5' : '3.5' }]] as Parameters<typeof svg>[2];
    });
    lines.replaceChildren(...svg('', '0 0 1 1', marks).children);
  }

  box.replaceChildren(heading('Le corps', chips), figure, info, tools);
  void lib.createViewer(canvas, place, (x, y) => { const p = viewer?.near(x, y, view); if (p && words.has(p)) pick(p); }).catch(() => null).then((v) => {
    viewer = v;
    figure.classList.add(v ? 'ready' : 'flat');
    draw();
  });
}
