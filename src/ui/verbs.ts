import type { AppStore } from '../storage/store';
import { FAMILIES, FORMS, FORM_IDS, conjugate, type FormId } from '../domain/conjugation';
import { toKana, toSurface } from '../domain/japanese';
import { toRomaji } from '../domain/romaji';
import { assembled, button, h, heading, jp, mixed, type Screen } from './dom';

const GROUPS = {
  godan: 'Groupe 1 : la dernière syllabe change (む → み, ま, ん…).', ichidan: 'Groupe 2 : on enlève る et on ajoute la terminaison.',
  suru: 'する est irrégulier : la base devient し.', kuru: '来[く]る est irrégulier : la lecture du kanji change (く, き, こ).',
};

/** Une base, toutes ses terminaisons. `#verbes/<lot>/<leçon>/<mot>` ouvre un verbe, `#verbes/<forme>` une forme. */
export function verbsScreen(store: AppStore): Screen {
  const verbs = store.library.vocab.filter((v) => v.item.group);
  if (!verbs.length) return { el: h('main', { class: 'page' }, heading('Verbes'), h('p', { class: 'hint' }, 'Tes verbes apparaîtront ici dès qu’une leçon en contiendra.')) };
  const path = location.hash.slice(1).split('/').slice(1).join('/');
  let form: FormId = FORM_IDS.find((f) => f === path) ?? 'tai';
  let family = '';
  const hero = h('section', { class: 'card hero', 'aria-live': 'polite' });
  const filters = h('div', { class: 'chips', role: 'group', 'aria-label': 'Type de forme' });
  const grid = h('div', { class: 'forms' });
  const select = h('select', { 'aria-label': 'Verbe', change: () => draw() }, ...verbs.map((v) => h('option', { value: v.key, selected: v.key === `vocab:${path}` }, `${toSurface(v.item.jp)} (${toKana(v.item.jp)}) : ${v.item.fr}`)));

  function draw(): void {
    const v = verbs.find((x) => x.key === select.value)!.item;
    const verb = { jp: v.jp, group: v.group! };
    const c = conjugate(verb, form);
    hero.replaceChildren(h('h2', {}, jp(v.jp), ` ${v.fr}`), assembled(c.stem, c.ending, 'large'),
      store.save.settings.romaji ? h('p', { class: 'hint' }, toRomaji(toKana(c.jp))) : '',
      h('p', { class: 'meaning' }, h('strong', {}, FORMS[form].label), h('br'), FORMS[form].use), h('p', { class: 'rule' }, mixed(c.rule)));
    filters.replaceChildren(...['', ...FAMILIES.map((f) => f.name)].map((name) => {
      const b = button('chip', () => { family = name; draw(); }, name || 'Tout');
      b.setAttribute('aria-pressed', String(name === family));
      return b;
    }));
    const shown = FAMILIES.filter((f) => !family || f.name === family).flatMap((f) => f.forms);
    grid.replaceChildren(...shown.map((f) => {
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
