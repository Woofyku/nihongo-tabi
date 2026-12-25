import type { AppStore } from '../storage/store';
import type { Word } from '../domain/progress';
import { lessonName, taught, type Entry } from '../domain/library';
import type { VocabItem } from '../domain/pack';
import { written } from '../domain/glossary';
import { toKana, toSurface } from '../domain/japanese';
import { WordError, fromRomaji, hasKanji, makeWord, withReading } from '../domain/words';
import { h, heading, jp, toast, type Screen } from './dom';
import { glossButton } from './entry';

type Field = WordError['field'];
/** `#glossaire/noter/<texte>` : écrire un mot que les leçons n'ont pas ; on part de ce qui était tapé. `#glossaire/corriger/<id>` : un mot déjà noté. */
export function noteScreen(store: AppStore, given: string, editing?: Word): Screen {
  function form(done = ''): HTMLElement {
    const word = editing, japanese = /[\u3041-\u30ff\u3400-\u9fff]/.test(given);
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
      const known = surface && store.library.vocab.find((e) => e.item.id !== word?.id && [e.item.jp, taught(e.item), written(e.item)].some((x) => toSurface(x) === surface || toKana(x) === surface));
      const shown = withReading(surface, reading) ?? surface, converted = surface !== fields.jp.input.value.trim() || shown !== surface;
      hint.replaceChildren(...[converted ? h('span', { class: 'aided' }, 'Sera noté : ', jp(shown)) : null,
        known ? already(known) : null].filter((x) => x !== null));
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
      if (word) { location.hash = '#glossaire/ajouts'; return; }
      given = ''; open(`${toSurface(made.jp)} est noté.`);
    };
    if (done) hint.replaceChildren(done, h('a', { class: 'link', href: '#glossaire/ajouts' }, 'Voir mes ajouts')); else look();
    fields.reading.box.hidden = !hasKanji(start.jp);
    return h('form', { class: 'card word-form', novalidate: true, submit: (e) => { e.preventDefault(); void save(); } }, fields.jp.box, fields.reading.box, fields.fr.box, hint,
      h('button', { type: 'submit', class: 'btn primary' }, word ? 'Corriger' : 'Noter'));
  }

  /** Le mot est déjà dans une leçon : inutile de l'écrire, un doigt suffit. */
  function already(e: Entry<VocabItem>): HTMLElement {
    if (e.lesson === store.library.own) return h('a', { class: 'link', href: '#glossaire/ajouts' }, 'Tu l’as déjà noté');
    const where = lessonName(e.lesson.lesson) || e.lesson.lesson.title;
    return h('span', { class: 'already' }, `Déjà vu, ${where.charAt(0).toLowerCase()}${where.slice(1)} `, glossButton(store, e));
  }

  const body = h('div', { class: 'section' });
  const open = (done?: string): void => { const f = form(done); body.replaceChildren(f); queueMicrotask(() => f.querySelector<HTMLInputElement>(given && !editing ? 'label:not([hidden]) input:placeholder-shown' : 'input')?.focus()); };
  open();
  return { el: h('main', { class: 'page' }, heading(editing ? 'Corriger un mot' : 'Écrire un mot'),
    editing ? null : h('p', { class: 'hint' }, 'Un mot entendu ou lu ailleurs. Sans clavier japonais, écris le son en lettres : il devient des hiragana.'), body), ...(editing ? { back: ['#glossaire/ajouts', 'Mes ajouts'] as const } : {}) };
}

/** Un identifiant jamais employé, même si l'on note deux mots dans la même milliseconde. */
function newId(store: AppStore): string {
  let n = store.now().getTime();
  while (store.save.words.some((w) => w.id === `m${n.toString(36)}`)) n++;
  return `m${n.toString(36)}`;
}
