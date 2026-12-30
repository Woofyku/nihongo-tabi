import { lessonName, taught, type Entry, type Library } from '../domain/library';
import { FORMS, isException, type FormId } from '../domain/conjugation';
import type { CounterItem, DemoId, GrammarItem, KanjiItem, VocabItem } from '../domain/pack';
import { toKana, toSurface } from '../domain/japanese';
import { adjective } from '../domain/adjectives';
import { garmentNamed } from '../domain/clothes';
import { button, h, icon, jp, mixed, remember, toast, twoLines, type Child } from './dom';
import { isKept, written } from '../domain/glossary';
import type { AppStore } from '../storage/store';
import { garmentPhoto } from './photo';
import { sceneView } from './scene';
import { sayButton } from './voice';

export const example = (jpText: string, fr: string): HTMLElement => h('p', { class: 'example' }, jp(jpText), h('span', {}, fr), sayButton(jpText));

/** La page de Repères qui réunit les idées d'une forme : 〜て ください mène à て. */
const SHEETS: Record<string, [id: string, sign: string]> = { te: ['te', 'て'], ta: ['ta', 'た'], a: ['nai', 'ない'], dict: ['dictionnaire', 'la forme du dictionnaire'], i: ['masu', 'la base de ます'] };
const formLink = (f: FormId): Node => { const [id, sign] = f === 'teimasu' ? ['te-imasu', 'て います'] : f === 'teiru' ? ['nom', 'un verbe devant un nom'] : SHEETS[FORMS[f].base]!; return h('p', {}, h('a', { class: 'link', href: `#formes/${id}` }, mixed(`Toutes les idées de ${sign}`))); };

/** L'animation de la règle se charge quand on ouvre la règle ; sa place est réservée d'avance. */
export function demoSlot(id: DemoId): HTMLElement {
  const slot = h('div', { class: 'demo-slot' });
  void import('./demos').then((m) => slot.replaceChildren(m.demoView(id)), () => { slot.hidden = true; });
  return slot;
}
/** Une animation placée dans un repère : elle s'y joue, et renvoie à la règle du cours quand il y en a une. */
export function demoPlace(lib: Library, id: DemoId): Child[] {
  const rule = lib.grammar.find((g) => g.item.demo?.split('-')[0] === id.split('-')[0]), name = rule && lessonName(rule.lesson.lesson);
  return [demoSlot(id), rule ? h('a', { class: 'link', href: `#cours/${rule.lesson.key}/grammaire/${rule.item.id}` }, name ? `Relire la règle, ${name.toLowerCase()}` : 'Relire la règle') : null];
}
/** La scène d'une animation, immobile : elle annonce ce que la tuile contient. */
export function demoStill(id: DemoId): HTMLElement {
  const slot = h('span', { class: 'still', 'aria-hidden': 'true' });
  void import('./demos').then((m) => slot.replaceChildren(m.demoScene(id)), () => { slot.hidden = true; });
  return slot;
}

/** L'animation se joue sur la page de la règle (`page`), où la phrase modèle, `said`, est déjà en tête. Ailleurs, `href` y mène. */
export function grammarBody(g: GrammarItem, { href = '', page = false, said }: { href?: string; page?: boolean; said?: string | undefined } = {}): Node[] {
  const plain = (s?: string): string | undefined => s?.replace(/\s/g, ''), examples = g.examples.filter((x) => plain(x.jp) !== plain(said));
  return [
  h('p', {}, mixed(g.summary)), ...(g.demo ? [href ? h('p', {}, h('a', { class: 'link', href }, 'Voir l’animation')) : demoSlot(g.demo)] : []), ...(page && examples.length ? [h('h2', {}, said ? 'D’autres phrases' : 'En phrases')] : []), ...examples.map((x) => example(x.jp, x.fr)), ...(g.note ? [h('p', { class: 'note' }, mixed(g.note))] : []), ...(g.form ? [formLink(g.form)] : []), ...(g.adj ? [h('p', {}, h('a', { class: 'link', href: '#adjectifs' }, 'Essayer sur tes adjectifs'))] : []),
  ];
}
/** « た.べる » s'affiche た(べる), comme sur les feuilles du cours. */
export const reading = (r: string): string => { const [a, b] = r.split('.'); return b ? `${a}(${b})` : a!; };

/** Le bouton + d'un mot : il entre dans « Mes mots », une coche le dit ; un second appui l'en retire. `round` : sans texte, au bout d'une ligne. L'événement `kept` le remet à jour. */
export function glossButton(store: AppStore, e: Entry<VocabItem>, round = false, changed: () => void = () => undefined): HTMLElement {
  const word = toSurface(written(e.item));
  const el = button(round ? 'plus' : 'btn plus', () => {
    void store.gloss(e, !isKept(store.library, store.save, e)).then(() => { show(); changed(); }, () => toast('Enregistrement impossible : espace insuffisant ?', true));
  });
  const show = (): void => {
    const kept = isKept(store.library, store.save, e);
    el.setAttribute('aria-pressed', String(kept));
    if (round) el.setAttribute('aria-label', `${word} dans mes mots`);
    el.replaceChildren(icon(kept ? 'check' : 'plus'), ...(round ? [] : [kept ? 'Dans mes mots' : 'Ajouter à mes mots']));
  };
  el.addEventListener('kept', show);
  show();
  return el;
}

/** Un mot, un kanji, une règle ou un classificateur, à déplier. `origin` ajoute le lien vers sa leçon. */
export function entryView(e: Entry, store: AppStore, origin = false): HTMLElement {
  const from = origin && h('p', {}, h('a', { class: 'link', href: e.lesson.key === 'moi/mots' ? '#glossaire/miens' : `#cours/${e.lesson.key}` }, mixed(e.lesson.lesson.title)));
  const box = (cls: string, head: Node, fr: string | null, ...body: (Node | null | false)[]): HTMLElement =>
    remember(h('details', { class: `entry ${cls}`, 'data-key': e.key }, h('summary', {}, h('span', { class: 'head' }, head), fr !== null && h('span', { class: 'fr' }, fr)), ...body, from), e.key, () => {
      // Le dessin n'est fabriqué qu'à l'ouverture : une leçon peut en compter une cinquantaine.
      if (scene) picture.append(sceneView(scene)); else if (dressed) picture.append(garmentPhoto(dressed));
    });
  const scene = e.kind === 'vocab' ? (e.item as VocabItem).scene : undefined, dressed = e.kind === 'vocab' ? garmentNamed((e.item as VocabItem).jp) : undefined, picture = h('div');
  const more = (href: string, text: string): HTMLElement => h('p', {}, h('a', { class: 'link', href }, text));
  const path = e.key.slice(e.kind.length + 1);
  if (e.kind === 'grammar') { const g = e.item as GrammarItem; return box('grammar', twoLines(g.title), null, ...grammarBody(g, { href: `#cours/${e.lesson.key}/grammaire/${g.id}` })); }
  if (e.kind === 'kanji') {
    const k = e.item as KanjiItem;
    return box('kanji aided', h('span', { class: 'sign' }, jp(k.char, 'big')), k.fr, h('p', { class: 'readings' }, jp([...k.on, ...k.kun].map(reading).join('、'))),
      ...(k.words ?? []).slice(0, 2).map((w) => example(w.jp, w.fr)), more(`#kanji/${path}`, 'Voir la fiche'));
  }
  if (e.kind === 'counter') {
    const c = e.item as CounterItem;
    return box('counter aided', jp(c.jp), c.fr, h('p', {}, jp(c.forms.map((f) => f.jp).slice(0, 3).join('、')), '…'), more(`#compter/${path}`, 'Voir le tableau'));
  }
  const v = e.item as VocabItem;
  const shown = taught(v), kana = toKana(shown);
  return box('vocab', h('span', { class: 'aided' }, jp(shown)), v.fr, v.scene || dressed ? picture : null, h('div', { class: 'hear' }, sayButton(shown, { name: 'Écouter' }), kana !== shown ? h('p', { class: 'hint' }, 'Lecture : ', jp(kana)) : null),
    v.adj ? h('p', { class: 'example aided' }, jp((['desu', 'kunai', 'nom'] as const).map((f) => adjective(v.jp, v.adj!, f).jp).join('、'))) : null, v.phrase ? h('p', { class: 'example' }, jp(v.phrase)) : null, v.group && isException({ jp: v.jp, group: v.group }) ? h('p', { class: 'note' }, 'Une des exceptions : groupe 2. ', h('a', { class: 'link', href: '#verbes/groupes' }, 'Les voir toutes')) : null,
    v.polite ? h('p', { class: 'hint' }, 'Dans le dictionnaire : ', jp(v.jp, 'aided')) : null, v.note ? h('p', { class: 'note' }, mixed(v.note)) : null,
    v.group ? more(`#verbes/${path}`, 'Voir ses formes') : null, v.adj ? more(`#adjectifs/${path}`, 'Voir ses formes') : null, v.part ? more('#corps', 'Voir sur le corps') : null, e.lesson !== store.library.own && glossButton(store, e as Entry<VocabItem>));
}
