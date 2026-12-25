import type { AppStore } from '../storage/store';
import { emblem, lessonName, type Entry, type LessonRef } from '../domain/library';
import { verbInExamples } from '../domain/verbs';
import { conjugate } from '../domain/conjugation';
import type { GoalItem, GrammarItem, LessonData, PAGES, VocabItem } from '../domain/pack';
import type { Section } from '../domain/progress';
import { nextSection, readingOf, sectionsOf } from '../domain/reading';
import { taught } from '../domain/library';
import { assembled, button, dayName, fold, goTo, h, jp, marked, mixed, rows, segments, twoLines, type Child, type Screen } from './dom';
import { entryView, example, grammarBody } from './entry';
import { kanjiGrid } from './kanji';
import { sceneView } from './scene';
import { scaleView } from './scales';
import { stamp } from './stamp';
import { sayAll, sayButton } from './voice';

const SEE: Record<(typeof PAGES)[number], string> = { formes: 'Les formes et leurs idées', calendrier: 'Le calendrier', fetes: 'Fêtes et culture', habits: 'Les habits en 3D' };
type Line = NonNullable<LessonData['dialogue']>[number];
type Table = NonNullable<LessonData['tables']>[number];

const NAMES: Record<Section, string> = { essentiel: 'Essentiel', grammaire: 'Grammaire', mots: 'Mots', kanji: 'Kanji' };
const TO: Record<Section, string> = { essentiel: 'à l’essentiel', grammaire: 'à la grammaire', mots: 'aux mots', kanji: 'aux kanji' };

/** `#cours/<lot>/<leçon>[/<partie>[/<règle>]]` : une partie à la fois, et chaque rubrique repliée sous son titre. */
export function lessonScreen(store: AppStore, ref: LessonRef, asked: string, rule = ''): Screen {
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
    ...(l.goals?.length ? [h('h2', {}, 'Après cette leçon, tu sais'), h('ul', { class: 'card rows goals' }, ...l.goals.map((g) => goalView(g, ref.key))), l.points.length ? h('h2', {}, 'Bon à savoir') : null] : [h('p', {}, mixed(l.summary))]),
    l.points.length ? h('ul', { class: 'points card' }, ...l.points.map((p) => h('li', {}, mixed(p)))) : null,
    ...card([l.dialogue?.length ? fold('dialogue', h('strong', {}, 'Dialogue'), null, () => dialogueView(l.dialogue!)) : null,
      // Avec un dialogue, les phrases feraient doublon : elles servent aux exercices.
      l.sentences.length && !l.dialogue?.length ? fold('phrases', h('strong', {}, 'Phrases'), String(l.sentences.length), () => l.sentences.map((s) => example(s.tokens.join(''), s.fr))) : null,
      ...(l.grammar.length ? [] : [...compare, ...scales]), ...(l.see ?? []).map((p) => goTo(`#${p}`, h('strong', {}, SEE[p])))]),
  ];
  const rules = (): Child[] => card([...l.grammar.map((g) => fold(`regle-${g.id}`, twoLines(g.title), null, () => [built(g), ...grammarBody(g, true)], g.id === rule)), ...compare, ...scales]);
  /** Des mots, et de quoi les écouter à la suite. */
  const listed = (list: Entry<VocabItem>[]): HTMLElement[] => { const all = list.map((e) => entryView(e)); return [sayAll('Écouter ces mots', () => list.map((e, i) => ({ el: all[i]!, jp: taught(e.item) }))), ...all]; };
  const words = (): Child[] => {
    const drawn = l.vocab.filter((v) => v.scene && !v.adj && !v.group);
    const themes = new Map<string, Entry<VocabItem>[]>();
    for (const w of mine(lib.vocab)) { const t = w.item.theme ?? ''; themes.set(t, [...(themes.get(t) ?? []), w]); }
    const plain = themes.get('');
    return [...card([
      ...[...themes].filter(([name]) => name).map(([name, list]) => fold(`mots-${name}`, h('strong', {}, mixed(name)), String(list.length), () => listed(list))),
      counters.length ? fold('classificateurs', h('strong', {}, 'Classificateurs'), String(counters.length), () => counters.map((e) => entryView(e))) : null,
      drawn.length ? fold('images', h('strong', {}, 'En images'), null, () => [h('div', { class: 'gallery' }, ...drawn.map((v) => h('figure', {}, sceneView(v.scene!), h('figcaption', {}, jp(v.phrase ?? taught(v)), h('small', {}, v.fr)))))]) : null,
      adjectives.length ? goTo(`#adjectifs/${ref.key}`, h('strong', {}, 'Les adjectifs en dessins'), String(adjectives.length)) : null,
      l.clock ? goTo('#heure', h('strong', {}, 'Ouvrir l’horloge')) : null,
      l.vocab.some((v) => v.part) ? goTo('#corps', h('strong', {}, 'Le corps en 3D')) : null,
      l.kana ? goTo('#kana', h('strong', {}, 'Tableaux de kana')) : null,
    ]), plain ? h('div', { class: 'card results' }, ...listed(plain)) : null];
  };
  const parts: Record<Section, () => Child[]> = { essentiel: essential, grammaire: rules, mots: words, kanji: () => [kanjiGrid(kanji)] };
  const all = sectionsOf(lib, ref), first = all.find((s) => s === asked) ?? 'essentiel';
  let here = first;
  /** Vrai juste après « C'est lu » : la fleur se pose alors sous les yeux. */
  let sealing = false;
  const body = h('div', { class: 'section lesson-body' }), foot = h('div', { class: 'section lesson-foot', 'aria-live': 'polite' });
  const seal = h('span', { class: 'seal' }), marks = new Map(all.map((s) => [s, h('span', { class: 'seen' })]));
  const tabs = segments('Partie de la leçon', all.map((s) => NAMES[s]), NAMES[first], (n) => { show(all.find((s) => NAMES[s] === n)!); page.scrollTop = 0; }, (n) => marks.get(all.find((s) => NAMES[s] === n)!));
  const go = (s: Section): void => { (tabs.children[all.indexOf(s)] as HTMLElement).click(); };
  const practice = (cls: string): Child => (l.vocab.length > 3 || l.sentences.length || l.quiz?.length ? h('a', { class: cls, href: `#exercices/${ref.key}` }, 'S’exercer sur cette leçon') : null);

  /** Où en est la lecture : un trait sous chaque partie lue, le bouton du bas, et la fleur quand tout est lu. */
  const refresh = (): void => {
    const r = readingOf(lib, store.save, ref), read = r.done.includes(here), next = nextSection(r, here);
    for (const [s, el] of marks) { const on = r.done.includes(s); el.classList.toggle('on', on); el.replaceChildren(on ? h('span', { class: 'sr' }, ' : lu') : ''); }
    seal.classList.toggle('fresh', sealing);
    if (r.finished !== !!seal.firstChild) seal.replaceChildren(...(r.finished ? [stamp(), h('span', { class: 'sr' }, 'Leçon lue')] : []));
    const tick = async (done: boolean): Promise<void> => { await store.read(ref.key, here, done); sealing = done; if (done && next) go(next); else refresh(); };
    foot.replaceChildren(...[
      r.finished ? practice('btn primary') : read ? button('btn primary', () => go(next!), `Passer ${TO[next!]}`) : button('btn primary', () => { void tick(true); }, next ? `C’est lu, passer ${TO[next]}` : 'C’est lu'),
      !r.finished && here === 'essentiel' ? practice('btn') : null,
      read ? h('p', { class: 'read-note' }, r.finished ? `Leçon lue le ${dayName(new Date(r.at!))}` : 'Partie lue', button('close', () => { void tick(false); }, 'Marquer comme non lu')) : null,
    ].filter((x): x is HTMLElement => !!x));
  };
  const show = (s: Section): void => {
    here = s;
    // L'adresse suit la partie ouverte, sans remplir l'historique : « retour » quitte la leçon.
    if (s !== first || asked) history.replaceState(null, '', `#cours/${ref.key}/${s}`);
    body.replaceChildren(...parts[s]().filter((x): x is Node | string => !!x));
    refresh();
  };
  const page = h('main', { class: 'page' },
    h('header', { class: 'lesson-head' }, h('span', { class: 'sealed' }, jp(emblem(l), `emblem tint-${lib.lessons.indexOf(ref) % 4}`), seal), h('div', {}, h('small', {}, lessonName(l)), h('h1', {}, mixed(l.title)))),
    all.length > 1 ? tabs : null, body, foot);
  show(first);
  return { el: page, focus: l.grammar.some((g) => g.id === rule) ? body.querySelector<HTMLElement>(`[data-fold="regle-${rule}"]`) : null };
}

/** Un but : ce que l'on sait dire, la phrase modèle avec le mot important surligné, sa traduction. */
function goalView(g: GoalItem, key: string): HTMLElement {
  const inside = [h('strong', {}, h('span', {}, mixed(g.say))), g.jp ? marked(g.jp, g.key) : null, g.fr ? h('span', { class: 'fr' }, g.fr) : null,
    g.rows ? h('span', { class: 'compare' }, ...g.rows.flatMap((r) => [h('small', {}, mixed(r.label)),
      h('span', {}, jp(r.jp), r.stem ? h('i', { role: 'img', 'aria-label': 'devient' }, '→') : null, r.stem ? jp(r.stem, 'stem') : null, r.end ? jp(r.end, 'ending') : null)])) : null];
  return h('li', {}, g.rule ? h('a', { href: `#cours/${key}/grammaire/${g.rule}` }, ...inside) : h('div', {}, ...inside));
}

const card = (items: Child[]): HTMLElement[] => (items.some(Boolean) ? [rows(...items)] : []);

function dialogueView(lines: Line[]): Node[] {
  const who = [...new Set(lines.map((l) => l.who))];
  const said = lines.map((l, i) => {
    // Chaque personnage a sa hauteur de voix.
    const n = who.indexOf(l.who), pitch = [1.15, 0.8, 1.35, 0.65][n % 4]!;
    return { jp: l.jp, pitch, el: h('div', { class: `bubble tint-${[0, 2, 1, 3][n % 4]} ${n % 2 ? 'right' : ''}`.trim() }, lines[i - 1]?.who !== l.who && h('small', {}, jp(l.who)), jp(l.jp, 'say'),
      h('span', { class: 'fr' }, l.fr), sayButton(l.jp, { pitch })) };
  });
  const box = h('div', { class: 'dialogue' }, ...said.flatMap((s, i) => [lines[i]!.title ? h('h3', {}, mixed(lines[i]!.title!)) : '', s.el]));
  const toggle = button('btn', () => {
    const hidden = box.classList.toggle('no-french');
    toggle.textContent = hidden ? 'Afficher le français' : 'Cacher le français';
  }, 'Cacher le français');
  return [sayAll('Écouter le dialogue', () => said), box, toggle];
}

const tableView = (t: Table): Child[] => [t.intro ? h('p', {}, mixed(t.intro)) : null,
  h('table', { class: t.head.length === 2 ? 'two' : '' }, h('thead', {}, h('tr', {}, ...t.head.map((c) => h('th', { scope: 'col' }, mixed(c))))),
    h('tbody', {}, ...t.rows.map((r) => h('tr', {}, ...r.map((c) => h('td', {}, c.jp ? jp(c.jp) : null, c.fr ? h('small', {}, mixed(c.fr)) : null))))))];
