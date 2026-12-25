import type { AppStore } from '../storage/store';
import type { DemoId, GrammarItem } from '../domain/pack';
import { lessonName, seenForms, type Entry } from '../domain/library';
import { SHEETS, type Moment, type Sense, type Sheet } from '../domain/senses';
import { fold, h, heading, jp, marked, mixed, svg, type Child, type Screen, type Shape } from './dom';
import { demoPlace, demoStill } from './entry';
import { soundTable, verbEntries } from './sounds';

/** て います d'abord, avec son dessin : la même forme sert à trois idées. Puis l'ordre du cours. */
const ORDER = ['te-imasu', 'masu', 'te', 'nai', 'dictionnaire', 'ta', 'nom'];
/** L'animation qui montre l'idée d'une forme. */
const SHOWS: Record<string, DemoId> = { 'te-imasu': 'moment', nom: 'moment-noun' };
const sheets = ORDER.map((id) => SHEETS.find((s) => s.id === id)!);

/** Le temps, de gauche à droite, avec « maintenant » au milieu. L'action est en couleur. */
export function timeline(m: Moment): SVGSVGElement {
  const NOW = 60, line = (d: string, cls: string): Shape => ['path', { d, class: cls }], dot = (x: number, r = 4.5): Shape => ['circle', { cx: String(x), cy: '20', r: String(r) }];
  const draw: Record<Moment, Shape[]> = {
    now: [line('M40 20H80', 'act')], lasting: [line('M26 20H96', 'act soft'), dot(26, 6)], habit: [14, 29, 44, 60, 76, 91, 106].map((x) => dot(x)),
    past: [dot(28, 6)], once: [line('M8 20H52', 'act soft'), dot(30, 6)], several: [dot(18), dot(30), dot(42)], next: [dot(92, 6)],
  };
  return svg('moment', '0 0 120 40', [line('M4 20H116', 'axis'), ...draw[m], line(`M${NOW} 8V32`, 'today')]);
}
const TIME: Record<Moment, string> = { now: 'l’action a lieu maintenant', lasting: 'le résultat dure encore maintenant', habit: 'l’action se répète', past: 'l’action est finie', once: 'une fois, à un moment du passé', several: 'plusieurs actions passées', next: 'l’action est à venir' };

/** Les règles du cours qui portent cette forme, dans l'ordre : て います en a trois, une par idée. */
function ruleOf(store: AppStore, sheet: Sheet, sense: Sense): Entry<GrammarItem> | undefined {
  if (sheet.rule) return store.library.grammar.find((g) => g.item.form === sheet.rule);
  const same = sheet.senses.filter((s) => s.form === sense.form), rules = store.library.grammar.filter((g) => g.item.form === sense.form);
  return rules[same.indexOf(sense)] ?? rules.at(-1);
}

/** `#formes` : une ligne par forme. `#formes/<forme>` : ses idées. `#formes/<forme>/construire` : le tableau des sons. */
export function formsScreen(store: AppStore): Screen {
  const [id, part] = location.hash.slice(1).split('/').slice(1), sheet = SHEETS.find((s) => s.id === id);
  if (sheet) return { el: sheetView(store, sheet, part === 'construire') };
  const seen = seenForms(store.library);
  return { el: h('main', { class: 'page' }, heading('Formes'), h('p', { class: 'hint' }, 'Un verbe change de forme selon ce que l’on veut dire.'),
    h('ul', { class: 'tiles signed' }, ...sheets.map((s, i) => h('li', { class: i ? '' : 'wide' }, h('a', { href: `#formes/${s.id}` }, i ? null : demoStill(SHOWS[s.id]!), h('span', { class: 'sign-of', 'aria-hidden': 'true' }, jp(s.sign)),
      h('span', {}, h('strong', { class: 'sr' }, mixed(s.title)), ' ', h('small', {}, s.about), (s.rule ? seen.includes(s.rule) : s.senses.some((x) => seen.includes(x.form))) || s.id === 'masu' ? null : h('small', { class: 'soon' }, 'Pas encore vue en cours')))))) ) };
}

function sheetView(store: AppStore, s: Sheet, build: boolean): HTMLElement {
  const verbs = verbEntries(store.library), table = s.table && verbs.length;
  const tab = (name: string, href: string, on: boolean): HTMLElement => h('a', { href, ...(on ? { 'aria-current': 'true' } : {}) }, h('span', {}, name));
  const views = table ? h('div', { class: 'segments', role: 'group', 'aria-label': 'Vue' }, tab('Ses idées', `#formes/${s.id}`, !build), tab('La construire', `#formes/${s.id}/construire`, build)) : null;
  if (table && build) return h('main', { class: 'page' }, heading(mixed(s.title)), views, h('section', { class: 'card' }, ...demoPlace(store.library, `machine-${s.table!}`)), ...soundTable(verbs, s.table!));
  const idea = (x: Sense, i: number): Child => {
    const rule = ruleOf(store, s, x), [first, ...rest] = x.examples;
    return fold(x.id, h('span', { class: 'idea' }, h('span', { class: 'idea-head' }, h('strong', {}, h('i', { class: 'nth' }, String(i + 1)), x.name), x.moment ? h('span', { role: 'img', 'aria-label': TIME[x.moment] }, timeline(x.moment)) : null), marked(first!.jp, first!.key), h('span', { class: 'fr' }, first!.fr)), null, () => [
      h('p', {}, mixed(x.clue)), ...rest.slice(0, 2).map((e) => h('p', { class: 'example' }, marked(e.jp, e.key), h('span', {}, e.fr))),
      rule ? h('a', { class: 'link', href: `#cours/${rule.lesson.key}/grammaire/${rule.item.id}` }, `Relire la règle, ${(lessonName(rule.lesson.lesson) || 'dans le cours').toLowerCase()}`) : h('p', { class: 'hint' }, 'Pas encore vue en cours.'),
    ]);
  };
  return h('main', { class: 'page' }, heading(mixed(s.title)), views, h('p', {}, mixed(s.intro)),
    h('section', { class: 'card rows ideas' }, ...s.senses.map(idea)),
    s.senses.some((x) => x.moment) ? h('p', { class: 'hint legend' }, svg('moment', '0 0 14 40', [['path', { d: 'M7 8V32', class: 'today' }]]), 'Le trait vertical, c’est maintenant.') : null,
    SHOWS[s.id] ? h('section', { class: 'card' }, ...demoPlace(store.library, SHOWS[s.id]!)) : null,
    h('a', { class: 'btn primary', href: `#exercices/notion/sens/${s.id}` }, 'Reconnaître les idées'));
}
