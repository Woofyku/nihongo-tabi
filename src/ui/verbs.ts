import type { AppStore } from '../storage/store';
import { FORMS, FORM_IDS, conjugate } from '../domain/conjugation';
import { toKana, toSurface } from '../domain/japanese';
import { toRomaji } from '../domain/romaji';
import { h, jp, mixed, sign, type Screen } from './dom';

const GROUPS = {
  godan: 'Groupe 1 : la dernière syllabe change (む → み, ま, ん…).', ichidan: 'Groupe 2 : on enlève る et on ajoute la terminaison.',
  suru: 'する est irrégulier : la base devient し.', kuru: '来[く]る est irrégulier : la lecture du kanji change (く, き, こ).',
};

/** Une base, toutes ses terminaisons. `#verbes/<lot>/<leçon>/<mot>` ouvre un verbe précis. */
export function verbsScreen(store: AppStore): Screen {
  const verbs = store.library.vocab.filter((v) => v.item.group);
  const out = h('div', { class: 'section' });
  const wanted = `vocab:${location.hash.slice(1).split('/').slice(1).join('/')}`;
  const select = h('select', { 'aria-label': 'Verbe', change: () => draw() }, ...verbs.map((v) => h('option', { value: v.key, selected: v.key === wanted }, `${toSurface(v.item.jp)} (${toKana(v.item.jp)}) : ${v.item.fr}`)));
  function draw(): void {
    const v = verbs.find((x) => x.key === select.value)?.item;
    if (!v?.group) { out.replaceChildren(h('p', {}, 'Tes verbes apparaîtront ici après l’import d’une leçon.')); return; }
    const verb = { jp: v.jp, group: v.group };
    out.replaceChildren(h('p', {}, mixed(GROUPS[verb.group])), h('p', { class: 'hint' }, h('span', { class: 'stem-text' }, 'base'), ' + ', h('span', { class: 'ending-text' }, 'terminaison'), '. Touche une forme pour voir la règle.'),
      h('div', { class: 'results' }, ...FORM_IDS.map((f) => {
        const c = conjugate(verb, f);
        return h('details', { class: 'entry form', 'data-form': f }, h('summary', {}, h('span', { class: 'head' }, jp(c.stem, 'stem'), jp(c.ending, 'ending'), store.save.settings.romaji && h('small', {}, toRomaji(toKana(c.jp)))),
          h('span', { class: 'fr' }, h('strong', {}, FORMS[f].label), h('br'), h('small', {}, FORMS[f].use))), h('p', { class: 'rule' }, mixed(c.rule)));
      })));
  }
  draw();
  return { el: h('main', { class: 'page' }, sign('動詞[どうし]', 'Verbes'), verbs.length ? h('div', { class: 'filters' }, select) : null, out) };
}
