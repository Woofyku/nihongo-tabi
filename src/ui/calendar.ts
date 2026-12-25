import type { AppStore } from '../storage/store';
import { AROUND, DAYS, MONTHS_FR, ODD_MONTHS, OFTEN, SPANS, STEPS, aroundFr, dateJp, dayJp, isOddDay, monthGrid, monthJp, yearJp } from '../domain/calendar';
import { FESTIVALS, holidaysIn } from '../domain/culture';
import { toKana } from '../domain/japanese';
import { demoPlace, example } from './entry';
import { button, fold, h, heading, jp, mixed, named, segments, tiles, type Child, type Screen } from './dom';

const long = (d: Date): string => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(/ 1 /, ' 1er ');

/** `#calendrier` : le mois à toucher, puis ce qu'il faut savoir par cœur, replié. */
export function calendarScreen(store: AppStore): Screen {
  const today = store.now();
  let year = today.getFullYear(), month = today.getMonth() + 1, day = today.getDate();
  const title = h('h2', { 'aria-live': 'polite' }), grid = h('div', { class: 'month' }), info = h('div', { class: 'day-info', 'aria-live': 'polite' });
  const move = (by: number): void => { const d = new Date(year, month - 1 + by, 1); year = d.getFullYear(); month = d.getMonth() + 1; day = by && year === today.getFullYear() && month === today.getMonth() + 1 ? today.getDate() : 1; draw(); };

  function draw(): void {
    const off = holidaysIn(year, month), here = (d: number): boolean => d === today.getDate() && month === today.getMonth() + 1 && year === today.getFullYear();
    title.replaceChildren(jp(monthJp(month)), h('small', {}, `${MONTHS_FR[month - 1]!} ${year}`));
    grid.replaceChildren(...DAYS.map((d, i) => h('span', { class: i ? 'dow' : 'dow rest', title: d.fr }, h('span', { lang: 'ja' }, d.sign), h('span', { class: 'sr' }, d.fr))),
      ...monthGrid(year, month).map((d, i) => {
        if (d === null) return h('span');
        const b = button(['day', isOddDay(d) ? 'own' : '', i % 7 === 0 || off.has(d) ? 'rest' : '', here(d) ? 'now' : ''].filter(Boolean).join(' '), () => { day = d; draw(); }, String(d));
        b.setAttribute('aria-pressed', String(d === day)); b.setAttribute('aria-label', `${d} ${MONTHS_FR[month - 1]!}${off.has(d) ? ', férié' : ''}`);
        return b;
      }));
    const date = new Date(year, month - 1, day), h0 = off.get(day), feast = FESTIVALS.find((f) => f.month === month && f.day === day && /^\d|^Du 1er/.test(f.when));
    info.replaceChildren(h('p', { class: 'say' }, jp(dateJp(date))), h('p', { class: 'fr' }, long(date)),
      ...([isOddDay(day) ? h('p', { class: 'hint' }, mixed(`${day === 1 ? 'Le 1er' : `Le ${day}`} a son propre nom : ${toKana(dayJp(day))}.`)) : null,
        h0 ? h('p', { class: 'note' }, ...(h0 === 'remplacement' ? ['Férié, car la fête d’avant tombait un dimanche.'] : h0 === 'pont' ? ['Férié, car il se trouve entre deux jours fériés.'] : ['Férié : ', jp(h0.jp), `, ${h0.fr.replace(/^Jour/, 'jour')}`])) : null,
        feast ? h('a', { class: 'link', href: `#fetes/${feast.id}` }, 'Voir ', feast.fr) : null] as (HTMLElement | null)[]).filter((x) => x !== null));
  }
  draw();

  const line = (word: string, fr: string, odd = false): HTMLElement => h('li', { class: odd ? 'odd' : '' }, jp(word), h('span', { class: 'hint' }, fr));
  /** Quatre listes de même forme, une à la fois. */
  const tabbed = (label: string, names: readonly string[], list: (i: number) => Child[]): Child[] => { const box = h('div', { class: 'section' }); const show = (n: string): void => box.replaceChildren(...list(names.indexOf(n)).filter((x): x is Node => !!x)); show(names[0]!); return [segments(label, names, names[0]!, show), box]; };
  return { el: h('main', { class: 'page aided' }, heading('Le calendrier'),
    h('section', { class: 'card' }, h('div', { class: 'month-head' }, button('btn step-btn', () => move(-1), h('span', { 'aria-hidden': 'true' }, '‹'), h('span', { class: 'sr' }, 'Mois précédent')), title, button('btn step-btn', () => move(1), h('span', { 'aria-hidden': 'true' }, '›'), h('span', { class: 'sr' }, 'Mois suivant'))),
      grid, info, h('p', { class: 'hint keys' }, h('span', { class: 'swatch' }), 'A son propre nom', h('span', { class: 'swatch red' }), 'Repos')),
    tiles(
      fold('avant', named('Hier, demain, l’an prochain', '明日[あした]'), null, () => tabbed('Durée', AROUND.map((r) => r.name), (i) => [h('ul', { class: 'words' }, ...STEPS.map((s) => line(AROUND[i]![s], aroundFr(AROUND[i]!, s), s === 'now')))])),
      fold('jours', named('Les jours de la semaine', '月曜日[げつようび]'), null, () => [h('ul', { class: 'words' }, ...[...DAYS.slice(1), DAYS[0]!].map((d) => line(d.jp, `${d.fr}, ${d.of}`))), h('p', { class: 'note' }, mixed('Le premier kanji change, la suite est toujours 曜日[ようび].'))]),
      fold('mois', named('Les mois', '一月[いちがつ]'), null, () => [h('div', { class: 'tally' }, ...MONTHS_FR.map((fr, i) => h('div', { class: ODD_MONTHS.includes(i + 1) ? 'odd' : '' }, h('span', { class: 'two-lines' }, jp(monthJp(i + 1)), h('small', {}, fr))))), h('p', { class: 'note' }, mixed('Le numéro du mois, puis 月[がつ]. Trois lectures à retenir : しがつ, しちがつ, くがつ.'))]),
      fold('jours-du-mois', named('Les jours du mois', '一日[ついたち]'), null, () => [h('div', { class: 'tally wide' }, ...Array.from({ length: 31 }, (_, i) => i + 1).filter(isOddDay).map((n) => h('div', { class: 'odd' }, h('strong', {}, String(n)), jp(toKana(dayJp(n)))))), h('p', { class: 'note' }, mixed('Tous les autres jours : le nombre, puis にち. 11 : じゅういちにち.'))]),
      fold('annee', named('Dire l’année', '〜年[ねん]'), null, () => [h('ul', { class: 'words' }, ...[today.getFullYear(), 2000, 1994].map((y) => line(yearJp(y), String(y)))), h('p', { class: 'note' }, mixed('On lit le nombre entier, puis 年[ねん]. Dans une date, on va du plus grand au plus petit : année, mois, jour.'))]),
      fold('durees', named('Compter une durée', '一時間[いちじかん]'), null, () => [...tabbed('Unité', SPANS.map((s) => s.name), (i) => [h('p', { class: 'note' }, mixed(SPANS[i]!.note)), h('div', { class: SPANS[i]!.forms.some((f) => f.length > 4) ? 'tally wide' : 'tally' }, ...SPANS[i]!.forms.map((f, n) => h('div', {}, h('strong', {}, String(n + 1)), jp(f)))), h('p', { class: 'hint' }, 'Combien ? ', jp(SPANS[i]!.ask)), example(...SPANS[i]!.example)]), ...demoPlace(store.library, 'duree-span')]),
      fold('frequence', named('Combien de fois ?', '一回[いっかい]'), null, () => [h('ul', { class: 'words' }, ...OFTEN.map(([word, fr]) => line(word, fr))), h('p', { class: 'note' }, mixed('La période, に, puis le nombre de fois. Pour demander : 何回[なんかい].'))]),
    ), h('div', { class: 'pair-buttons' }, h('a', { class: 'btn primary', href: '#exercices/notion/dates' }, 'S’exercer : dates'), h('a', { class: 'btn', href: '#exercices/notion/durees' }, 'S’exercer : durées'))) };
}
