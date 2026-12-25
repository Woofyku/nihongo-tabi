import type { AppStore } from '../storage/store';
import { FAMILIES, added, brief, glossary, isKept, lookUp, ofFamily, written, type Word } from '../domain/glossary';
import { lessonName, shortTitle } from '../domain/library';
import { toSurface } from '../domain/japanese';
import { button, confirmDialog, fold, h, heading, icon, jp, mixed, remember, rows, tiles, toast, type Child, type Screen } from './dom';
import { glossButton } from './entry';
import { sayButton } from './voice';
import { noteScreen } from './words';

/** Assez de mots notés pour que l'exercice en vaille la peine. */
const ENOUGH = 3;
/** Au-delà, une recherche est trop large pour être utile. */
const FOUND = 40;
const several = (n: number): string => `${n} mot${n > 1 ? 's' : ''}`;
const full = (): void => toast('Enregistrement impossible : espace insuffisant ?', true);

/** `#glossaire` : une tuile par famille. `/<famille>`, `/ajouts` : ses mots. `/ajouter` : ceux des leçons. `/noter`, `/corriger` : en écrire un. */
export function glossaryScreen(store: AppStore): Screen {
  const [, page = '', text = ''] = location.hash.slice(1).split('/');
  let given = '';
  try { given = decodeURIComponent(text); } catch { /* une adresse abîmée : on part d'un champ vide */ }
  const family = FAMILIES.find(([id]) => id === page), word = page === 'corriger' ? store.save.words.find((w) => w.id === given) : undefined;
  if (page === 'noter' || word) return noteScreen(store, given, word);
  if (page === 'ajouter') return addScreen(store);
  if (page === 'ajouts' || page === 'corriger') return listScreen(store, 'Mes ajouts', added(store.library, store.save), true);
  if (family) return listScreen(store, family[1], ofFamily(store.library, store.save, family[0]));
  return plan(store);
}

const search = (name: string, draw: (query: string) => void, placeholder = name): HTMLElement => {
  const input = h('input', { type: 'search', placeholder, 'aria-label': name, autocomplete: 'off', input: () => draw(input.value.trim()) });
  return h('label', { class: 'search' }, icon('search'), input);
};
/** Sept signes et plus : écrits un peu plus petit, pour tenir sur une ligne. */
const sizeOf = (s: string): string => (toSurface(s).length > 6 ? 'long' : '');

/** Un mot sur sa tuile. Ouvert : l'écouter, le voir dans son expression, aller à sa leçon, le retirer. */
function term(store: AppStore, e: Word, changed: () => void): HTMLElement {
  const v = e.item, jpText = written(v), own = e.lesson === store.library.own, short = brief(v);
  const box = h('details', { class: 'term', 'data-key': e.key }, h('summary', {}, jp(jpText, sizeOf(jpText)), h('span', { class: 'fr' }, short)));
  const out = button('btn', () => void (own ? drop() : store.gloss(e, !isKept(store.library, store.save, e)).then(show, full)), 'Retirer');
  // Un mot retiré reste sur la page tant qu'on y est : un appui de trop se rattrape.
  const show = (): void => { const kept = isKept(store.library, store.save, e); box.classList.toggle('gone', !kept); out.textContent = kept ? 'Retirer' : 'Remettre'; changed(); };
  async function drop(): Promise<void> {
    if (!await confirmDialog(`Retirer « ${toSurface(v.jp)} » de tes mots, avec sa carte ?`, 'Retirer')) return;
    try { await store.dropWord(v.id); } catch { full(); return; }
    box.remove(); changed();
  }
  return remember(box, e.key, () => box.append(h('div', { class: 'term-body' }, sayButton(jpText, { name: 'Écouter' }),
    /[,(]/.test(v.fr) && v.fr !== short ? h('p', { class: 'hint' }, v.fr) : null, v.phrase ? h('p', { class: 'example use' }, jp(v.phrase)) : null,
    h('div', { class: 'pair-buttons' }, own ? h('a', { class: 'btn', href: `#glossaire/corriger/${v.id}` }, 'Corriger') : h('a', { class: 'btn', href: `#cours/${e.lesson.key}/mots` }, lessonName(e.lesson.lesson) || mixed(shortTitle(e.lesson.lesson))), out))));
}
const grid = (store: AppStore, list: readonly Word[], changed: () => void = () => undefined): HTMLElement => {
  const el = tiles(...list.map((e) => term(store, e, changed)));
  el.classList.add('terms', 'aided');
  return el;
};
/** Une ligne à ajouter : le mot, son sens, le bouton +. */
const line = (store: AppStore, e: Word): HTMLElement => h('div', { class: 'pick-word' }, jp(written(e.item)), h('span', { class: 'fr' }, brief(e.item)), glossButton(store, e, true));
const lines = (store: AppStore, list: readonly Word[]): HTMLElement => { const el = rows(...list.map((e) => line(store, e))); el.classList.add('aided'); return el; };
const noteLink = (query = ''): HTMLElement => h('a', { class: 'btn', href: `#glossaire/noter${query && `/${encodeURIComponent(query)}`}` }, query ? 'Noter ce mot' : 'Écrire un mot à moi');

function plan(store: AppStore): Screen {
  const count = h('span', { class: 'count' }), body = h('div', { class: 'section', 'aria-live': 'polite' });
  const draw = (query = ''): void => {
    const all = glossary(store.library, store.save).length, mine = added(store.library, store.save);
    count.textContent = several(all);
    if (query) {
      const { kept, others } = lookUp(store.library, store.save, query);
      body.replaceChildren(...[kept.length ? grid(store, kept.slice(0, FOUND)) : null, others.length ? h('h2', {}, 'Pas encore dans ton glossaire') : null, others.length ? lines(store, others.slice(0, FOUND)) : null,
        kept.length + others.length ? null : h('p', { class: 'hint' }, 'Aucun mot trouvé.'), kept.length + others.length ? null : noteLink(query)].filter((x) => x !== null));
      return;
    }
    const tile = ([id, name]: (typeof FAMILIES)[number]): Child => {
      const list = ofFamily(store.library, store.save, id);
      if (!list.length) return null;
      // L'exemple de la tuile : le premier mot appris qui a un kanji.
      const signs = list.filter((e) => written(e.item).includes('[')), sample = signs.find((e) => e.lesson === signs.at(-1)!.lesson) ?? list.at(-1)!;
      return h('a', { class: 'family', href: `#glossaire/${id}` }, jp(written(sample.item), 'aided'), h('span', {}, h('strong', {}, name), h('small', {}, String(list.length))));
    };
    body.replaceChildren(all ? tiles(...FAMILIES.map(tile), mine.length ? h('a', { class: 'family mine wide', href: '#glossaire/ajouts' }, h('span', {}, h('strong', {}, 'Mes ajouts'), h('small', {}, String(mine.length)))) : null)
      : h('p', { class: 'hint' }, 'Ton glossaire est vide. Ajoute les mots que tu veux garder sous la main.'));
  };
  draw();
  return { el: h('main', { class: 'page' }, heading('Glossaire', count), h('div', { class: 'gloss-bar' }, search('Chercher un mot', draw, 'Chercher'), h('a', { class: 'btn primary plus', href: '#glossaire/ajouter' }, icon('plus'), 'Ajouter')), body) };
}

function listScreen(store: AppStore, title: string, list: readonly Word[], mine = false): Screen {
  const count = h('span', { class: 'count' }), body = h('div', { class: 'section' });
  const recount = (): void => {
    const gone = body.querySelectorAll('.term.gone').length, n = body.querySelectorAll('.term').length - gone;
    count.textContent = n ? String(n) : '';
    if (!n && !gone) body.replaceChildren(h('p', { class: 'hint' }, 'Aucun mot ici pour le moment.'), h('a', { class: 'btn', href: '#glossaire/ajouter' }, 'Ajouter des mots'));
  };
  body.append(grid(store, list, recount), ...(mine && store.save.words.length >= ENOUGH ? [h('a', { class: 'btn', href: '#exercices/notion/mots/moi/mots' }, 'S’exercer sur mes mots')] : []));
  recount();
  return { el: h('main', { class: 'page' }, heading(title, count), body) };
}

/** Tous les mots des leçons, la dernière ouverte. */
function addScreen(store: AppStore): Screen {
  const body = h('div', { class: 'section', 'aria-live': 'polite' }), lib = store.library;
  const draw = (query = ''): void => {
    if (query) {
      const { kept, others } = lookUp(lib, store.save, query), found = [...others, ...kept].slice(0, FOUND);
      body.replaceChildren(...(found.length ? [lines(store, found)] : [h('p', { class: 'hint' }, 'Aucun mot trouvé dans tes leçons.'), noteLink(query)]));
      return;
    }
    const lessons = [...lib.lessons].reverse().map((l) => ({ l, words: lib.vocab.filter((e) => e.lesson === l && e.item.card !== false) })).filter((x) => x.words.length);
    body.replaceChildren(noteLink(), ...(lessons.length ? [rows(...lessons.map(({ l, words }, i) => fold(`ajouter-${l.key}`, h('strong', {}, [lessonName(l.lesson), lessonName(l.lesson) && ', '].join(''), mixed(shortTitle(l.lesson))), String(words.length),
      () => [h('div', { class: 'aided' }, ...words.map((e) => line(store, e)))], !i)))] : []));
  };
  draw();
  return { el: h('main', { class: 'page' }, heading('Ajouter des mots'), search('Chercher dans mes leçons', draw), body) };
}
