import { isWordList } from '../domain/known';
import type { AppStore } from '../storage/store';
import { emblem, lessonName, toneOf, type Entry, type LessonRef } from '../domain/library';
import { verbInExamples } from '../domain/verbs';
import { conjugate } from '../domain/conjugation';
import type { GoalItem, GrammarItem, LessonData, PAGES, VocabItem } from '../domain/pack';
import type { Section } from '../domain/progress';
import { nextSection, readingOf, sectionsOf } from '../domain/reading';
import { toKana } from '../domain/japanese';
import { taught } from '../domain/library';
import { assembled, button, dayName, fold, goTo, h, jp, marked, mixed, segments, tiles, twoLines, type Child, type Screen } from './dom';
import { demoStill, entryView, example, grammarBody } from './entry';
import { kanjiGrid } from './kanji';
import { also } from './reference';
import { sceneView } from './scene';
import { scaleView } from './scales';
import { stamp } from './stamp';
import { sayAll, sayButton } from './voice';

const SEE: Record<(typeof PAGES)[number], string> = { formes: 'Formes', calendrier: 'Calendrier', fetes: 'Fêtes', habits: 'Les habits' };
type Line = NonNullable<LessonData['dialogue']>[number];
type Table = NonNullable<LessonData['tables']>[number];
/** Dessins visibles sur une tuile de mots fermée. */
const STRIP = 4;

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
    ...(l.goals?.length ? [h('h2', {}, 'Après cette leçon, tu sais'), h('ul', { class: 'goals' }, ...l.goals.map((g) => goalView(g, ref.key))), l.points.length ? h('h2', {}, 'Bon à savoir') : null] : [h('p', {}, mixed(l.summary))]),
    l.points.length ? h('ul', { class: 'points card' }, ...l.points.map((p) => h('li', {}, mixed(p)))) : null,
    ...grid([l.dialogue?.length ? talkFold(l.dialogue) : null,
      // Avec un dialogue, les phrases feraient doublon : elles servent aux exercices.
      l.sentences.length && !l.dialogue?.length ? fold('phrases', h('strong', {}, 'Phrases'), String(l.sentences.length), () => l.sentences.map((s) => example(s.tokens.join(''), s.fr))) : null,
      ...(l.grammar.length ? [] : [...compare, ...scales])]),
    ...(l.see?.length ? [h('h2', {}, 'À voir dans Repères'), tiles(...l.see.map((p) => also(p, h('strong', {}, SEE[p]))))] : []),
  ];
  /** Une tuile par règle. La première qui montre une animation en porte la scène. */
  const rules = (): Child[] => {
    const scenes = new Set<string>();
    return grid([...l.grammar.map((g) => {
      const scene = g.demo?.split('-')[0], shown = !!scene && !scenes.has(scene), box = fold(`regle-${g.id}`, shown ? h('span', { class: 'staged' }, demoStill(g.demo!), twoLines(g.title)) : twoLines(g.title), null, () => [built(g), ...grammarBody(g)], g.id === rule);
      if (shown) { box.classList.add('wide', scenes.size ? 'beside' : 'above'); scenes.add(scene); }
      return box;
    }), ...compare, ...scales]);
  };
  /** Des mots, et de quoi les écouter à la suite. */
  const listed = (list: Entry<VocabItem>[]): HTMLElement[] => { const all = list.map((e) => entryView(e)); return [sayAll('Écouter ces mots', () => list.map((e, i) => ({ el: all[i]!, jp: taught(e.item) }))), ...all]; };
  const words = (): Child[] => {
    const drawn = l.vocab.filter((v) => v.scene && !v.adj && !v.group);
    const themes = new Map<string, Entry<VocabItem>[]>();
    for (const w of mine(lib.vocab)) { const t = w.item.theme ?? ''; themes.set(t, [...(themes.get(t) ?? []), w]); }
    const plain = themes.get('');
    /** Un thème : ses premiers mots, ou ses premiers dessins quand il en a assez pour remplir la ligne. */
    const themed = ([name, list]: [string, Entry<VocabItem>[]]): HTMLElement => {
      const seen = list.filter((e) => e.item.scene).slice(0, STRIP), full = seen.length === STRIP;
      const box = fold(`mots-${name}`, h('span', { class: 'themed' }, h('strong', {}, mixed(name)), full ? h('span', { class: 'strip aided', 'aria-hidden': 'true' }, ...seen.map((e) => h('span', {}, sceneView(e.item.scene!), jp(taught(e.item)))))
        : h('span', { class: 'first aided', 'aria-hidden': 'true' }, ...list.slice(0, 2).map((e) => jp(taught(e.item))))), String(list.length), () => listed(list));
      if (full) box.classList.add('wide');
      return box;
    };
    return [...grid([
      ...[...themes].filter(([name]) => name).map(themed),
      counters.length ? fold('classificateurs', h('strong', {}, 'Classificateurs'), String(counters.length), () => counters.map((e) => entryView(e))) : null,
      drawn.length ? fold('images', h('strong', {}, 'En images'), null, () => [h('div', { class: 'gallery' }, ...drawn.map((v) => h('figure', {}, sceneView(v.scene!), h('figcaption', {}, jp(v.phrase ?? taught(v), v.phrase ? '' : 'aided'), h('small', {}, v.fr)))))]) : null,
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
  // Les intercalaires du cahier : ils restent en haut quand la page défile.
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
  tabs.classList.add('dividers');
  const page = h('main', { class: l.sheets ? 'page aided' : 'page' }, // un chapitre de kanji enseigne leurs lectures
    h('header', { class: 'lesson-head' }, h('div', {}, h('small', {}, lessonName(l)), h('h1', {}, mixed(l.title))), h('span', { class: 'sealed' }, jp(emblem(l), 'emblem'), seal)),
    all.length > 1 ? tabs : null, body, foot);
  show(first);
  return { el: page, tone: toneOf(lib, ref), focus: l.grammar.some((g) => g.id === rule) ? body.querySelector<HTMLElement>(`[data-fold="regle-${rule}"]`) : null };
}

/** Un but : ce que l'on sait dire, la phrase modèle avec le mot important surligné, sa traduction. */
function goalView(g: GoalItem, key: string): HTMLElement {
  const inside = [h('strong', {}, h('span', {}, mixed(g.say))), g.jp ? marked(g.jp, g.key) : null, g.fr ? h('span', { class: 'fr' }, g.fr) : null,
    g.rows ? h('span', { class: 'compare' }, ...g.rows.flatMap((r) => [h('small', {}, mixed(r.label)),
      h('span', {}, jp(r.jp), r.stem ? h('i', { role: 'img', 'aria-label': 'devient' }, '→') : null, r.stem ? jp(r.stem, 'stem') : null, r.end ? jp(r.end, 'ending') : null)])) : null];
  return h('li', {}, g.rule ? h('a', { href: `#cours/${key}/grammaire/${g.rule}` }, ...inside) : h('div', {}, ...inside));
}

const grid = (items: Child[]): HTMLElement[] => (items.some(Boolean) ? [tiles(...items)] : []);

/** Une heure à la place du nom : c'est une journée racontée, pas un dialogue. */
const isHour = (who: string): boolean => /^\d+:\d+$/.test(who);
const speakers = (lines: Line[]): string[] => [...new Set(lines.map((l) => l.who))];
/** La pastille d'un personnage : sa première lettre, dans sa couleur. */
const face = (who: string, n: number): HTMLElement => h('span', { class: `face tone-${[0, 2, 1, 3][n % 4]}`, 'aria-hidden': 'true' }, jp(toKana(who)[0]!));
/** La tuile du dialogue : qui parle, et de quoi. */
function talkFold(lines: Line[]): HTMLElement {
  const day = lines.every((l) => isHour(l.who)), titles = lines.flatMap((l) => l.title ?? []);
  const box = fold('dialogue', h('span', { class: 'cast' }, h('span', { class: 'two-lines' }, h('strong', {}, day ? 'Une journée, heure par heure' : 'Dialogue'), h('small', {}, day ? `De ${lines[0]!.who} à ${lines.at(-1)!.who}` : mixed(titles.length ? titles.join(', puis ') : speakers(lines).join('、')))),
    day ? null : h('span', { class: 'faces' }, ...speakers(lines).map(face))), null, () => dialogueView(lines, day ? 'Écouter la journée' : 'Écouter le dialogue'));
  box.classList.add('wide', 'talk');
  return box;
}

/** Comme un texte de théâtre : toutes les répliques sur la même marge, une couleur par personnage. */
function dialogueView(lines: Line[], listen: string): Node[] {
  const who = speakers(lines);
  const said = lines.map((l, i) => {
    // Chaque personnage a sa hauteur de voix.
    const n = who.indexOf(l.who), hour = isHour(l.who), pitch = hour ? 1 : [1.15, 0.8, 1.35, 0.65][n % 4]!, enter = !hour && (lines[i - 1]?.who !== l.who || !!l.title);
    return { jp: l.jp, pitch, el: h('div', { class: `reply${hour ? ' at' : enter ? ' enter' : ''}` }, hour ? h('span', { class: 'when' }, l.who) : enter ? face(l.who, n) : null, enter ? h('span', { class: `name-of tone-${[0, 2, 1, 3][n % 4]}` }, jp(l.who)) : null,
      jp(l.jp, 'say'), h('span', { class: 'fr' }, l.fr), sayButton(l.jp, { pitch })) };
  });
  const box = h('div', { class: 'dialogue' }, ...said.flatMap((s, i) => [lines[i]!.title ? h('h3', {}, mixed(lines[i]!.title!)) : '', s.el]));
  const toggle = button('btn', () => {
    const hidden = box.classList.toggle('no-french');
    toggle.textContent = hidden ? 'Afficher le français' : 'Cacher le français';
  }, 'Cacher le français');
  return [sayAll(listen, () => said), box, toggle];
}

const tableView = (t: Table): Child[] => [t.intro ? h('p', {}, mixed(t.intro)) : null,
  h('table', { class: `${t.head.length === 2 ? 'two' : ''}${isWordList(t) ? ' aided' : ''}`.trim() }, h('thead', {}, h('tr', {}, ...t.head.map((c) => h('th', { scope: 'col' }, mixed(c))))),
    h('tbody', {}, ...t.rows.map((r) => h('tr', {}, ...r.map((c) => h('td', {}, c.jp ? jp(c.jp) : null, c.fr ? h('small', {}, mixed(c.fr)) : null))))))];
