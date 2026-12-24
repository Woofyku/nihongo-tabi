import type { AppStore } from '../storage/store';
import { seenForms, taught, type Entry } from '../domain/library';
import type { VocabItem } from '../domain/pack';
import { FAMILIES, FORMS, FORM_IDS, conjugate, isException, makesSense, type FormId, type Verb } from '../domain/conjugation';
import { TE_ROWS, beforeMasu, groupNumber, isIku, teRow, twins } from '../domain/verbs';
import { toKana, toSurface } from '../domain/japanese';
import { assembled, button, h, heading, jp, mixed, type Screen } from './dom';
import { sceneView } from './scene';

type VerbEntry = Entry<VocabItem> & Verb;
const VIEWS = [['', 'Conjuguer'], ['forme-te', 'Forme en て'], ['groupes', 'Groupes']] as const;
const GROUPS = {
  godan: 'Groupe 1 : le son devant ます est de la famille de い, et il change selon la forme.', ichidan: 'Groupe 2 : on enlève ます et on ajoute la terminaison, la base ne bouge pas.',
  suru: 'Groupe 3 : します et tous les mots suivis de します.', kuru: 'Groupe 3 : 来[き]ます est seul de son espèce, la lecture du kanji change.',
};

const name = (v: VocabItem): string => {
  const [word, kana] = [toSurface(taught(v)), toKana(taught(v))];
  return `${word}${word === kana ? '' : ` (${kana})`} : ${v.fr}`;
};
const link = (v: VerbEntry): string => `#verbes/${v.key.slice('vocab:'.length)}`;
const te = (v: Verb): string => conjugate(v, 'te').jp;
const masu = (v: Verb): string => conjugate(v, 'masu').jp;

/** `#verbes` : conjuguer. `#verbes/forme-te` : le tableau. `#verbes/groupes` : les groupes et leurs exceptions. */
export function verbsScreen(store: AppStore): Screen {
  // Chaque verbe une seule fois, dans l'ordre des leçons.
  const verbs = [...new Map(store.library.vocab.flatMap((e): [string, VerbEntry][] => (e.item.group ? [[`${e.item.jp}${e.item.group}`, { ...e, jp: e.item.jp, group: e.item.group }]] : []))).values()];
  if (!verbs.length) return { el: h('main', { class: 'page' }, heading('Verbes'), h('p', { class: 'hint' }, 'Tes verbes apparaîtront ici dès qu’une leçon en contiendra.')) };
  const path = location.hash.slice(1).split('/').slice(1).join('/');
  const view = VIEWS.find(([id]) => id && id === path)?.[0] ?? '';
  const tabs = h('div', { class: 'chips views', role: 'group', 'aria-label': 'Vue' }, ...VIEWS.map(([id, title]) =>
    h('a', { class: 'chip', href: id ? `#verbes/${id}` : '#verbes', ...(id === view ? { 'aria-current': 'true' } : {}) }, h('span', {}, mixed(title)))));
  const content = view === 'forme-te' ? teTable(verbs) : view === 'groupes' ? groups(verbs, seenForms(store.library)) : conjugator(store, path);
  return { el: h('main', { class: 'page' }, heading('Verbes', h('span', { class: 'count' }, String(verbs.length))), tabs, ...content) };
}

/** Une base, toutes ses terminaisons. `#verbes/<lot>/<leçon>/<mot>` ouvre un verbe, `#verbes/<forme>` une forme. */
function conjugator(store: AppStore, path: string): HTMLElement[] {
  // Les verbes des dernières leçons d'abord, dans l'ordre de chaque leçon.
  const rank = new Map(store.library.lessons.map((l, i) => [l, i]));
  const verbs = store.library.vocab.filter((v) => v.item.group).sort((a, b) => rank.get(b.lesson)! - rank.get(a.lesson)!);
  const seen = seenForms(store.library);
  const families = [...(seen.length ? [{ name: 'Vu en cours', forms: seen }] : []), ...FAMILIES];
  let form: FormId = FORM_IDS.find((f) => f === path) ?? seen.at(-1) ?? 'tai';
  let family = seen.includes(form) ? 'Vu en cours' : '';
  const hero = h('section', { class: 'card hero', 'aria-live': 'polite' });
  const filters = h('div', { class: 'chips', role: 'group', 'aria-label': 'Type de forme' });
  const grid = h('div', { class: 'forms' });
  const group = h('p', { class: 'hint' });
  const select = h('select', { 'aria-label': 'Verbe', change: () => draw() }, ...verbs.map((v) => h('option', { value: v.key, selected: v.key === `vocab:${path}` }, name(v.item))));

  function draw(): void {
    const v = verbs.find((x) => x.key === select.value)!.item;
    const verb = { jp: v.jp, group: v.group! };
    const usable = (f: FormId): boolean => makesSense(verb, f);
    if (!usable(form)) form = 'masu';
    const c = conjugate(verb, form);
    hero.replaceChildren(...(v.scene ? [sceneView(v.scene)] : []), h('h2', {}, jp(taught(v)), ` ${v.fr}`), ...(v.phrase ? [h('p', {}, jp(v.phrase))] : []), assembled(c.stem, c.ending, 'large'),
      h('p', { class: 'meaning' }, h('strong', {}, mixed(FORMS[form].label)), h('br'), FORMS[form].use), h('p', { class: 'rule' }, mixed(c.rule)));
    filters.replaceChildren(...[...(seen.length ? ['Vu en cours'] : []), '', ...FAMILIES.map((f) => f.name)].map((name) => {
      const b = button('chip', () => { family = name; draw(); }, h('span', {}, mixed(name || 'Tout')));
      b.setAttribute('aria-pressed', String(name === family));
      return b;
    }));
    const shown = families.find((f) => f.name === family)?.forms ?? FAMILIES.flatMap((f) => f.forms);
    grid.replaceChildren(...shown.filter(usable).map((f) => {
      const x = conjugate(verb, f);
      const b = button('form', () => {
        form = f; draw();
        hero.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }, h('span', { class: 'word' }, jp(x.stem, 'stem'), jp(x.ending, 'ending')), h('small', {}, mixed(FORMS[f].label)));
      b.dataset['form'] = f; b.setAttribute('aria-pressed', String(f === form));
      return b;
    }));
    group.replaceChildren(mixed(GROUPS[verb.group]), ...(isException(verb) ? [h('span', {}, ' C’est une exception, '), h('a', { class: 'link', href: '#verbes/groupes' }, 'voir les autres'), '.'] : []));
  }
  draw();
  return [select, hero, group, filters, grid];
}

/** Le tableau du cours : le son devant ます donne la terminaison. On peut cacher les réponses pour s'interroger. */
function teTable(verbs: VerbEntry[]): HTMLElement[] {
  let covered = false;
  const body = h('div', { class: 'section' });
  const head = (from: string, to: string): HTMLElement => h('h3', { class: 'te-head' }, jp(from, 'stem'), h('span', { 'aria-label': 'devient' }, '→'), jp(to, 'ending'));

  function line(v: VerbEntry): HTMLElement {
    const from = conjugate(v, 'masu').stem, to = conjugate(v, 'te');
    const one = v.group === 'godan';
    const answer = h('span', { class: 'to' });
    const reveal = (): void => answer.replaceChildren(jp(one ? to.stem.slice(0, -1) : to.stem, 'stem'), jp(one ? to.stem.slice(-1) + to.ending : to.ending, 'ending'));
    let hidden = covered;
    if (hidden) answer.textContent = '？'; else reveal();
    return h('a', { class: `te-line ${isIku(v) || isException(v) ? 'odd' : ''}`.trim(), href: link(v), 'data-key': v.key, click: (e) => { if (hidden) { e.preventDefault(); hidden = false; reveal(); } } },
      h('span', { class: 'from' }, jp(one ? from.slice(0, -1) : from), one ? h('mark', {}, jp(from.slice(-1))) : null, h('s', {}, jp('ます')), h('small', {}, v.item.fr)), answer);
  }
  const card = (title: HTMLElement, list: VerbEntry[], ...notes: (Node | null)[]): HTMLElement | null => (list.length ? h('section', { class: 'card te-card' }, title, ...notes, h('div', {}, ...list.map(line))) : null);
  const note = (text: string): HTMLElement => h('p', { class: 'note' }, mixed(text));

  function draw(): void {
    const two = verbs.filter((v) => v.group === 'ichidan'), three = verbs.filter((v) => groupNumber(v) === 3);
    const one = TE_ROWS.map((r) => { const list = verbs.filter((v) => teRow(v) === r); return card(head(r.ends.join('・'), r.sound + r.te), list, list.some(isIku) ? note('Exception : 行[い]きます donne 行[い]って.') : null); });
    toggle.textContent = covered ? 'Afficher les réponses' : 'Cacher les réponses';
    body.replaceChildren(...[h('h2', {}, 'Groupe 1'), ...one, h('h2', {}, 'Groupe 2'), card(head('〜ます', '〜て'), two.filter((v) => !isException(v))),
      card(head('〜ます', '〜て'), two.filter(isException), note('Les exceptions : le son devant ます est い, mais on ajoute seulement て.')), h('h2', {}, 'Groupe 3'), card(head('します・来[き]ます', 'して・来[き]て'), three)].filter((x) => x !== null));
  }
  const toggle = button('btn', () => { covered = !covered; draw(); }, '');
  draw();
  return [h('p', {}, mixed('Enlève ます et regarde le son juste devant : il donne la terminaison.')), toggle, body, h('a', { class: 'btn primary', href: '#exercices' }, 'Passer aux exercices')];
}

/** Les trois groupes, et surtout les exceptions du groupe 2, valables pour toutes les formes à venir. */
function groups(verbs: VerbEntry[], seen: FormId[]): HTMLElement[] {
  const odd = verbs.filter(isException);
  const pairs = odd.flatMap((v) => twins(v, verbs).map((x) => [v, x] as const));
  const later = (f: FormId): HTMLElement | null => (seen.includes(f) ? null : h('small', {}, 'plus tard'));
  const pill = (v: VerbEntry): HTMLElement => h('a', { class: 'pill', href: link(v) }, jp(masu(v)), h('small', {}, v.item.fr));
  const row = (sound: string, list: VerbEntry[]): HTMLElement | null => (list.length ? h('div', { class: 'sound-row' }, jp(sound, 'sound'), h('div', { class: 'pills' }, ...list.map(pill))) : null);
  const card = (title: string, text: string, ...rows: (HTMLElement | null)[]): HTMLElement | null => (rows.some((r) => r) ? h('section', { class: 'card' }, h('h2', {}, title), h('p', {}, mixed(text)), ...rows) : null);
  const two = verbs.filter((v) => v.group === 'ichidan' && !isException(v));
  const exceptions = odd.length ? h('section', { class: 'card exceptions' }, h('h2', {}, odd.length > 1 ? `Les ${odd.length} exceptions` : 'L’exception'),
    h('p', {}, mixed('Le son devant ます est い, comme au groupe 1. Pourtant ces verbes suivent le groupe 2 : leur base ne change jamais. Il faut les apprendre par cœur.')),
    h('div', { class: 'gallery' }, ...odd.map((v) => h('a', { href: link(v), 'data-key': v.key }, v.item.scene ? sceneView(v.item.scene) : null, jp(masu(v)), h('small', {}, v.item.fr)))),
    h('p', { class: 'note' }, mixed('À retenir pour la suite : cette liste sert à la forme en て, mais aussi à la négation et à toutes les formes à venir.')),
    h('table', { class: 'dense' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, mixed('En ます')), h('th', { scope: 'col' }, mixed('En て')), h('th', { scope: 'col' }, 'Négation', later('nai')), h('th', { scope: 'col' }, 'Neutre', later('dictionary')))),
      h('tbody', {}, ...odd.map((v) => h('tr', {}, ...(['masu', 'te', 'nai', 'dictionary'] as const).map((f) => { const c = conjugate(v, f); return h('td', {}, jp(c.stem, 'stem'), jp(c.ending, 'ending')); })))))) : null;
  const confused = pairs.length ? h('section', { class: 'card' }, h('h2', {}, 'À ne pas confondre'), h('p', {}, mixed('Même son en ます, mais pas le même groupe.')),
    ...pairs.map((p) => h('div', { class: 'versus' }, ...p.map((v) => h('div', {}, h('small', {}, `groupe ${groupNumber(v)}`), jp(masu(v)), h('small', {}, v.item.fr), jp(`→ ${te(v)}`, 'ending')))))) : null;
  return [exceptions, confused,
    card('Groupe 1', 'Devant ます, un son de la famille de い.', ...[...'きぎみびりちいしに'].map((k) => row(k, verbs.filter((v) => v.group === 'godan' && beforeMasu(v) === k)))),
    card('Groupe 2', 'Devant ます, un son de la famille de え. S’y ajoutent les exceptions, en い.', two.length ? h('div', { class: 'pills' }, ...two.map(pill)) : null, row('い', odd)),
    card('Groupe 3', 'Deux verbes irréguliers seulement : します, avec tous ses composés, et 来[き]ます.', verbs.some((v) => groupNumber(v) === 3) ? h('div', { class: 'pills' }, ...verbs.filter((v) => groupNumber(v) === 3).map(pill)) : null),
  ].filter((x) => x !== null);
}
