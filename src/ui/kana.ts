import { BASIC, COMBINED, EXTENDED, VOICED, otherScript, toKatakana, type KanaSet } from '../domain/kana';
import { button, h, heading, icon, jp, mixed, type Screen } from './dom';

/** `#kana` : les tableaux complets, en hiragana ou en katakana. */
export function kanaScreen(): Screen {
  let set: KanaSet = 'hiragana';
  const body = h('div', { class: 'section' });
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Écriture' });
  const cell = (k: string): HTMLElement => (k ? h('div', { class: 'kana' }, jp(set === 'katakana' ? toKatakana(k) : k), h('small', {}, jp(otherScript(set === 'katakana' ? toKatakana(k) : k)))) : h('div'));
  const table = (title: string, rows: readonly string[][], cols: number, note?: string): HTMLElement => h('section', { class: 'card' }, h('h2', {}, mixed(title)),
    note ? h('p', { class: 'hint' }, mixed(note)) : null, h('div', { class: `kana-grid cols-${cols}` }, ...rows.flat().map(cell)));

  function draw(): void {
    chips.replaceChildren(...(['hiragana', 'katakana'] as const).map((s) => {
      const b = button('chip', () => { set = s; draw(); }, s === 'hiragana' ? 'Hiragana' : 'Katakana');
      b.setAttribute('aria-pressed', String(s === set));
      return b;
    }));
    body.replaceChildren(
      table('Les 46 signes', BASIC, 5, 'Sous chaque signe, le même son dans l’autre écriture. を se prononce comme お.'),
      table('Avec ゛ ou ゜', VOICED, 5, 'Deux traits adoucissent le son : か devient が, さ devient ざ, た devient だ, は devient ば. Un rond : は devient ぱ.'),
      table('Avec un petit ゃ ゅ ょ', COMBINED, 3, 'Les deux signes ne font qu’une syllabe.'),
      ...(set === 'katakana' ? [table('Sons étrangers', [EXTENDED], 3, 'Pour les sons qui n’existent pas en japonais.')] : []));
  }
  draw();
  return { el: h('main', { class: 'page' }, h('a', { class: 'back-link', href: '#cours' }, icon('back'), 'Mes cours'), heading('Kana'), chips, body,
    h('a', { class: 'btn primary', href: '#exercices' }, 'Passer aux exercices')) };
}
