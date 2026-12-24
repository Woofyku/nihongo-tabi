import type { AppStore } from '../storage/store';
import { emblem, seenForms, taught, type Entry, type LessonRef } from '../domain/library';
import { verbInExamples } from '../domain/verbs';
import { FORMS, conjugate, isException } from '../domain/conjugation';
import type { CounterItem, GrammarItem, KanjiItem, LessonData, VocabItem } from '../domain/pack';
import { toKana } from '../domain/japanese';
import { assembled, button, h, icon, jp, mixed, svg, type Child, type Screen } from './dom';
import { sceneView } from './scene';
import { scaleView } from './scales';
import { ADJ_FORM_IDS, adjective } from '../domain/adjectives';

type Line = NonNullable<LessonData['dialogue']>[number];
type Table = NonNullable<LessonData['tables']>[number];

const PAGE = 60;

/** `#cours` : liste et recherche. `#cours/<lot>/<leçon>` : la fiche. */
export function coursesScreen(store: AppStore): Screen {
  const lesson = store.library.lesson(location.hash.slice(1).split('/').slice(1).join('/'));
  return { el: lesson ? lessonSheet(store, lesson) : home(store) };
}

function home(store: AppStore): HTMLElement {
  const lib = store.library;
  const body = h('div', { class: 'section', 'aria-live': 'polite' });
  const input = h('input', { type: 'search', placeholder: 'boire, 飲む, のむ…', 'aria-label': 'Chercher dans mes cours', autocomplete: 'off', input: () => draw() });
  const odd = new Set(lib.verbs().filter(isException).map((v) => v.jp)).size;
  // Raccourcis vers les dernières formes étudiées.
  const forms = seenForms(lib).slice(-3);
  const shortcuts = lib.verbs().length ? forms.map((f) => h('a', { class: 'chip', href: `#verbes/${f}` }, h('span', {}, mixed(FORMS[f].label)))) : [];
  function draw(limit = PAGE): void {
    if (input.value.trim()) {
      const found = lib.search(input.value);
      body.replaceChildren(h('p', { class: 'hint' }, found.length ? `${found.length} résultat${found.length > 1 ? 's' : ''}` : 'Rien trouvé. Essaie en français, en kana ou en kanji.'),
        h('div', { class: 'card results' }, ...found.slice(0, limit).map((e) => entryView(e, true))));
      if (found.length > limit) body.append(button('btn', () => draw(limit + PAGE), 'Voir la suite'));
      return;
    }
    const due = store.due().length;
    // Les plus récentes d'abord : ce sont celles qu'on révise le plus.
    const lessons = lib.lessons.map((l, i) => tile(`#cours/${l.key}`, i, emblem(l.lesson), mixed(l.lesson.title), `${numbered(l.lesson)}${l.lesson.vocab.length} mots`)).reverse();
    const tools = [
      tile('#kana', 3, 'あ', 'Les kana', 'hiragana, katakana'),
      ...(lib.vocab.some((e) => e.item.part) ? [tile('#corps', 1, '体', 'Le corps', 'en 3D')] : []),
      ...(lib.lessons.some((l) => l.lesson.scales?.length) ? [tile('#nuances', 2, '少', 'Nuances', 'très, un peu, pas du tout')] : []),
      ...(lib.lessons.some((l) => l.lesson.clock) ? [tile('#heure', 0, '時', 'L’heure', 'une horloge à régler')] : []),
      ...(seenForms(lib).some((f) => FORMS[f].base === 'te') ? [tile('#verbes/forme-te', 2, 'て', mixed('Forme en て'), 'le tableau')] : []),
      ...(odd ? [tile('#verbes/groupes', 1, '外', 'Exceptions', `${odd} verbe${odd > 1 ? 's' : ''} à part`)] : lib.verbs().length ? [tile('#verbes/groupes', 0, '動', 'Mes verbes', 'les trois groupes')] : []),
    ];
    body.replaceChildren(
      ...(shortcuts.length ? [h('div', { class: 'chips center' }, ...shortcuts)] : []),
      ...(due ? [h('a', { class: 'today', href: '#cartes' }, h('span', {}, h('strong', {}, `${due} carte${due > 1 ? 's' : ''}`), ' pour aujourd’hui', h('span', { class: 'btn primary' }, 'Commencer')), teaBowl())] : []),
      h('section', { class: 'section' }, h('h2', {}, 'Repères'), h('ul', { class: 'tools' }, ...tools.map((t) => h('li', {}, t)))),
      lib.lessons.length ? h('section', { class: 'section' }, h('h2', {}, 'Mes cours'), h('ul', { class: 'lessons' }, ...lessons.map((t) => h('li', {}, t)))) : h('p', { class: 'hint' }, 'Aucune leçon. Importe un fichier depuis les réglages, en haut à droite.'));
  }
  draw();
  return h('main', { class: 'page' }, h('h1', { class: 'hello' }, 'Que veux-tu revoir ?'), h('label', { class: 'search' }, icon('search'), input), body);
}

const numbered = (l: LessonData): string => (l.order ? `Leçon ${l.order} · ` : '');

const tile = (href: string, i: number, sign: string, title: Child, detail: string): HTMLElement =>
  h('a', { href, class: `square tint-${i % 4}` }, jp(sign, 'emblem'), h('span', {}, h('strong', {}, title), h('small', {}, detail)));

const teaBowl = (): SVGSVGElement => svg('bowl', '0 0 118 112', [
  ['ellipse', { cx: '59', cy: '103', rx: '50', ry: '7', fill: '#b4caac' }],
  ['path', { d: 'M12 42h94c0 34-18 56-47 56S12 76 12 42z', fill: '#fdfdfb' }],
  ['path', { d: 'M59 98c29 0 47-22 47-56H88c0 30-12 50-29 56z', fill: '#e6e8e4' }],
  ['ellipse', { cx: '59', cy: '42', rx: '47', ry: '13', fill: '#e6e8e4' }],
  ['ellipse', { cx: '59', cy: '43', rx: '40', ry: '9.5', fill: '#8fb27c' }],
  ['path', { d: 'M46 22c-5-6 5-9 0-16M66 22c-5-6 5-9 0-16', stroke: '#fdfdfb', 'stroke-width': '3.5', 'stroke-linecap': 'round', fill: 'none' }],
]);

function lessonSheet(store: AppStore, ref: LessonRef): HTMLElement {
  const l = ref.lesson;
  const mine = <T,>(all: Entry<T>[]): Entry<T>[] => all.filter((e) => e.lesson === ref);
  const section = (title: string, ...content: Node[]): HTMLElement | null => (content.length ? h('section', { class: 'section' }, h('h2', {}, title), ...content) : null);
  const words = wordList(mine(store.library.vocab));
  const kanji = mine(store.library.kanji).map((e) => entryView(e));
  const counters = mine(store.library.counters).map((e) => entryView(e));
  const drawn = l.vocab.filter((v) => v.scene && !v.adj);
  const adjectives = mine(store.library.adjectives());
  const scales = l.scales ?? [];
  const verb = store.library.vocab.find((v) => v.lesson === ref && v.item.group)?.item;
  const example = (g: GrammarItem): HTMLElement | null => {
    if (!g.form) return null;
    // Le verbe de l'exemple, pour que le bloc et la phrase se répondent ; sinon le premier verbe de la leçon.
    const v = verbInExamples([...store.library.verbs(), ...(verb?.group ? [{ jp: verb.jp, group: verb.group }] : [])], g.form, g.examples.map((x) => x.jp));
    if (!v) return null;
    const c = conjugate(v, g.form);
    return assembled(c.stem, c.ending);
  };
  const parts = [
    section('À retenir', ...(l.points.length ? [h('ul', { class: 'points card' }, ...l.points.map((p) => h('li', {}, mixed(p))))] : [])),
    section('Grammaire', ...l.grammar.map((g) => h('article', { class: 'card' }, h('h3', {}, mixed(g.title)), example(g), ...grammarBody(g)))),
    section('Adjectifs', ...(adjectives.length ? [h('div', { class: 'card' }, h('div', { class: 'strip' }, ...adjectives.filter((e) => e.item.scene).slice(0, 4).map((e) => sceneView(e.item.scene!))),
      h('p', {}, 'Chaque adjectif a son dessin, son contraire et ses quatre formes.'), h('a', { class: 'btn', href: `#adjectifs/${ref.key}` }, `Voir les ${adjectives.length} adjectifs`))] : [])),
    section('Nuances', ...scales.map((s) => scaleView(s))),
    section('Dialogue', ...(l.dialogue?.length ? [dialogueView(l.dialogue)] : [])),
    section('À comparer', ...(l.tables ?? []).map(tableView)),
    section('En images', ...(drawn.length ? [h('div', { class: 'gallery' }, ...drawn.map((v) => h('figure', { class: 'card' }, sceneView(v.scene!), h('figcaption', {}, jp(v.phrase ?? taught(v)), h('small', {}, v.fr)))))] : [])),
    section('L’heure', ...(l.clock ? [h('div', { class: 'card' }, h('p', {}, 'Une horloge à régler, avec la lecture de chaque heure et de chaque minute.'), h('a', { class: 'btn', href: '#heure' }, 'Ouvrir l’horloge'))] : [])),
    section('Le corps', ...(l.vocab.some((v) => v.part) ? [h('div', { class: 'card' }, h('p', {}, 'Un personnage à faire tourner, avec le nom de chaque partie.'), h('a', { class: 'btn', href: '#corps' }, 'Ouvrir le corps en 3D'))] : [])),
    section('Classificateurs', ...(counters.length ? [h('div', { class: 'card results' }, ...counters)] : [])),
    section('Vocabulaire', ...words),
    section('Kanji', ...(kanji.length ? [h('div', { class: 'card results' }, ...kanji)] : [])),
    // Avec un dialogue, les phrases feraient doublon : elles servent aux exercices.
    section('Phrases', ...(l.sentences.length && !l.dialogue?.length ? [h('div', { class: 'card' }, ...l.sentences.map((s) => h('p', { class: 'example' }, jp(s.tokens.join('')), h('span', {}, s.fr))))] : [])),
  ];
  const shown = parts.filter((p) => p !== null);
  // Sommaire : la fiche peut être longue sur un téléphone.
  const summary = h('div', { class: 'chips', role: 'group', 'aria-label': 'Aller à' }, ...shown.map((p) => button('chip', () => p.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), p.querySelector('h2')!.textContent)));
  const index = store.library.lessons.indexOf(ref);
  return h('main', { class: 'page' }, h('a', { class: 'back-link', href: '#cours' }, icon('back'), 'Mes cours'),
    h('header', { class: 'lesson-head' }, jp(emblem(l), `emblem tint-${index % 4}`), h('div', {}, h('h1', {}, mixed(l.title)), h('p', { class: 'hint' }, `${numbered(l)}${l.vocab.length} mots · ${l.grammar.length} règles${l.kanji.length ? ` · ${l.kanji.length} kanji` : ''}`))),
    h('p', {}, mixed(l.summary)),
    l.vocab.length > 3 || l.sentences.length ? h('a', { class: 'btn primary', href: `#exercices/${ref.key}` }, 'S’exercer sur cette leçon') : null,
    l.kana ? h('a', { class: 'btn', href: '#kana' }, 'Voir les tableaux de kana') : null, summary, ...shown);
}

/** Mots rangés par thème, chaque thème repliable. Sans thème : une simple liste. */
function wordList(words: Entry<VocabItem>[]): HTMLElement[] {
  const themes = new Map<string, Entry<VocabItem>[]>();
  for (const w of words) { const t = w.item.theme ?? ''; themes.set(t, [...(themes.get(t) ?? []), w]); }
  return [...themes].map(([name, list]) => (name
    ? h('details', { class: 'card theme' }, h('summary', {}, h('h3', {}, mixed(name)), h('span', { class: 'hint' }, String(list.length))), ...list.map((e) => entryView(e)))
    : h('div', { class: 'card results' }, ...list.map((e) => entryView(e)))));
}

function dialogueView(lines: Line[]): HTMLElement {
  const who = [...new Set(lines.map((l) => l.who))];
  const box = h('div', { class: 'dialogue' }, ...lines.map((l, i) => {
    const n = who.indexOf(l.who);
    return h('div', { class: `bubble tint-${[0, 2, 1, 3][n % 4]} ${n % 2 ? 'right' : ''}`.trim() }, lines[i - 1]?.who !== l.who && h('small', {}, jp(l.who)), jp(l.jp, 'say'),
      h('span', { class: 'fr' }, l.fr));
  }));
  const toggle = button('btn', () => {
    const hidden = box.classList.toggle('no-french');
    toggle.textContent = hidden ? 'Afficher le français' : 'Cacher le français';
  }, 'Cacher le français');
  return h('div', { class: 'section' }, box, toggle);
}

const tableView = (t: Table): HTMLElement => h('article', { class: 'card' }, h('h3', {}, mixed(t.title)), t.intro ? h('p', {}, mixed(t.intro)) : null,
  h('table', { class: t.head.length === 2 ? 'two' : '' }, h('thead', {}, h('tr', {}, ...t.head.map((c) => h('th', { scope: 'col' }, mixed(c))))),
    h('tbody', {}, ...t.rows.map((r) => h('tr', {}, ...r.map((c) => h('td', {}, c.jp ? jp(c.jp) : null, c.fr ? h('small', {}, mixed(c.fr)) : null)))))));

const grammarBody = (g: GrammarItem): Node[] => [
  h('p', {}, mixed(g.summary)), ...g.examples.map((x) => h('p', { class: 'example' }, jp(x.jp), h('span', {}, x.fr))),
  ...(g.note ? [h('p', { class: 'note' }, mixed(g.note))] : []),
];

function entryView(e: Entry, origin = false): HTMLElement {
  const from = origin && h('p', {}, h('a', { class: 'link', href: `#cours/${e.lesson.key}` }, mixed(e.lesson.lesson.title)));
  const box = (cls: string, head: Node, fr: string | null, ...body: (Node | null | false)[]): HTMLElement =>
    h('details', { class: `entry ${cls}`, 'data-key': e.key }, h('summary', {}, h('span', { class: 'head' }, head), fr !== null && h('span', { class: 'fr' }, fr)), ...body, from);
  if (e.kind === 'grammar') { const g = e.item as GrammarItem; return box('grammar', mixed(g.title), null, ...grammarBody(g)); }
  if (e.kind === 'kanji') {
    const k = e.item as KanjiItem;
    const reads = (title: string, r: string[]): HTMLElement | null => (r.length ? h('p', {}, `${title} : `, jp(r.join('、'))) : null);
    return box('kanji', h('span', { class: 'sign' }, jp(k.char, 'big'), h('small', {}, jp([...k.kun, ...k.on].join('、')))), k.fr, reads('Lecture on', k.on), reads('Lecture kun', k.kun), k.note ? h('p', { class: 'note' }, mixed(k.note)) : null,
      ...(k.words ?? []).map((w) => h('p', { class: 'example' }, jp(w.jp), h('span', {}, w.fr))));
  }
  if (e.kind === 'counter') {
    const c = e.item as CounterItem;
    return box('counter', jp(c.jp), c.fr, h('p', {}, jp(c.forms.map((f) => f.jp).slice(0, 3).join('、')), '…'), h('p', {}, h('a', { class: 'link', href: `#compter/${e.key.slice('counter:'.length)}` }, 'Voir le tableau')));
  }
  const v = e.item as VocabItem;
  const shown = taught(v);
  const reading = toKana(shown);
  const head = h('span', {}, jp(shown));
  // Le dessin n'est fabriqué qu'à l'ouverture : une leçon peut en compter une cinquantaine.
  const picture = h('div');
  const entry = box('vocab', head, v.fr, h('p', { class: 'hint' }, 'Lecture : ', jp(reading)), v.scene ? picture : null,
    v.adj ? h('p', { class: 'example' }, jp(ADJ_FORM_IDS.slice(0, 3).map((f) => adjective(v.jp, v.adj!, f).jp).join('、'))) : null, v.phrase ? h('p', { class: 'example' }, jp(v.phrase)) : null, v.group && isException({ jp: v.jp, group: v.group }) ? h('p', { class: 'note' }, 'Une des exceptions : groupe 2. ', h('a', { class: 'link', href: '#verbes/groupes' }, 'Les voir toutes')) : null,
    v.polite ? h('p', { class: 'hint' }, 'Dans le dictionnaire : ', jp(v.jp)) : null, v.note ? h('p', { class: 'note' }, mixed(v.note)) : null,
    v.group ? h('p', {}, h('a', { class: 'link', href: `#verbes/${e.key.slice('vocab:'.length)}` }, 'Voir ses formes')) : null,
    v.adj ? h('p', {}, h('a', { class: 'link', href: `#adjectifs/${e.key.slice('vocab:'.length)}` }, 'Voir ses formes')) : null, v.part ? h('p', {}, h('a', { class: 'link', href: '#corps' }, 'Voir sur le corps')) : null);
  if (v.scene) entry.addEventListener('toggle', () => picture.replaceChildren(sceneView(v.scene!)), { once: true });
  return entry;
}
