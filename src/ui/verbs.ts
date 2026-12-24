import type { AppStore } from '../storage/store';
import { seenForms, taught } from '../domain/library';
import type { VocabItem } from '../domain/pack';
import { FAMILIES, FORMS, FORM_IDS, conjugate, makesSense, type FormId } from '../domain/conjugation';
import { toKana, toSurface } from '../domain/japanese';
import { toRomaji } from '../domain/romaji';
import { assembled, button, h, heading, jp, mixed, type Screen } from './dom';

const GROUPS = {
  godan: 'Groupe 1 : la dernière syllabe change (む → み, ま, ん…).', ichidan: 'Groupe 2 : on enlève る et on ajoute la terminaison.',
  suru: 'する est irrégulier : la base devient し.', kuru: '来[く]る est irrégulier : la lecture du kanji change (く, き, こ).',
};

const name = (v: VocabItem): string => {
  const [word, kana] = [toSurface(taught(v)), toKana(taught(v))];
  return `${word}${word === kana ? '' : ` (${kana})`} : ${v.fr}`;
};

/** Une base, toutes ses terminaisons. `#verbes/<lot>/<leçon>/<mot>` ouvre un verbe, `#verbes/<forme>` une forme. */
export function verbsScreen(store: AppStore): Screen {
  // Les verbes des dernières leçons d'abord, dans l'ordre de chaque leçon.
  const rank = new Map(store.library.lessons.map((l, i) => [l, i]));
  const verbs = store.library.vocab.filter((v) => v.item.group).sort((a, b) => rank.get(b.lesson)! - rank.get(a.lesson)!);
  if (!verbs.length) return { el: h('main', { class: 'page' }, heading('Verbes'), h('p', { class: 'hint' }, 'Tes verbes apparaîtront ici dès qu’une leçon en contiendra.')) };
  const path = location.hash.slice(1).split('/').slice(1).join('/');
  const seen = seenForms(store.library);
  const families = [...(seen.length ? [{ name: 'Vu en cours', forms: seen }] : []), ...FAMILIES];
  let form: FormId = FORM_IDS.find((f) => f === path) ?? seen.at(-1) ?? 'tai';
  let family = seen.includes(form) ? 'Vu en cours' : '';
  const hero = h('section', { class: 'card hero', 'aria-live': 'polite' });
  const filters = h('div', { class: 'chips', role: 'group', 'aria-label': 'Type de forme' });
  const grid = h('div', { class: 'forms' });
  const select = h('select', { 'aria-label': 'Verbe', change: () => draw() }, ...verbs.map((v) => h('option', { value: v.key, selected: v.key === `vocab:${path}` }, name(v.item))));

  function draw(): void {
    const v = verbs.find((x) => x.key === select.value)!.item;
    const verb = { jp: v.jp, group: v.group! };
    const usable = (f: FormId): boolean => makesSense(verb, f);
    if (!usable(form)) form = 'masu';
    const c = conjugate(verb, form);
    hero.replaceChildren(h('h2', {}, jp(taught(v)), ` ${v.fr}`), assembled(c.stem, c.ending, 'large'),
      store.save.settings.romaji ? h('p', { class: 'hint' }, toRomaji(toKana(c.jp))) : '',
      h('p', { class: 'meaning' }, h('strong', {}, FORMS[form].label), h('br'), FORMS[form].use), h('p', { class: 'rule' }, mixed(c.rule)));
    filters.replaceChildren(...[...(seen.length ? ['Vu en cours'] : []), '', ...FAMILIES.map((f) => f.name)].map((name) => {
      const b = button('chip', () => { family = name; draw(); }, name || 'Tout');
      b.setAttribute('aria-pressed', String(name === family));
      return b;
    }));
    const shown = families.find((f) => f.name === family)?.forms ?? FAMILIES.flatMap((f) => f.forms);
    grid.replaceChildren(...shown.filter(usable).map((f) => {
      const x = conjugate(verb, f);
      const b = button('form', () => {
        form = f; draw();
        hero.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }, h('span', { class: 'word' }, jp(x.stem, 'stem'), jp(x.ending, 'ending')), h('small', {}, FORMS[f].label));
      b.dataset['form'] = f; b.setAttribute('aria-pressed', String(f === form));
      return b;
    }));
    group.replaceChildren(mixed(GROUPS[verb.group]));
  }
  const group = h('p', { class: 'hint' });
  draw();
  return { el: h('main', { class: 'page' }, heading('Verbes'), select, hero, group, filters, grid) };
}
