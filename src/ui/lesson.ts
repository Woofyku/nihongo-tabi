import { isWordList } from '../domain/known';
import { garmentNamed } from '../domain/clothes';
import type { AppStore } from '../storage/store';
import { emblem, lessonName, taught, toneOf, type Entry, type LessonRef } from '../domain/library';
import { verbInExamples } from '../domain/verbs';
import { conjugate } from '../domain/conjugation';
import type { GoalItem, GrammarItem, LessonData, VocabItem } from '../domain/pack';
import { pointsOf, signOf, type Point } from '../domain/plan';
import { nameOf, pathOf, readingOf, stepOf, stepsOf, type Step } from '../domain/reading';
import { toKana } from '../domain/japanese';
import { assembled, button, dayName, fold, goTo, h, jp, marked, mixed, ribbon, rows, svg, tiles, twoLines, type Child, type Screen } from './dom';
import { demoSlot, entryView, example, grammarBody } from './entry';
import { kanjiGrid } from './kanji';
import { also } from './reference';
import { garmentPhoto } from './photo';
import { sceneView } from './scene';
import { scaleView } from './scales';
import { stamp } from './stamp';
import { sayAll, sayButton } from './voice';

const SEE = { formes: 'Formes', calendrier: 'Calendrier', fetes: 'Fêtes', habits: 'Les habits', heure: 'L’heure', kana: 'Kana' } as const;
type Line = NonNullable<LessonData['dialogue']>[number];
type Table = NonNullable<LessonData['tables']>[number];
/** Dessins visibles sur une ligne de mots fermée, et mots cités sinon. */
const STRIP = 4, FIRST = 3;
const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const several = (n: number, one: string, more = `${one}s`): string => (n > 1 ? more : one);

/** `fresh` : la leçon qui vient d'être finie, la fleur se pose alors sous les yeux. `opened` : celle dont on vient de toucher une tuile. */
let fresh = '', opened = '';
/** Remplace la page par une autre étape : le retour du téléphone mène toujours au plan, sans repasser par chacune. */
function swap(to: string): void {
  const oldURL = location.href;
  history.replaceState(history.state, '', to);
  dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: location.href }));
}

/**
 * `#cours/<lot>/<leçon>` : le plan, une tuile par point, puis le dialogue, les mots, les kanji et les tableaux.
 * `/grammaire/<point>`, `/dialogue`, `/mots`, `/kanji`, `/tableaux` : une page chacun, qui se lisent à la suite.
 */
export function lessonScreen(store: AppStore, ref: LessonRef, asked: string, id = ''): Screen {
  const l = ref.lesson, lib = store.library, home = `#cours/${ref.key}`;
  const points = pointsOf(l), steps = stepsOf(lib, ref), kanji = lib.kanjiOf(ref), tables = (l.tables?.length ?? 0) + (l.scales?.length ?? 0);
  const mine = <T,>(all: Entry<T>[]): Entry<T>[] => all.filter((e) => e.lesson === ref);
  const vocab = mine(lib.vocab), counters = mine(lib.counters);
  const href = (step: Step): string => `${home}/${pathOf(step)}`;
  const page = (...content: Child[]): HTMLElement => h('main', { class: l.sheets ? 'page aided' : 'page' }, ...content); // un chapitre de kanji enseigne leurs lectures
  const head = (small: Child, title: Child, side: Child): HTMLElement => h('header', { class: 'lesson-head' }, h('div', {}, h('small', {}, small), h('h1', {}, title)), side);

  /** Précédent, puis « Compris » qui coche et passe à la suite. */
  const foot = (step: Step): Child[] => {
    const at = steps.indexOf(step), before = steps[at - 1], next = steps[at + 1], read = readingOf(lib, store.save, ref).done.includes(step);
    const go = (to: string): void => {
      if (to === home && (history.state as { plan?: true } | null)?.plan) { history.back(); return; } // ouvert depuis le plan : on y revient, sans l'ajouter à l'historique
      swap(to);
      document.querySelector('#view main')!.scrollTop = 0;
    };
    const done = async (): Promise<void> => {
      if (!read) { await store.read(ref, [step], true); if (readingOf(lib, store.save, ref).finished) fresh = ref.key; }
      go(next && !fresh ? href(next) : home);
    };
    return [read ? h('p', { class: 'read-note' }, 'Lu', button('close', () => { void store.read(ref, [step], false).then(() => go(home)); }, 'Marquer comme non lu')) : null,
      h('div', { class: 'step-foot' }, before ? button('btn', () => go(href(before)), 'Précédent') : null,
        button('btn primary', () => { void done(); }, !next ? (read ? 'Revenir à la leçon' : 'C’est lu') : read ? capital(nameOf(l, steps, next)) : `Compris, ${nameOf(l, steps, next)}`))];
  };

  /** Le verbe de l'exemple, pour que le bloc et la phrase se répondent ; sinon le premier verbe de la leçon. */
  const built = (g: GrammarItem): HTMLElement | null => {
    const first = vocab.find((e) => e.item.group)?.item, all = [...lib.verbs(), ...(first?.group ? [{ jp: first.jp, group: first.group }] : [])];
    const v = g.form && verbInExamples(all, g.form, g.examples.map((x) => x.jp));
    if (!v) return null;
    const c = conjugate(v, g.form!);
    return assembled(c.stem, c.ending);
  };
  const pointPage = (p: Point): HTMLElement => {
    // Le verbe d'un vêtement se retient sur le corps : il passe avant les lignes de texte, qui deviennent un rappel en images.
    const n = points.indexOf(p) + 1, { goal, rule: whole } = p, first = whole?.demo === 'habits' ? demoSlot(whole.demo) : null, rule = first ? { ...whole!, demo: undefined } : whole;
    return page(h('header', { class: 'step-head' }, h('div', {}, h('h1', {}, goal ? mixed(goal.say) : twoLines(rule!.title)), h('small', {}, `${n} sur ${points.length}`)),
      h('div', { class: 'trail', 'aria-hidden': 'true' }, ...points.map((_, i) => h('i', { class: i < n && 'on' })))),
    first, goal ? goalView(goal) : null,
    rule ? h('section', { class: 'section rule-page' }, goal ? h('h2', {}, twoLines(rule.title)) : null, built(rule), ...grammarBody(rule, { page: true, said: goal?.jp })) : null, ...foot(stepOf(p)));
  };

  /** Des mots, et de quoi les écouter à la suite. */
  const listed = (list: Entry<VocabItem>[]): HTMLElement[] => { const all = list.map((e) => entryView(e, store)); return [sayAll('Écouter ces mots', () => list.map((e, i) => ({ el: all[i]!, jp: taught(e.item) }))), ...all]; };
  /** Un thème par ligne : son nom, ses premiers mots ou ses premiers dessins, et combien il en a. */
  const words = (): Child[] => {
    const drawn = l.vocab.filter((v) => v.scene && !v.adj && !v.group), adjectives = mine(lib.adjectives());
    const themes = new Map<string, Entry<VocabItem>[]>();
    for (const w of vocab) { const t = w.item.theme ?? ''; themes.set(t, [...(themes.get(t) ?? []), w]); }
    const plain = themes.get('');
    const themed = ([name, list]: [string, Entry<VocabItem>[]]): HTMLElement => {
      const seen = list.filter((e) => e.item.scene).slice(0, STRIP);
      return fold(`mots-${name}`, h('span', { class: 'themed' }, h('strong', {}, mixed(name)), seen.length === STRIP ? h('span', { class: 'strip aided', 'aria-hidden': 'true' }, ...seen.map((e) => h('span', {}, sceneView(e.item.scene!), jp(taught(e.item)))))
        : h('span', { class: 'first aided', 'aria-hidden': 'true' }, jp(list.slice(0, FIRST).map((e) => taught(e.item)).join('、')))), String(list.length), () => listed(list));
    };
    const lines = [...[...themes].filter(([name]) => name).map(themed),
      counters.length ? fold('classificateurs', h('strong', {}, 'Classificateurs'), String(counters.length), () => counters.map((e) => entryView(e, store))) : null,
      drawn.length ? fold('images', h('strong', {}, 'En images'), null, () => [h('div', { class: 'gallery' }, ...drawn.map((v) => h('figure', {}, sceneView(v.scene!), h('figcaption', {}, jp(v.phrase ?? taught(v), v.phrase ? '' : 'aided'), h('small', {}, v.fr)))))]) : null,
      adjectives.length ? goTo(`#adjectifs/${ref.key}`, h('strong', {}, 'Les adjectifs en dessins'), String(adjectives.length)) : null,
      l.vocab.some((v) => v.part) ? goTo('#corps', h('strong', {}, 'Le corps en 3D')) : null];
    return [lines.some(Boolean) ? rows(...lines) : null, plain ? h('div', { class: 'card results' }, ...listed(plain)) : null];
  };
  const board = (): Child[] => {
    const one = tables === 1;
    return [rows(...(l.tables ?? []).map((t) => fold(`tableau-${t.title}`, h('strong', {}, mixed(t.title)), null, () => tableView(t), one)), ...(l.scales ?? []).map((s) => fold(`nuance-${s.id}`, h('strong', {}, mixed(s.title)), null, () => [scaleView(s)], one)))];
  };

  const lines = l.dialogue ?? [], day = lines.length > 0 && lines.every((x) => isHour(x.who)), talks = lines.filter((x, i) => !i || x.title).length;
  /** Les pages qui suivent les points : nombre et nom sur la tuile, titre, contenu. */
  const parts: Record<string, { count: number; name: string; title: string; content: () => Child[] } | false> = {
    dialogue: lines.length ? { count: talks, name: day && talks < 2 ? 'journée' : several(talks, 'dialogue'), title: day && talks < 2 ? 'Une journée, heure par heure' : several(talks, 'Le dialogue', 'Les dialogues'), content: () => [...dialogueView(lines), l.sentences.length ? rows(fold('phrases', h('strong', {}, 'Les phrases de la leçon'), String(l.sentences.length), () => l.sentences.map((s) => example(s.tokens.join(''), s.fr)))) : null] }
      : steps.includes('dialogue') && { count: l.sentences.length, name: several(l.sentences.length, 'phrase'), title: 'Les phrases', content: () => [h('div', { class: 'card phrases' }, ...l.sentences.map((s) => example(s.tokens.join(''), s.fr)))] },
    mots: steps.includes('mots') && { count: vocab.length + counters.length, name: several(vocab.length + counters.length, 'mot'), title: 'Les mots', content: words },
    kanji: steps.includes('kanji') && { count: kanji.length, name: 'kanji', title: 'Les kanji', content: () => [kanjiGrid(kanji)] },
    tableaux: tables > 0 && { count: tables, name: several(tables, 'tableau', 'tableaux'), title: several(tables, 'Le tableau', 'Les tableaux'), content: board },
  };

  const plan = (): HTMLElement => {
    const r = readingOf(lib, store.save, ref), sealing = fresh === ref.key, open = (): void => { opened = home; }; fresh = opened = '';
    const tile = (p: Point): HTMLElement => {
      const step = stepOf(p), read = r.done.includes(step), sign = signOf(p), [name, ...meaning] = p.rule?.title.split(' : ') ?? [''];
      return h('li', {}, h('a', { href: href(step), class: step === r.next && 'now', click: open }, h('span', { class: 'sr' }, `Point ${steps.indexOf(step) + 1}${read ? ', lu' : ''} : `), mark(read, String(steps.indexOf(step) + 1)), sign ? jp(sign, 'key') : null,
        h('small', {}, mixed(p.goal?.say ?? capital(meaning.join(' : ') || name!))), step === r.next ? ribbon() : null));
    };
    const aims = points.filter((p) => p.goal), rest = points.filter((p) => !p.goal), read = points.filter((p) => r.done.includes(stepOf(p))).length;
    const section = (title: string, list: Point[], side?: string): Child => (list.length ? h('section', { class: 'section' }, h('div', { class: 'plan-title' }, h('h2', {}, title), side ? h('small', {}, side) : null), h('ul', { class: 'plan' }, ...list.map(tile))) : null);
    const progress = `${read ? `${read} ${several(read, 'point lu', 'points lus')} sur ` : ''}${points.length}${read ? '' : ` ${several(points.length, 'point')}`}`;
    const more = [...(l.see ?? []), ...(l.clock ? ['heure' as const] : []), ...(l.kana ? ['kana' as const] : [])];
    const practice = l.vocab.length > 3 || l.sentences.length || l.quiz?.length;
    const all = (done: boolean): void => { void store.read(ref, steps, done).then(() => { if (done) fresh = ref.key; el.replaceWith(plan()); }); };
    const el = page(head(lessonName(l), mixed(l.title), h('span', { class: 'sealed' }, jp(emblem(l), 'emblem'), h('span', { class: sealing ? 'seal fresh' : 'seal' }, ...(r.finished ? [stamp(), h('span', { class: 'sr' }, 'Leçon lue')] : [])))),
      l.goals?.length ? null : h('p', {}, mixed(l.summary)),
      section('Tu sauras', aims, progress), section(aims.length ? 'Autres règles' : 'Les règles', rest, aims.length ? undefined : progress),
      h('ul', { class: 'counts' }, ...Object.entries(parts).flatMap(([to, p]) => (p ? [h('li', {}, h('a', { href: `${home}/${to}`, class: to === r.next && 'now', click: open }, r.done.includes(to) ? mark(true, '') : null, h('b', {}, String(p.count)), h('small', {}, p.name), r.done.includes(to) ? h('span', { class: 'sr' }, ', lu') : null, to === r.next ? ribbon() : null))] : []))),
      practice ? h('a', { class: 'btn primary', href: `#exercices/${ref.key}` }, 'S’exercer sur cette leçon') : null,
      l.points.length ? h('section', { class: 'section' }, h('h2', {}, 'Bon à savoir'), h('ul', { class: 'points card' }, ...l.points.map((p) => h('li', {}, mixed(p))))) : null,
      more.length ? h('section', { class: 'section' }, h('h2', {}, 'À voir dans Repères'), tiles(...more.map((p) => also(p, h('strong', {}, SEE[p]))))) : null,
      r.finished ? h('p', { class: 'read-note' }, `Leçon lue le ${dayName(new Date(r.at!))}`, button('close', () => all(false), 'Marquer comme non lue')) : steps.length ? button('btn quiet', () => all(true), 'Tout marquer comme lu') : null);
    if (sealing) setTimeout(() => { el.scrollTop = 0; });
    return el;
  };

  const tone = toneOf(lib, ref), back: [string, Child] = [home, lessonName(l) || mixed(l.title)];
  const point = asked === 'grammaire' ? points.find((p) => p.id === id) : undefined, part = Object.hasOwn(parts, asked) ? parts[asked] : false;
  if ((point || part) && opened === home) history.replaceState({ plan: true }, '');
  if (point) return { el: pointPage(point), tone, back };
  if (part) return { el: page(head(lessonName(l), part.title, h('span', { class: 'emblem total', 'aria-hidden': 'true' }, String(part.count))), ...part.content(), ...(steps.includes(asked) ? foot(asked) : [])), tone, back };
  return { el: plan(), tone };
}

/** Le numéro d'une tuile, ou une coche quand elle est lue. */
const mark = (read: boolean, n: string): HTMLElement => h('i', { class: read && 'read', 'aria-hidden': 'true' }, read ? svg('', '0 0 12 12', [['path', { d: 'M2.500 6.500l2.300 2.300 4.700-5.300' }]]) : n);

/** Ce que l'on sait dire : la phrase modèle, mot important surligné, et sa traduction ; ou quelques lignes à comparer. */
const goalView = (g: GoalItem): HTMLElement => h('section', { class: 'card goal' },
  g.jp ? h('div', { class: 'example' }, marked(g.jp, g.key), h('span', { class: 'fr' }, g.fr), sayButton(g.jp)) : null,
  g.rows ? h('div', { class: 'compare' }, ...g.rows.flatMap((r) => { const worn = garmentNamed(r.jp.split('を')[0]!); return [h('small', {}, worn ? garmentPhoto(worn) : null, mixed(r.label)),
    h('span', {}, jp(r.jp), r.stem ? h('i', { role: 'img', 'aria-label': 'devient' }, '→') : null, r.stem ? jp(r.stem, 'stem') : null, r.end ? jp(r.end, 'ending') : null)]; })) : null);

/** Une heure à la place du nom : c'est une journée racontée, pas un dialogue. */
const isHour = (who: string): boolean => /^\d+:\d+$/.test(who);
const speakers = (lines: Line[]): string[] => [...new Set(lines.map((l) => l.who))];
/** La pastille d'un personnage : sa première lettre, dans sa couleur. */
const face = (who: string, n: number): HTMLElement => h('span', { class: `face tone-${[0, 2, 1, 3][n % 4]}`, 'aria-hidden': 'true' }, jp(toKana(who)[0]!));
/** Un ou plusieurs dialogues : chacun a son titre, son bouton d'écoute et ses personnages. */
function dialogueView(lines: Line[]): Node[] {
  const talks = lines.reduce<Line[][]>((all, l, i) => { if (!i || l.title) all.push([l]); else all.at(-1)!.push(l); return all; }, []);
  const box = h('div', { class: 'talks' }, ...talks.map(talkView));
  const toggle = button('btn', () => {
    const hidden = box.classList.toggle('no-french');
    toggle.textContent = hidden ? 'Afficher le français' : 'Cacher le français';
  }, 'Cacher le français');
  return [box, toggle];
}
/** Comme un texte de théâtre : toutes les répliques sur la même marge, une couleur par personnage. */
function talkView(lines: Line[]): HTMLElement {
  const who = speakers(lines);
  const said = lines.map((l, i) => {
    // Chaque personnage a sa hauteur de voix.
    const n = who.indexOf(l.who), hour = isHour(l.who), pitch = hour ? 1 : [1.15, 0.8, 1.35, 0.65][n % 4]!, enter = !hour && (lines[i - 1]?.who !== l.who || !!l.title);
    return { jp: l.jp, pitch, el: h('div', { class: `reply${hour ? ' at' : enter ? ' enter' : ''}` }, hour ? h('span', { class: 'when' }, l.who) : enter ? face(l.who, n) : null, enter ? h('span', { class: `name-of tone-${[0, 2, 1, 3][n % 4]}` }, jp(l.who)) : null,
      jp(l.jp, 'say'), h('span', { class: 'fr' }, l.fr), sayButton(l.jp, { pitch })) };
  });
  const { title, extra } = lines[0]!;
  return h('section', { class: 'talk' }, title ? h('h2', {}, mixed(title)) : null, extra ? h('p', { class: 'hint' }, 'Écrit pour t’entraîner, il n’est pas du cours') : null,
    sayAll(lines.every((l) => isHour(l.who)) ? 'Écouter la journée' : 'Écouter le dialogue', () => said), h('div', { class: 'dialogue' }, ...said.map((s) => s.el)));
}

const tableView = (t: Table): Child[] => [t.intro ? h('p', {}, mixed(t.intro)) : null,
  h('table', { class: `${t.head.length === 2 ? 'two' : ''}${isWordList(t) ? ' aided' : ''}`.trim() }, h('thead', {}, h('tr', {}, ...t.head.map((c) => h('th', { scope: 'col' }, mixed(c))))),
    h('tbody', {}, ...t.rows.map((r) => h('tr', {}, ...r.map((c) => h('td', {}, c.jp ? jp(c.jp) : null, c.fr ? h('small', {}, mixed(c.fr)) : null))))))];
