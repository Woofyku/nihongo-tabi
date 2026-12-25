import type { AppStore } from '../storage/store';
import { MONTHS_FR, dayJp, monthJp } from '../domain/calendar';
import { FESTIVALS, HOLIDAYS, MANNERS, holidayDay, nextFestival, type Festival } from '../domain/culture';
import { feast } from './feasts';
import { fold, goTo, h, heading, jp, mixed, named, svg, tiles, type Screen } from './dom';

const picture = (f: Festival): HTMLElement => h('div', { class: 'scene feast', role: 'img', 'aria-label': `Dessin : ${f.fr}` }, svg('', '0 0 160 104', feast(f.id)));
const words = (list: [string, string][]): HTMLElement => h('ul', { class: 'words' }, ...list.map(([word, fr]) => h('li', {}, jp(word), h('span', { class: 'hint' }, fr))));
const away = (days: number): string => (days === 0 ? 'C’est aujourd’hui' : days === 1 ? 'C’est demain' : `Dans ${days} jours`);

/** `#fetes` : la prochaine fête, puis toutes, dans l'ordre de l'année. `#fetes/<id>` : une fête. */
export function festivalsScreen(store: AppStore): Screen {
  const id = location.hash.split('/')[1], at = FESTIVALS.findIndex((f) => f.id === id);
  if (at >= 0) return { el: sheet(at) };
  const now = store.now(), year = now.getFullYear(), { festival, days } = nextFestival(now);
  return { el: h('main', { class: 'page aided' }, heading('Fêtes et culture'),
    h('a', { class: 'card next-feast', href: `#fetes/${festival.id}` }, picture(festival), h('span', {}, h('small', {}, away(days)), h('strong', {}, jp(festival.jp)), h('span', { class: 'hint' }, festival.fr))),
    h('h2', {}, 'Les fêtes de l’année'),
    h('ul', { class: 'counters feasts' }, ...FESTIVALS.map((f) => h('li', {}, h('a', { href: `#fetes/${f.id}` }, picture(f), jp(f.jp), h('small', {}, f.when))))),
    h('h2', {}, 'Tous les jours'),
    tiles(...MANNERS.map((m) => fold(m.id, named(m.name, m.words[0]![0]), null, () => [h('p', {}, mixed(m.text)), words(m.words)]))),
    h('h2', {}, 'Jours fériés'),
    tiles(fold('feries', named(`Les ${HOLIDAYS.length} jours fériés, en ${year}`, '祝日[しゅくじつ]'), null, () => [
      h('ul', { class: 'words holidays' }, ...HOLIDAYS.map((x) => { const d = holidayDay(x, year); return h('li', {}, h('span', { class: 'two-lines' }, jp(x.jp), h('small', {}, x.fr)), h('span', { class: 'hint' }, `${d === 1 ? '1er' : d} ${MONTHS_FR[x.month - 1]!}`)); })),
      h('p', { class: 'note' }, mixed('Un férié qui tombe un dimanche est rendu le lendemain : c’est 振替休日[ふりかえきゅうじつ].'))]),
    fold('semaine-or', named('La semaine d’or', '連休[れんきゅう]'), null, () => [h('p', {}, mixed('ゴールデンウィーク : du 29 avril au 5 mai, quatre jours fériés se suivent presque. Tout le pays voyage, les trains et les hôtels sont pleins.'))]),
    goTo('#calendrier', named('Ouvrir le calendrier', '〜月[がつ]〜日[にち]')))) };
}

function sheet(at: number): HTMLElement {
  const f = FESTIVALS[at]!, exact = /^\d/.test(f.when);
  const step = (x: Festival | undefined, name: string): HTMLElement => (x ? h('a', { class: 'btn', href: `#fetes/${x.id}`, 'aria-label': `${name} : ${x.fr}` }, h('span', {}, name === 'Précédente' ? '‹ ' : null, jp(x.jp), name === 'Suivante' ? ' ›' : null)) : h('span'));
  return h('main', { class: 'page aided' }, h('section', { class: 'card feast-card' }, picture(f), h('h1', {}, jp(f.jp)), h('p', { class: 'hint' }, f.fr),
    h('p', {}, h('strong', {}, f.when), exact ? h('span', {}, ' : ', jp(`${monthJp(f.month)} ${dayJp(f.day)}`)) : null)), h('section', { class: 'card' }, h('p', {}, mixed(f.text)), words(f.words)),
  h('div', { class: 'steps-nav', role: 'group', 'aria-label': 'Autres fêtes' }, step(FESTIVALS[at - 1], 'Précédente'), step(FESTIVALS[at + 1], 'Suivante')));
}
