import type { AppStore } from '../storage/store';
import { emblem, lessonName, type Entry, type LessonRef } from '../domain/library';
import { verbInExamples } from '../domain/verbs';
import { conjugate } from '../domain/conjugation';
import type { GrammarItem, LessonData, VocabItem } from '../domain/pack';
import { taught } from '../domain/library';
import { assembled, button, fold, goTo, h, jp, mixed, rows, segments, twoLines, type Child } from './dom';
import { entryView, example, grammarBody } from './entry';
import { kanjiGrid } from './kanji';
import { sceneView } from './scene';
import { scaleView } from './scales';

type Line = NonNullable<LessonData['dialogue']>[number];
type Table = NonNullable<LessonData['tables']>[number];

/** `#cours/<lot>/<leçon>[/<partie>]` : une partie à la fois, et chaque rubrique repliée sous son titre. */
export function lessonScreen(store: AppStore, ref: LessonRef, asked: string): HTMLElement {
  const l = ref.lesson, lib = store.library;
  const mine = <T,>(all: Entry<T>[]): Entry<T>[] => all.filter((e) => e.lesson === ref);
  const adjectives = mine(lib.adjectives()), counters = mine(lib.counters), kanji = lib.kanjiOf(ref);
  const verb = lib.vocab.find((v) => v.lesson === ref && v.item.group)?.item;

  /** Le verbe de l'exemple, pour que le bloc et la phrase se répondent ; sinon le premier verbe de la leçon. */
  const built = (g: GrammarItem): HTMLElement | null => {
    if (!g.form) return null;
    const v = verbInExamples([...lib.verbs(), ...(verb?.group ? [{ jp: verb.jp, group: verb.group }] : [])], g.form, g.examples.map((x) => x.jp));
    if (!v) return null;
    const c = conjugate(v, g.form);
    return assembled(c.stem, c.ending);
  };
  const compare = (l.tables ?? []).map((t) => fold(`tableau-${t.title}`, h('strong', {}, mixed(t.title)), null, () => tableView(t)));
  const scales = (l.scales ?? []).map((s) => fold(`nuance-${s.id}`, h('strong', {}, mixed(s.title)), null, () => [scaleView(s)]));

  const essential = (): Child[] => [
    h('p', {}, mixed(l.summary)),
    l.points.length ? h('ul', { class: 'points card' }, ...l.points.map((p) => h('li', {}, mixed(p)))) : null,
    ...card([l.dialogue?.length ? fold('dialogue', h('strong', {}, 'Dialogue'), null, () => dialogueView(l.dialogue!)) : null,
      // Avec un dialogue, les phrases feraient doublon : elles servent aux exercices.
      l.sentences.length && !l.dialogue?.length ? fold('phrases', h('strong', {}, 'Phrases'), String(l.sentences.length), () => l.sentences.map((s) => example(s.tokens.join(''), s.fr))) : null,
      ...(l.grammar.length ? [] : [...compare, ...scales])]),
    l.vocab.length > 3 || l.sentences.length || l.quiz?.length ? h('a', { class: 'btn primary', href: `#exercices/${ref.key}` }, 'S’exercer sur cette leçon') : null,
  ];
  const rules = (): Child[] => card([...l.grammar.map((g) => fold(`regle-${g.id}`, twoLines(g.title), null, () => [built(g), ...grammarBody(g)])), ...compare, ...scales]);
  const words = (): Child[] => {
    const drawn = l.vocab.filter((v) => v.scene && !v.adj && !v.group);
    const themes = new Map<string, Entry<VocabItem>[]>();
    for (const w of mine(lib.vocab)) { const t = w.item.theme ?? ''; themes.set(t, [...(themes.get(t) ?? []), w]); }
    const plain = themes.get('');
    return [...card([
      ...[...themes].filter(([name]) => name).map(([name, list]) => fold(`mots-${name}`, h('strong', {}, mixed(name)), String(list.length), () => list.map((e) => entryView(e)))),
      counters.length ? fold('classificateurs', h('strong', {}, 'Classificateurs'), String(counters.length), () => counters.map((e) => entryView(e))) : null,
      drawn.length ? fold('images', h('strong', {}, 'En images'), null, () => [h('div', { class: 'gallery' }, ...drawn.map((v) => h('figure', {}, sceneView(v.scene!), h('figcaption', {}, jp(v.phrase ?? taught(v)), h('small', {}, v.fr)))))]) : null,
      adjectives.length ? goTo(`#adjectifs/${ref.key}`, h('strong', {}, 'Les adjectifs en dessins'), String(adjectives.length)) : null,
      l.clock ? goTo('#heure', h('strong', {}, 'Ouvrir l’horloge')) : null,
      l.vocab.some((v) => v.part) ? goTo('#corps', h('strong', {}, 'Le corps en 3D')) : null,
      l.kana ? goTo('#kana', h('strong', {}, 'Tableaux de kana')) : null,
    ]), plain ? h('div', { class: 'card results' }, ...plain.map((e) => entryView(e))) : null];
  };
  const has = { grammar: l.grammar.length > 0, words: l.vocab.length + counters.length > 0 || !!l.clock || !!l.kana, kanji: kanji.length > 0 };
  const parts = new Map<string, () => Child[]>([['Essentiel', essential], ...(has.grammar ? [['Grammaire', rules] as const] : []), ...(has.words ? [['Mots', words] as const] : []), ...(has.kanji ? [['Kanji', () => [kanjiGrid(kanji)]] as const] : [])]);

  const names = [...parts.keys()];
  const first = names.find((n) => n.toLowerCase() === asked) ?? names[0]!;
  const body = h('div', { class: 'section lesson-body' });
  const show = (name: string): void => {
    // L'adresse suit la partie ouverte, sans remplir l'historique : « retour » quitte la leçon.
    if (name !== first || asked) history.replaceState(null, '', `#cours/${ref.key}/${name.toLowerCase()}`);
    body.replaceChildren(...parts.get(name)!().filter((x): x is Node | string => !!x));
  };
  const page = h('main', { class: 'page' },
    h('header', { class: 'lesson-head' }, jp(emblem(l), `emblem tint-${lib.lessons.indexOf(ref) % 4}`), h('div', {}, h('small', {}, lessonName(l)), h('h1', {}, mixed(l.title)))),
    names.length > 1 ? segments('Partie de la leçon', names, first, (n) => { show(n); page.scrollTop = 0; }) : null, body);
  show(first);
  return page;
}

const card = (items: Child[]): HTMLElement[] => (items.some(Boolean) ? [rows(...items)] : []);

function dialogueView(lines: Line[]): Node[] {
  const who = [...new Set(lines.map((l) => l.who))];
  const box = h('div', { class: 'dialogue' }, ...lines.flatMap((l, i) => {
    const n = who.indexOf(l.who);
    return [l.title ? h('h3', {}, mixed(l.title)) : '', h('div', { class: `bubble tint-${[0, 2, 1, 3][n % 4]} ${n % 2 ? 'right' : ''}`.trim() }, lines[i - 1]?.who !== l.who && h('small', {}, jp(l.who)), jp(l.jp, 'say'),
      h('span', { class: 'fr' }, l.fr))];
  }));
  const toggle = button('btn', () => {
    const hidden = box.classList.toggle('no-french');
    toggle.textContent = hidden ? 'Afficher le français' : 'Cacher le français';
  }, 'Cacher le français');
  return [box, toggle];
}

const tableView = (t: Table): Child[] => [t.intro ? h('p', {}, mixed(t.intro)) : null,
  h('table', { class: t.head.length === 2 ? 'two' : '' }, h('thead', {}, h('tr', {}, ...t.head.map((c) => h('th', { scope: 'col' }, mixed(c))))),
    h('tbody', {}, ...t.rows.map((r) => h('tr', {}, ...r.map((c) => h('td', {}, c.jp ? jp(c.jp) : null, c.fr ? h('small', {}, mixed(c.fr)) : null))))))];
