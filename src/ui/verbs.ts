import type { AppStore } from '../storage/store';
import { seenForms, taught, type Entry } from '../domain/library';
import type { VocabItem } from '../domain/pack';
import { FAMILIES, FORMS, FORM_IDS, conjugate, isException, makesSense, type FormId, type Verb } from '../domain/conjugation';
import { SOUND_ROWS, beforeMasu, breaksRow, groupNumber, soundRow, twins, type SoundForm } from '../domain/verbs';
import { toKana, toSurface } from '../domain/japanese';
import { assembled, button, fold, h, heading, jp, mixed, rows, type Child, type Screen } from './dom';
import { sceneView } from './scene';

type VerbEntry = Entry<VocabItem> & Verb;
const VIEWS = [['', 'Conjuguer'], ['forme-te', 'En て'], ['forme-nai', 'En ない'], ['groupes', 'Groupes']] as const;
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
/** Ce qui distingue les deux tableaux du cours. */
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
};
const masu = (v: Verb): string => conjugate(v, 'masu').jp;

/** `#verbes` : conjuguer. `#verbes/forme-te`, `#verbes/forme-nai` : les tableaux. `#verbes/groupes` : les groupes et leurs exceptions. */
export function verbsScreen(store: AppStore): Screen {
  // Chaque verbe une seule fois, dans l'ordre des leçons.
  const verbs = [...new Map(store.library.vocab.flatMap((e): [string, VerbEntry][] => (e.item.group ? [[`${e.item.jp}${e.item.group}`, { ...e, jp: e.item.jp, group: e.item.group }]] : []))).values()];
  if (!verbs.length) return { el: h('main', { class: 'page' }, heading('Verbes'), h('p', { class: 'hint' }, 'Tes verbes apparaîtront ici dès qu’une leçon en contiendra.')) };
  const path = location.hash.slice(1).split('/').slice(1).join('/');
  const view = VIEWS.find(([id]) => id && id === path)?.[0] ?? '';
  const tabs = h('div', { class: 'segments', role: 'group', 'aria-label': 'Vue' }, ...VIEWS.map(([id, title]) =>
    h('a', { href: id ? `#verbes/${id}` : '#verbes', ...(id === view ? { 'aria-current': 'true' } : {}) }, h('span', {}, mixed(title)))));
  const content = view === 'forme-te' ? soundTable(verbs, 'te') : view === 'forme-nai' ? soundTable(verbs, 'nai') : view === 'groupes' ? groups(verbs, seenForms(store.library)) : conjugator(store, path);
  return { el: h('main', { class: 'page' }, heading('Verbes', h('span', { class: 'count' }, String(verbs.length))), tabs, ...content) };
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
    hero.replaceChildren(...(v.scene ? [sceneView(v.scene)] : []), h('h2', {}, jp(taught(v)), ` ${v.fr}`), ...(v.phrase ? [h('p', {}, jp(v.phrase))] : []), assembled(c.stem, c.ending, 'large'),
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
  return [select, hero, list, group];
}

/** Le tableau du cours : le son devant ます donne la terminaison. On peut cacher les réponses pour s'interroger. */
function soundTable(verbs: VerbEntry[], form: SoundForm): HTMLElement[] {
  const text = SOUND_TEXT[form];
  let covered = false;
  const body = h('div', { class: 'section' });
  const head = (from: string, to: string): HTMLElement => h('span', { class: 'te-head' }, jp(from, 'stem'), h('span', { 'aria-label': 'devient' }, '→'), jp(to, 'ending'));

  function line(v: VerbEntry): HTMLElement {
    const from = conjugate(v, 'masu').stem, to = conjugate(v, form);
    const one = v.group === 'godan';
    const answer = h('span', { class: 'to' });
    const reveal = (): void => answer.replaceChildren(jp(one ? to.stem.slice(0, -1) : to.stem, 'stem'), jp(one ? to.stem.slice(-1) + to.ending : to.ending, 'ending'));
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
  return [h('p', {}, mixed(text.intro)), body, toggle, h('a', { class: 'btn primary', href: '#exercices/theme/verbes' }, 'S’exercer')];
}

/** Les trois groupes, et surtout les exceptions du groupe 2, valables pour toutes les formes à venir. */
function groups(verbs: VerbEntry[], seen: FormId[]): HTMLElement[] {
  const odd = verbs.filter(isException);
  const pairs = odd.flatMap((v) => twins(v, verbs).map((x) => [v, x] as const));
  const later = (f: FormId): HTMLElement | null => (seen.includes(f) ? null : h('small', {}, 'plus tard'));
  const pill = (v: VerbEntry): HTMLElement => h('a', { class: 'pill', href: link(v) }, jp(masu(v)), h('small', {}, v.item.fr));
  const row = (sound: string, list: VerbEntry[]): HTMLElement | null => (list.length ? h('div', { class: 'sound-row' }, jp(sound, 'sound'), h('div', { class: 'pills' }, ...list.map(pill))) : null);
  const part = (title: string, text: string, ...lines: Child[]): Child => (lines.some(Boolean) ? fold(title, h('strong', {}, title), null, () => [h('p', {}, mixed(text)), ...lines]) : null);
  const two = verbs.filter((v) => v.group === 'ichidan' && !isException(v));
  const exceptions = odd.length ? h('section', { class: 'card exceptions' }, h('h2', {}, odd.length > 1 ? `Les ${odd.length} exceptions` : 'L’exception'),
    h('p', {}, mixed('Le son devant ます est い, comme au groupe 1. Pourtant ces verbes suivent le groupe 2 : leur base ne change jamais. Il faut les apprendre par cœur.')),
    h('div', { class: 'gallery' }, ...odd.map((v) => h('a', { href: link(v), 'data-key': v.key }, v.item.scene ? sceneView(v.item.scene) : null, jp(masu(v)), h('small', {}, v.item.fr)))),
    h('p', { class: 'note' }, mixed('Cette liste sert pour la forme en て, pour la forme en ない et pour toutes les formes à venir.')),
    fold('formes', h('strong', {}, 'Leurs formes'), null, () => [h('table', { class: 'dense' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, mixed('En ます')), h('th', { scope: 'col' }, mixed('En て')), h('th', { scope: 'col' }, 'Négation', later('nai')), h('th', { scope: 'col' }, 'Neutre', later('dictionary')))),
      h('tbody', {}, ...odd.map((v) => h('tr', {}, ...(['masu', 'te', 'nai', 'dictionary'] as const).map((f) => { const c = conjugate(v, f); return h('td', {}, jp(c.stem, 'stem'), jp(c.ending, 'ending')); })))))])) : null;
  const confused = part('À ne pas confondre', 'Même son en ます, mais pas le même groupe.',
    ...pairs.map((p) => h('div', { class: 'versus' }, ...p.map((v) => h('div', {}, h('small', {}, `groupe ${groupNumber(v)}`), jp(masu(v)), h('small', {}, v.item.fr), jp(`→ ${te(v)}`, 'ending'))))));
  return [exceptions, rows(confused,
    part('Groupe 1', 'Devant ます, un son de la famille de い.', ...[...'きぎみびりちいしに'].map((k) => row(k, verbs.filter((v) => v.group === 'godan' && beforeMasu(v) === k)))),
    part('Groupe 2', 'Devant ます, un son de la famille de え. S’y ajoutent les exceptions, en い.', two.length ? h('div', { class: 'pills' }, ...two.map(pill)) : null, row('い', odd)),
    part('Groupe 3', 'Deux verbes irréguliers seulement : します, avec tous ses composés, et 来[き]ます.', verbs.some((v) => groupNumber(v) === 3) ? h('div', { class: 'pills' }, ...verbs.filter((v) => groupNumber(v) === 3).map(pill)) : null)),
  ].filter((x) => x !== null);
}
