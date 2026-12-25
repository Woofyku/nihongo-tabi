import type { AppStore } from '../storage/store';
import type { Word } from '../domain/progress';
import { lessonName, taught } from '../domain/library';
import { toKana, toSurface } from '../domain/japanese';
import { WordError, fromRomaji, hasKanji, makeWord, withReading } from '../domain/words';
import { button, confirmDialog, fold, h, heading, jp, rows, toast, type Child, type Screen } from './dom';
import { sayButton } from './voice';

type Field = WordError['field'];
/** Assez de mots pour que l'exercice en vaille la peine. */
const ENOUGH = 3;

/** `#mots` : les mots notés par l'élève. `#mots/noter/<texte>` : la recherche n'a rien trouvé, on part de ce qui était tapé. */
export function wordsScreen(store: AppStore): Screen {
  const count = h('span', { class: 'count' }), body = h('div', { class: 'section' });
  const [, asked, text = ''] = location.hash.slice(1).split('/');
  let given = '';
  try { given = decodeURIComponent(text); } catch { /* une adresse abîmée : on part d'un champ vide */ }

  /** Le formulaire. `word` : celui que l'on corrige. */
  function form(word?: Word, done = ''): HTMLElement {
    const japanese = /[\u3041-\u30ff\u3400-\u9fff]/.test(given);
    const start: Record<Field, string> = word ? { jp: toSurface(word.jp), reading: hasKanji(word.jp) ? toKana(word.jp) : '', fr: word.fr } : { jp: japanese ? given : '', reading: '', fr: japanese ? '' : given };
    const hint = h('p', { class: 'hint typed', 'aria-live': 'polite' });
    const field = (id: Field, name: string, placeholder: string): { box: HTMLElement; input: HTMLInputElement; error: HTMLElement } => {
      const error = h('small', { class: 'error', id: `mot-${id}-erreur` });
      const input = h('input', { type: 'text', placeholder, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: '120', 'aria-describedby': error.id, ...(id === 'fr' ? {} : { lang: 'ja' }), input: () => { clear(); look(); } });
      input.value = start[id];
      return { box: h('label', { class: 'field' }, h('span', {}, name), input, error), input, error };
    };
    const fields = { jp: field('jp', 'En japonais', 'もちろん'), reading: field('reading', 'Lecture des kanji', 'たべもの'), fr: field('fr', 'En français', 'bien sûr') };
    const clear = (): void => { for (const f of Object.values(fields)) { f.error.textContent = ''; f.input.removeAttribute('aria-invalid'); } };
    /** Ce qui sera noté, et si le mot est déjà quelque part. */
    const look = (): void => {
      const surface = fromRomaji(fields.jp.input.value.trim()), reading = fromRomaji(fields.reading.input.value.trim());
      fields.reading.box.hidden = !hasKanji(surface);
      const known = surface && store.library.vocab.find((e) => e.item.id !== word?.id && [e.item.jp, taught(e.item)].some((x) => toSurface(x) === surface || toKana(x) === surface));
      const shown = withReading(surface, reading) ?? surface, converted = surface !== fields.jp.input.value.trim() || shown !== surface;
      hint.replaceChildren(...[converted ? h('span', { class: 'aided' }, 'Sera noté : ', jp(shown)) : null,
        known ? h('a', { class: 'link', href: known.lesson === store.library.own ? '#mots' : `#cours/${known.lesson.key}/mots` }, known.lesson === store.library.own ? 'Tu l’as déjà noté' : `Déjà vu : ${(lessonName(known.lesson.lesson) || known.lesson.lesson.title).toLowerCase()}`) : null].filter((x) => x !== null));
    };
    const save = async (): Promise<void> => {
      clear();
      let made: Word;
      try { made = makeWord({ jp: fields.jp.input.value, reading: fields.reading.input.value, fr: fields.fr.input.value }, word?.id ?? newId(store), store.now()); }
      catch (e) {
        if (!(e instanceof WordError)) throw e;
        const f = fields[e.field]; f.error.textContent = e.message; f.input.setAttribute('aria-invalid', 'true'); f.input.focus(); return;
      }
      try { await store.keepWord(made); } catch { toast('Enregistrement impossible : espace insuffisant ?', true); return; }
      given = ''; draw();
      if (!word) open(undefined, `${toSurface(made.jp)} est noté.`);
    };
    if (done) hint.textContent = done; else look();
    fields.reading.box.hidden = !hasKanji(start.jp);
    return h('form', { class: 'card word-form', novalidate: true, submit: (e) => { e.preventDefault(); void save(); } }, h('h2', {}, word ? 'Corriger' : 'Noter un mot'), fields.jp.box, fields.reading.box, fields.fr.box, hint,
      h('div', { class: 'pair-buttons' }, store.save.words.length || word ? button('btn', () => draw(), word ? 'Annuler' : 'Fermer') : null, h('button', { type: 'submit', class: 'btn primary' }, word ? 'Corriger' : 'Noter')));
  }

  const top = h('div', { class: 'section' });
  const open = (word?: Word, done?: string): void => { const f = form(word, done); top.replaceChildren(f); f.querySelector<HTMLInputElement>(given && !word ? 'label:not([hidden]) input:placeholder-shown' : 'input')?.focus(); body.closest('main')!.scrollTop = 0; };
  const line = (w: Word): HTMLElement => fold(`mot-${w.id}`, h('span', { class: 'own' }, jp(w.jp), h('span', { class: 'fr' }, w.fr)), null, (): Child[] => [
    h('div', { class: 'hear' }, sayButton(w.jp, { name: 'Écouter' }), toKana(w.jp) !== w.jp ? h('p', { class: 'hint' }, 'Lecture : ', jp(toKana(w.jp))) : null),
    h('div', { class: 'pair-buttons' }, button('btn', () => open(w), 'Corriger'), button('btn', () => void drop(w), 'Retirer'))]);
  async function drop(w: Word): Promise<void> {
    if (await confirmDialog(`Retirer « ${toSurface(w.jp)} » de tes mots, avec sa carte ?`, 'Retirer')) { await store.dropWord(w.id); draw(); }
  }
  function draw(): void {
    const { words } = store.save;
    count.textContent = words.length ? String(words.length) : '';
    if (words.length) top.replaceChildren(button('btn primary', () => open(), 'Noter un mot')); else top.replaceChildren(h('p', {}, 'Un mot entendu en cours, lu quelque part ? Note-le ici : il rejoint la recherche et les cartes. Sans clavier japonais, écris le son en lettres : il devient des hiragana.'), form());
    body.replaceChildren(top, ...(words.length ? [h('div', { class: 'aided' }, rows(...[...words].reverse().map(line)))] : []), ...(words.length >= ENOUGH ? [h('a', { class: 'btn', href: '#exercices/notion/mots/moi/mots' }, 'S’exercer sur mes mots')] : []));
  }
  draw();
  const el = h('main', { class: 'page' }, heading('Mes mots', count), body);
  if (asked === 'noter') open();
  return { el };
}

/** Un identifiant jamais employé, même si l'on note deux mots dans la même milliseconde. */
function newId(store: AppStore): string {
  let n = store.now().getTime();
  while (store.save.words.some((w) => w.id === `m${n.toString(36)}`)) n++;
  return `m${n.toString(36)}`;
}
