import type { AppStore } from '../storage/store';
import type { Entry, Kind } from '../domain/library';
import type { GrammarItem, KanjiItem, VocabItem } from '../domain/pack';
import { FORMS, FORM_IDS, conjugate } from '../domain/conjugation';
import { toKana } from '../domain/japanese';
import { toRomaji } from '../domain/romaji';
import { tools } from '../domain/progress';
import { h, jp, mixed, sign } from './dom';
import type { Screen } from './adventure';

const PAGE = 60;
const GROUP = { godan: 'groupe 1', ichidan: 'groupe 2', suru: 'irrégulier', kuru: 'irrégulier' };

export function notebookScreen(store: AppStore): Screen {
  const lib = store.library;
  const results = h('div', { class: 'results' });
  const count = h('p', { class: 'hint', 'aria-live': 'polite' });
  const input = h('input', { type: 'search', placeholder: 'boire, 飲む, のむ, nomu…', 'aria-label': 'Chercher dans mes cours', autocomplete: 'off', input: () => draw() });
  const lesson = h('select', { 'aria-label': 'Leçon', change: () => draw() }, h('option', { value: '' }, 'Toutes les leçons'),
    ...lib.lessons.map((l) => h('option', { value: l.key }, l.lesson.title)));
  const kind = h('select', { 'aria-label': 'Type', change: () => draw() }, h('option', { value: '' }, 'Tout'), h('option', { value: 'grammar' }, 'Grammaire'), h('option', { value: 'vocab' }, 'Vocabulaire'), h('option', { value: 'kanji' }, 'Kanji'));
  const unlocked = new Set(tools(lib, store.save).map((t) => t.key));
  let limit = PAGE;

  function draw(more = false): void {
    limit = more ? limit + PAGE : PAGE;
    const found = lib.search(input.value).filter((e) => (!lesson.value || e.lesson.key === lesson.value) && (!kind.value || e.kind === (kind.value as Kind)));
    count.textContent = found.length ? `${found.length} notion${found.length > 1 ? 's' : ''}` : 'Rien trouvé. Essaie en français, en kana ou en kanji.';
    results.replaceChildren(...found.slice(0, limit).map((e) => entryView(e, store.save.settings.romaji, unlocked.has(e.key))));
    if (found.length > limit) results.append(h('button', { type: 'button', class: 'btn ghost', click: () => draw(true) }, 'Voir la suite'));
  }
  draw();
  const summary = lesson.options.length > 1 ? null : h('p', {}, 'Aucune leçon. Importe un fichier depuis ton sac.');
  return { el: h('main', { class: 'page' }, sign('帳面[ちょうめん]', 'Carnet'), h('div', { class: 'filters' }, input, lesson, kind), summary, count, results) };
}

export function entryView(e: Entry, romaji: boolean, unlocked = false): HTMLElement {
  if (e.kind === 'grammar') {
    const g = e.item as GrammarItem;
    return h('details', { class: 'entry grammar', 'data-key': e.key }, h('summary', {}, h('span', { class: 'head' }, mixed(g.title)), unlocked && h('span', { class: 'badge' }, 'outil')),
      h('p', {}, mixed(g.summary)), ...g.examples.map((x) => h('p', { class: 'example' }, jp(x.jp), h('span', {}, x.fr))), g.note ? h('p', { class: 'note' }, mixed(g.note)) : null, origin(e));
  }
  if (e.kind === 'kanji') {
    const k = e.item as KanjiItem;
    const reads = (title: string, r: string[]): HTMLElement | null => (r.length ? h('p', {}, `${title} : `, jp(r.join('、'))) : null);
    return h('details', { class: 'entry kanji', 'data-key': e.key }, h('summary', {}, h('span', { class: 'head' }, jp(k.char, 'big')), h('span', { class: 'fr' }, k.fr)),
      reads('Lecture on', k.on), reads('Lecture kun', k.kun), k.note ? h('p', { class: 'note' }, mixed(k.note)) : null, origin(e));
  }
  const v = e.item as VocabItem;
  const el = h('details', { class: 'entry vocab', 'data-key': e.key }, h('summary', {}, h('span', { class: 'head' }, jp(v.jp), romaji && h('small', {}, toRomaji(toKana(v.jp)))), h('span', { class: 'fr' }, v.fr)));
  if (v.note) el.append(h('p', { class: 'note' }, mixed(v.note)));
  if (v.group) {
    const verb = { jp: v.jp, group: v.group };
    // Le tableau n'est construit qu'à l'ouverture : le carnet reste rapide avec beaucoup de verbes.
    el.addEventListener('toggle', () => {
      if (!el.open || el.querySelector('table')) return;
      el.append(h('p', { class: 'hint' }, `Verbe du ${GROUP[verb.group]}`.replace('du irr', 'irr')), h('table', {}, h('tbody', {}, ...FORM_IDS.map((f) => {
        const c = conjugate(verb, f);
        return h('tr', {}, h('th', { scope: 'row' }, FORMS[f].label), h('td', {}, jp(c.stem, 'stem'), jp(c.ending, 'ending'), romaji && h('small', {}, toRomaji(toKana(c.jp)))));
      }))), origin(e));
    });
  } else el.append(origin(e));
  return el;
}
const origin = (e: Entry): HTMLElement => h('p', { class: 'hint' }, e.lesson.lesson.title);
