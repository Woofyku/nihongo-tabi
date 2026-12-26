import type { AppStore } from '../storage/store';
import { alphabet, brief, everyWord, mine, written, type Line, type Word } from '../domain/glossary';
import { lessonName, shortTitle } from '../domain/library';
import { toSurface } from '../domain/japanese';
import { button, confirmDialog, h, heading, icon, jp, mixed, remember, rows, toast, type Screen } from './dom';
import { glossButton } from './entry';
import { sayButton } from './voice';
import { noteScreen } from './words';

/** Assez de mots notés pour que l'exercice en vaille la peine. */
const ENOUGH = 3;
const several = (n: number): string => `${n} mot${n > 1 ? 's' : ''}`;

/** `#glossaire` : tous les mots de A à Z. `/miens` : ceux que l'élève a gardés. `/noter`, `/corriger` : en écrire un. */
export function glossaryScreen(store: AppStore): Screen {
  const [, page = '', text = ''] = location.hash.slice(1).split('/');
  let given = '';
  try { given = decodeURIComponent(text); } catch { /* une adresse abîmée : on part d'un champ vide */ }
  const word = page === 'corriger' ? store.save.words.find((w) => w.id === given) : undefined;
  return page === 'noter' || word ? noteScreen(store, given, word) : listScreen(store, page === 'miens' || page === 'corriger');
}

/** Le mot dont on suit le lien, et sa hauteur : au retour, on se recale sur lui, car les lignes jamais affichées n'ont qu'une taille supposée. */
let left: { hash: string; row: string; y: number } | undefined;
const rowOf = (el: Element): string => `[data-letter="${el.closest<HTMLElement>('[data-letter]')!.dataset['letter']}"] [data-key="${CSS.escape((el as HTMLElement).dataset['key']!)}"]`;

function listScreen(store: AppStore, own: boolean): Screen {
  const count = h('span', { class: 'count' }), body = h('div', { class: 'section' });
  const tab = (to: string, name: string, on: boolean): HTMLElement => h('a', { href: to, ...(on ? { 'aria-current': 'true' } : {}) }, name);
  const list = h('div', { class: 'az' }, h('nav', { class: 'segments', 'aria-label': 'Mots affichés' }, tab('#glossaire', 'Tous les mots', !own), tab('#glossaire/miens', 'Mes mots', own)),
    own ? h('a', { class: 'btn primary plus', href: '#glossaire/noter' }, icon('plus'), 'Écrire un mot') : null, body);
  const page = h('main', { class: 'page' }, heading('Mots de A à Z', count), list);
  const recount = (): void => { const n = (own ? mine(store.library, store.save) : everyWord(store.library)).length; count.textContent = n ? several(n) : ''; };
  /** Un mot à deux sens a deux lignes : elles changent ensemble. */
  const changed = (e: Word): void => { body.querySelectorAll(`[data-key="${CSS.escape(e.key)}"] > .plus`).forEach((el) => el.dispatchEvent(new Event('kept'))); recount(); };
  const draw = (): void => {
    const every = everyWord(store.library), groups = alphabet(own ? mine(store.library, store.save) : every);
    const sections = new Map(groups.map(({ letter, rows: lines }) => [letter, h('section', { 'data-letter': letter }, h('h2', {}, letter, h('small', {}, several(lines.length))), rows(...lines.map((l) => line(store, l, letter, changed, draw))))]));
    body.replaceChildren(...(groups.length ? sections.values() : [h('p', { class: 'hint' }, own ? 'Rien ici pour le moment. Touche + à côté d’un mot pour le garder, ou écris le tien.' : 'Les mots apparaîtront ici dès qu’une leçon en contiendra.')]),
      ...(own && store.save.words.length >= ENOUGH ? [h('a', { class: 'btn', href: '#exercices/notion/mots/moi/mots' }, 'S’exercer sur mes mots')] : []));
    page.querySelector('.rail')?.remove();
    if (groups.length) page.append(rail(page, list, own ? alphabet(every).map((g) => g.letter) : groups.map((g) => g.letter), sections));
    recount();
  };
  draw();
  page.addEventListener('click', (e) => { const row = (e.target as Element).closest('a')?.closest('.az-word'); if (row) left = { hash: location.hash, row: rowOf(row), y: row.getBoundingClientRect().top }; });
  if (left?.hash === location.hash) {
    const { row, y } = left;
    // Une fois la page en place et son défilement rendu. Tout ce qui précède est mis en page, sinon le mot bougerait encore.
    queueMicrotask(() => {
      const el = page.scrollTop ? page.querySelector(row) : null;
      if (!el) return;
      for (const r of page.querySelectorAll<HTMLElement>('.az-word')) { r.style.contentVisibility = 'visible'; if (r === el) break; }
      page.scrollTop += el.getBoundingClientRect().top - y;
    });
  }
  left = undefined;
  return { el: page };
}

/** Un mot : le français, le japonais, le bouton +. Ouvert : l'écouter, le voir dans son expression, aller à sa leçon. */
function line(store: AppStore, { word: e, fr }: Line, letter: string, changed: (e: Word) => void, redraw: () => void): HTMLElement {
  const v = e.item, text = written(v), own = e.lesson === store.library.own;
  const box = h('details', {}, h('summary', {}, h('span', { class: 'fr' }, fr), jp(text, toSurface(text).length > 9 ? '' : 'tight')));
  remember(box, `${e.key}/${letter}`, () => box.append(h('div', { class: 'az-more' },
    /[,(]/.test(v.fr) && v.fr !== brief(v) ? h('p', { class: 'hint' }, v.fr) : null, v.phrase ? h('p', { class: 'example use' }, jp(v.phrase)) : null,
    h('div', { class: 'row' }, sayButton(text, { name: 'Écouter' }), own ? h('a', { class: 'btn', href: `#glossaire/corriger/${v.id}` }, 'Corriger') : h('a', { class: 'btn', href: `#cours/${e.lesson.key}/mots` }, lessonName(e.lesson.lesson) || mixed(shortTitle(e.lesson.lesson)))))));
  /** Un mot écrit par l'élève n'est nulle part ailleurs : le retirer l'efface. */
  const drop = async (): Promise<void> => {
    if (!await confirmDialog(`Effacer « ${toSurface(v.jp)} » ? Aucune leçon ne le contient : il disparaît avec sa carte.`, 'Effacer')) return;
    try { await store.dropWord(v.id); } catch { toast('Enregistrement impossible : espace insuffisant ?', true); return; }
    redraw();
  };
  const mark = own ? button('plus', () => void drop(), icon('check')) : glossButton(store, e, true, () => changed(e));
  if (own) { mark.setAttribute('aria-pressed', 'true'); mark.setAttribute('aria-label', `${toSurface(text)} dans mes mots`); }
  return h('div', { class: 'az-word aided', 'data-key': e.key }, box, mark);
}

/** Les lettres au bord de l'écran, comme un répertoire : on en touche une, ou l'on glisse le doigt de l'une à l'autre. */
function rail(page: HTMLElement, from: HTMLElement, letters: readonly string[], sections: ReadonlyMap<string, HTMLElement>): HTMLElement {
  const bubble = h('span', { class: 'bubble', 'aria-hidden': 'true', hidden: true });
  const keys = letters.map((l) => { const el = button('', () => go(l), l); el.disabled = !sections.has(l); return el; }), open = keys.filter((k) => !k.disabled);
  const nav = h('nav', { class: 'rail', 'aria-label': 'Aller à une lettre' }, ...keys, bubble);
  const mark = (letter: string): void => keys.forEach((k) => { if (k.textContent === letter) k.setAttribute('aria-current', 'true'); else k.removeAttribute('aria-current'); });
  // Les dernières lettres ne montent pas jusqu'en haut : celle que l'on a demandée reste allumée jusqu'au défilement suivant.
  let asked = false;
  function go(letter: string): void {
    const to = sections.get(letter)!.offsetTop - 8, before = page.scrollTop;
    page.scrollTop = to; asked = page.scrollTop !== before; mark(letter);
  }
  const follow = (): void => {
    if (asked) { asked = false; return; }
    let now = open[0]!.textContent;
    for (const [letter, el] of sections) { if (el.offsetTop > page.scrollTop + 48) break; now = letter; }
    mark(now);
  };
  const slide = (e: PointerEvent): void => {
    const near = open.map((k) => { const { top, height } = k.getBoundingClientRect(); return { k, far: Math.abs(top + height / 2 - e.clientY) }; }).reduce((a, b) => (b.far < a.far ? b : a)).k;
    if (near.textContent === bubble.textContent && !bubble.hidden) return;
    bubble.textContent = near.textContent; bubble.hidden = false; bubble.style.top = `${near.offsetTop + near.offsetHeight / 2}px`;
    go(near.textContent);
  };
  nav.addEventListener('pointerdown', (e) => { if (e.button) return; nav.setPointerCapture(e.pointerId); slide(e); });
  nav.addEventListener('pointermove', (e) => { if (nav.hasPointerCapture(e.pointerId)) slide(e); });
  for (const end of ['pointerup', 'pointercancel']) nav.addEventListener(end, () => { bubble.hidden = true; });
  page.addEventListener('scroll', () => { if (nav.isConnected) follow(); }, { passive: true });
  // Fixe sur l'écran, de la première ligne à la barre des onglets, quelle que soit la hauteur du haut de page. La liste change de taille quand la police arrive.
  const place = new ResizeObserver(() => {
    const box = page.getBoundingClientRect(), top = from.getBoundingClientRect().top + page.scrollTop;
    nav.style.top = `${top}px`; nav.style.height = `${Math.max(0, box.bottom - top - 8)}px`; nav.style.right = `${document.documentElement.clientWidth - box.right}px`;
  });
  place.observe(page); place.observe(from);
  mark(open[0]!.textContent);
  return nav;
}
