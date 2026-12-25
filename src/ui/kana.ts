import type { AppStore } from '../storage/store';
import { BASIC, COMBINED, EXTENDED, VOICED, lookalikes, otherScript, toHiragana, toKatakana, type KanaSet } from '../domain/kana';
import { kanaStrokes } from '../domain/kana-strokes';
import { toKana } from '../domain/japanese';
import { taught } from '../domain/library';
import { speakableSign } from '../domain/speech';
import { button, h, heading, jp, mixed, type Child, type Screen } from './dom';
import { example } from './entry';
import { writing } from './kanji';
import { maySpeak, say, sayButton } from './voice';

/** L'écriture affichée reste celle que l'on a choisie en revenant d'un signe. */
let set: KanaSet = 'hiragana';
const shown = (k: string): string => (set === 'katakana' ? toKatakana(k) : k);
const all = (): string[] => [...BASIC, ...VOICED, ...COMBINED].flat().filter(Boolean);
const link = (k: string): string => `#kana/${k}`;

/** `#kana` : les tableaux complets, en hiragana ou en katakana. `#kana/<signe>` : son, tracé et mots d'un signe. */
export function kanaScreen(store: AppStore): Screen {
  const asked = decodeURIComponent(location.hash).split('/')[1] ?? '', base = toHiragana(asked);
  if (all().includes(base) || EXTENDED.includes(asked)) { set = asked === base ? 'hiragana' : 'katakana'; return { el: signPage(store, asked) }; }
  const body = h('div', { class: 'section' });
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Écriture' });
  const cell = (k: string): HTMLElement => (k ? h('a', { class: 'kana', href: link(shown(k)) }, jp(shown(k)), h('small', {}, jp(otherScript(shown(k))))) : h('div'));
  const table = (title: string, rows: readonly string[][], cols: number, note?: string): HTMLElement => h('section', { class: 'card' }, h('h2', {}, mixed(title)),
    note ? h('p', { class: 'hint' }, mixed(note)) : null, h('div', { class: `kana-grid cols-${cols}` }, ...rows.flat().map(cell)));

  function draw(): void {
    chips.replaceChildren(...(['hiragana', 'katakana'] as const).map((s) => {
      const b = button('chip', () => { set = s; draw(); }, s === 'hiragana' ? 'Hiragana' : 'Katakana');
      b.setAttribute('aria-pressed', String(s === set));
      return b;
    }));
    body.replaceChildren(
      table('Les 46 signes', BASIC, 5, 'Touche un signe pour l’entendre et voir son tracé. Dessous, le même son dans l’autre écriture.'),
      table('Avec ゛ ou ゜', VOICED, 5, 'Deux traits adoucissent le son : か devient が, さ devient ざ, た devient だ, は devient ば. Un rond : は devient ぱ.'),
      table('Avec un petit ゃ ゅ ょ', COMBINED, 3, 'Les deux signes ne font qu’une syllabe.'),
      ...(set === 'katakana' ? [table('Sons étrangers', [EXTENDED], 3, 'Pour les sons qui n’existent pas en japonais.')] : []));
  }
  draw();
  return { el: h('main', { class: 'page aided' }, heading('Kana'), chips, body,
    h('a', { class: 'btn primary', href: '#exercices/theme/kana' }, 'S’exercer')) };
}

/** Le signe entier d'un petit : ゃ s'écrit comme や, en plus petit. */
const big = (k: string): string => { const i = 'ゃゅょぁぃぅぇぉャュョァィゥェォ'.indexOf(k); return i < 0 ? k : 'やゆよあいうえおヤユヨアイウエオ'[i]!; };

/** Un signe : on l'entend, on le voit s'écrire, on le trace, puis on le retrouve dans des mots connus. */
function signPage(store: AppStore, sign: string): HTMLElement {
  const strokes = kanaStrokes(sign), order = EXTENDED.includes(sign) ? EXTENDED : all().map(shown), at = order.indexOf(sign);
  const part = (title: string, ...content: Child[]): HTMLElement => h('section', { class: 'card' }, h('h2', {}, title), ...content);
  const step = (k: string | undefined, name: string): HTMLElement => (k ? h('a', { class: 'btn', href: link(k), 'aria-label': `${name} : ${k}` }, h('span', {}, name === 'Précédent' ? '‹ ' : null, jp(k), name === 'Suivant' ? ' ›' : null)) : h('span'));
  const tiles = (signs: string[]): HTMLElement => h('ul', { class: 'signs' }, ...signs.map((k) => h('li', {}, h('a', { href: link(k) }, jp(k, 'emblem'), h('small', {}, jp(otherScript(k)))))));
  const words = [...new Map(store.library.vocab.map((e) => [toKana(taught(e.item)), e.item] as const)).entries()].filter(([kana]) => kana.includes(sign))
    .sort(([a], [b]) => Number(b.startsWith(sign)) - Number(a.startsWith(sign)) || a.length - b.length).slice(0, 3);
  const near = lookalikes(sign), odd: Record<string, string> = { を: 'Se prononce comme お.', ヲ: 'Se prononce comme オ.', は: 'Se dit わ quand c’est une particule.', へ: 'Se dit え quand c’est une particule.', ぢ: 'Se prononce comme じ.', づ: 'Se prononce comme ず.' };
  const note = odd[sign] ?? (strokes ? undefined : `Un petit ${sign[1]} se lie au signe qui le précède : un seul son.`);
  // Toucher un signe dans le tableau suffit pour l'entendre.
  if (maySpeak()) say(speakableSign(sign));
  return h('main', { class: 'page aided' },
    h('header', { class: 'lesson-head' }, h('div', {}, h('h1', { class: 'sr' }, `Le signe ${sign}`), h('p', {}, set === 'hiragana' ? 'En katakana : ' : 'En hiragana : ', jp(otherScript(sign))), note ? h('p', { class: 'hint' }, mixed(note)) : null), sayButton(sign, { text: speakableSign(sign) }), jp(sign, `emblem${sign.length > 1 ? ' two' : ''}`)),
    strokes ? part('Écriture', ...writing(strokes, () => undefined)) : part('S’écrit avec', tiles([...sign].map(big))),
    near.length ? part('À ne pas confondre', tiles(near)) : null,
    words.length ? part('Dans tes mots', ...words.map(([, w]) => example(taught(w), w.fr))) : null,
    h('div', { class: 'steps-nav', role: 'group', 'aria-label': 'Autres signes' }, step(order[at - 1], 'Précédent'), step(order[at + 1], 'Suivant')));
}
