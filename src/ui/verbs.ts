import type { AppStore } from '../storage/store';
import { seenForms, taught } from '../domain/library';
import type { VocabItem } from '../domain/pack';
import { FAMILIES, FORMS, FORM_IDS, conjugate, isException, makesSense, type FormId, type Verb } from '../domain/conjugation';
import { groupNumber, sheetOf, twins } from '../domain/verbs';
import { brief } from '../domain/glossary';
import { toKana, toSurface } from '../domain/japanese';
import { assembled, button, fold, goTo, h, heading, jp, mixed, segments, tiles, type Screen } from './dom';
import { demoPlace } from './entry';
import { sceneView } from './scene';
import { link, verbEntries, type VerbEntry } from './sounds';

const VIEWS = [['', 'Liste'], ['conjuguer', 'Conjuguer'], ['machine', 'Deviner']] as const;
const GROUPS = {
  godan: 'Groupe 1 : le son devant ます est de la famille de い, et il change selon la forme.', ichidan: 'Groupe 2 : on enlève ます et on ajoute la terminaison, la base ne bouge pas.',
  suru: 'Groupe 3 : します et tous les mots suivis de します.', kuru: 'Groupe 3 : 来[き]ます est seul de son espèce, la lecture du kanji change.',
};

const name = (v: VocabItem): string => {
  const [word, kana] = [toSurface(taught(v)), toKana(taught(v))];
  return `${word}${word === kana ? '' : ` (${kana})`} : ${v.fr}`;
};
const te = (v: Verb): string => conjugate(v, 'te').jp;
const masu = (v: Verb): string => conjugate(v, 'masu').jp;

/** `#verbes` : la liste classée (`#verbes/groupes`, son ancienne adresse, y mène aussi). `#verbes/conjuguer` : un verbe et ses formes. `#verbes/machine` : deviner, puis voir la forme se construire. Les tableaux de sons sont dans `#formes`. */
export function verbsScreen(store: AppStore): Screen {
  const verbs = verbEntries(store.library);
  if (!verbs.length) return { el: h('main', { class: 'page aided' }, heading('Verbes'), h('p', { class: 'hint' }, 'Tes verbes apparaîtront ici dès qu’une leçon en contiendra.')) };
  const path = location.hash.slice(1).split('/').slice(1).join('/');
  const view = ['', 'groupes'].includes(path) ? '' : path === 'machine' ? path : 'conjuguer';
  const tabs = h('div', { class: 'segments', role: 'group', 'aria-label': 'Vue' }, ...VIEWS.map(([id, title]) =>
    h('a', { href: id ? `#verbes/${id}` : '#verbes', ...(id === view ? { 'aria-current': 'true' } : {}) }, h('span', {}, mixed(title)))));
  const content = !view ? sheet(verbs, seenForms(store.library)) : view === 'machine' ? [h('section', { class: 'card' }, ...demoPlace(store.library, 'machine')), tiles(goTo('#formes/te/construire', h('strong', {}, 'Le tableau des sons')))] : conjugator(store, path);
  return { el: h('main', { class: 'page aided' }, heading('Verbes', h('span', { class: 'count' }, String(verbs.length))), tabs, ...content) };
}

/** Une base, toutes ses terminaisons. `#verbes/<lot>/<leçon>/<mot>` ouvre un verbe, `#verbes/<forme>` une forme. */
function conjugator(store: AppStore, path: string): HTMLElement[] {
  // Les verbes des dernières leçons d'abord, dans l'ordre de chaque leçon.
  const rank = new Map(store.library.lessons.map((l, i) => [l, i]));
  const verbs = store.library.vocab.filter((v) => v.item.group).sort((a, b) => rank.get(b.lesson)! - rank.get(a.lesson)!);
  const seen = seenForms(store.library);
  let form: FormId = FORM_IDS.find((f) => f === path) ?? seen.at(-1) ?? 'tai';
  // D'abord les seules formes vues en cours ; les autres sont à un bouton de là.
  let all = !seen.includes(form);
  const hero = h('section', { class: 'card hero', 'aria-live': 'polite' });
  const list = h('div', { class: 'section' });
  const group = h('p', { class: 'hint' });
  const select = h('select', { 'aria-label': 'Verbe', change: () => draw() }, ...verbs.map((v) => h('option', { value: v.key, selected: v.key === `vocab:${path}` }, name(v.item))));

  function draw(): void {
    const v = verbs.find((x) => x.key === select.value)!.item;
    const verb = { jp: v.jp, group: v.group! };
    const usable = (f: FormId): boolean => makesSense(verb, f);
    if (!usable(form)) form = 'masu';
    const c = conjugate(verb, form);
    hero.replaceChildren(...(v.scene ? [sceneView(v.scene)] : []), h('h2', {}, jp(taught(v)), ` ${v.fr}`), ...(v.phrase ? [h('p', {}, jp(v.phrase, 'use'))] : []), assembled(c.stem, c.ending, 'large'),
      h('p', { class: 'meaning' }, h('strong', {}, mixed(FORMS[form].label)), h('br'), FORMS[form].use), h('p', { class: 'rule' }, mixed(c.rule)));
    const tile = (f: FormId): HTMLElement => {
      const x = conjugate(verb, f);
      const b = button('form', () => {
        form = f; draw();
        hero.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }, h('span', { class: 'word' }, jp(x.stem, 'stem'), jp(x.ending, 'ending')), h('small', {}, mixed(FORMS[f].label)));
      b.dataset['form'] = f; b.setAttribute('aria-pressed', String(f === form));
      return b;
    };
    const block = (title: string, forms: readonly FormId[]): HTMLElement[] => { const l = forms.filter(usable); return l.length ? [h('h2', {}, title), h('div', { class: 'forms' }, ...l.map(tile))] : []; };
    list.replaceChildren(...(all ? FAMILIES.flatMap((f) => block(f.name, f.forms)) : block('Vu en cours', seen)),
      ...(seen.length ? [button('btn quiet', () => { all = !all; draw(); }, all ? 'Seulement les formes vues en cours' : 'Toutes les formes')] : []));
    group.replaceChildren(mixed(GROUPS[verb.group]), ...(isException(verb) ? [h('span', {}, ' C’est une exception, '), h('a', { class: 'link', href: '#verbes/groupes' }, 'voir les autres'), '.'] : []));
  }
  draw();
  return [select, hero, list, group, tiles(goTo('#formes', h('strong', {}, 'À quoi sert chaque forme')))];
}

const PARTS = { 1: ['Groupe 1', 'Devant ます, un son de la famille de い.'], 2: ['Groupe 2', 'Devant ます, un son de la famille de え.'], 3: ['Groupe 3', 'します, tous les mots suivis de します, et 来[き]ます.'] } as const;
const HIDE = ['Tout voir', 'Cacher le français', 'Cacher le japonais'] as const;

/** Tous les verbes, classés comme sur la feuille du cours, avec leur dessin. On cache une colonne pour s'interroger : toucher un verbe montre ce qui manque, le toucher encore l'ouvre. */
function sheet(verbs: VerbEntry[], seen: FormId[]): HTMLElement[] {
  const pairs = verbs.filter(isException).flatMap((v) => twins(v, verbs).map((x) => [v, x] as const));
  const all = h('div', { class: 'sheet section aided' });

  function cell(v: VerbEntry): HTMLElement {
    const { stem } = conjugate(v, 'masu'), bare = stem.endsWith(']');
    return h('a', { class: 'verb', href: link(v), 'data-key': v.key, click: (e) => { const a = e.currentTarget as HTMLElement; if (all.dataset['hide'] && !a.classList.contains('told')) { e.preventDefault(); a.classList.add('told'); } } },
      v.item.scene ? sceneView(v.item.scene) : null, h('span', {}, h('strong', {}, jp(bare ? stem : stem.slice(0, -1)), bare ? null : h('mark', {}, jp(stem.slice(-1))), jp('ます')), h('small', {}, mixed(brief(v.item)))));
  }
  const parts = sheetOf(verbs);
  const block = (n: 1 | 2 | 3): HTMLElement | null => {
    const mine = parts.filter((p) => p.group === n);
    return mine.length ? h('section', { class: 'section', 'data-group': String(n) }, h('h2', {}, PARTS[n][0], h('small', { class: 'count' }, String(mine.reduce((sum, p) => sum + p.verbs.length, 0)))), h('p', { class: 'hint' }, mixed(PARTS[n][1])),
      ...mine.map((p) => h('div', { class: p.odd ? 'kin exceptions' : 'kin' }, p.sound ? h('h3', {}, jp(p.sound, 'sound')) : null,
        p.odd ? h('p', {}, h('strong', {}, p.verbs.length > 1 ? `Les ${p.verbs.length} exceptions. ` : 'L’exception. '), mixed('Un son en い, et pourtant le groupe 2 : à apprendre par cœur, pour toutes les formes.')) : null,
        h('div', { class: 'verbs' }, ...p.verbs.map(cell))))) : null;
  };
  const blocks = ([1, 2, 3] as const).map(block);
  all.append(...blocks.filter((x) => x !== null));
  const jump = h('div', { class: 'jump', role: 'group', 'aria-label': 'Aller à' }, ...blocks.flatMap((b, i) => (b ? [button('chip', () => b.scrollIntoView({ block: 'start' }), `Groupe ${i + 1}`)] : [])), all.querySelector('.exceptions') ? button('chip', () => all.querySelector('.exceptions')!.scrollIntoView({ block: 'start' }), 'Exceptions') : null);
  const hide = segments('Pour apprendre', HIDE, HIDE[0], (name) => { all.dataset['hide'] = ['', 'fr', 'jp'][HIDE.indexOf(name as 'Tout voir')]!; all.querySelectorAll('.told').forEach((x) => x.classList.remove('told')); });
  const later = (f: FormId): HTMLElement | null => (seen.includes(f) ? null : h('small', {}, 'plus tard'));
  const odd = verbs.filter(isException);
  const forms = odd.length ? fold('formes', h('strong', {}, 'Les formes des exceptions'), null, () => [h('table', { class: 'dense' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, mixed('En ます')), h('th', { scope: 'col' }, mixed('En て')), h('th', { scope: 'col' }, 'Négation', later('nai')), h('th', { scope: 'col' }, 'Neutre', later('dictionary')))),
    h('tbody', {}, ...odd.map((v) => h('tr', {}, ...(['masu', 'te', 'nai', 'dictionary'] as const).map((f) => { const c = conjugate(v, f); return h('td', {}, jp(c.stem, 'stem'), jp(c.ending, 'ending')); })))))]) : null;
  const confused = pairs.length ? fold('À ne pas confondre', h('strong', {}, 'À ne pas confondre'), null, () => [h('p', {}, mixed('Même son en ます, mais pas le même groupe.')),
    ...pairs.map((p) => h('div', { class: 'versus' }, ...p.map((v) => h('div', {}, h('small', {}, `groupe ${groupNumber(v)}`), jp(masu(v)), h('small', {}, v.item.fr), jp(`→ ${te(v)}`, 'ending')))))]) : null;
  return [jump, hide, all, ...(forms || confused ? [tiles(forms, confused)] : [])];
}
