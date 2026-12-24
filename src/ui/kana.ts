import { BASIC, COMBINED, EXTENDED, VOICED, kanaRomaji, toKatakana, type KanaSet } from '../domain/kana';
import { button, h, heading, icon, jp, type Screen } from './dom';

/** `#kana` : les tableaux complets, en hiragana ou en katakana. */
export function kanaScreen(): Screen {
  let set: KanaSet = 'hiragana';
  const body = h('div', { class: 'section' });
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Écriture' });
  const cell = (k: string): HTMLElement => (k ? h('div', { class: 'kana' }, jp(set === 'katakana' ? toKatakana(k) : k), h('small', {}, kanaRomaji(k))) : h('div'));
  const table = (title: string, rows: readonly string[][], cols: number, note?: string): HTMLElement => h('section', { class: 'card' }, h('h2', {}, title),
    note ? h('p', { class: 'hint' }, note) : null, h('div', { class: `kana-grid cols-${cols}` }, ...rows.flat().map(cell)));

  function draw(): void {
    chips.replaceChildren(...(['hiragana', 'katakana'] as const).map((s) => {
      const b = button('chip', () => { set = s; draw(); }, s === 'hiragana' ? 'Hiragana' : 'Katakana');
      b.setAttribute('aria-pressed', String(s === set));
      return b;
    }));
    body.replaceChildren(
      table('Les 46 signes', BASIC, 5, 'Le « r » se dit entre r et l. を se prononce « o ».'),
      table('Avec ゛ ou ゜', VOICED, 5, 'Deux traits : k devient g, s devient z, t devient d, h devient b. Un rond : h devient p.'),
      table('Avec un petit ゃ ゅ ょ', COMBINED, 3, 'Les deux signes ne font qu’une syllabe.'),
      ...(set === 'katakana' ? [table('Sons étrangers', [EXTENDED], 3, 'Pour les sons qui n’existent pas en japonais.')] : []));
  }
  draw();
  return { el: h('main', { class: 'page' }, h('a', { class: 'back-link', href: '#cours' }, icon('back'), 'Mes cours'), heading('Kana'), chips, body,
    h('a', { class: 'btn primary', href: '#exercices' }, 'Passer aux exercices')) };
}
