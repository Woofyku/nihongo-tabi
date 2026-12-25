import type { AppStore } from '../storage/store';
import { taught, type Entry } from '../domain/library';
import type { CounterItem, GrammarItem, KanjiItem, VocabItem } from '../domain/pack';
import { toKana } from '../domain/japanese';
import type { Rating } from '../domain/srs';
import { button, dayName, h, jp, mixed, heading, toast, type Screen } from './dom';
import { sceneView } from './scene';
import { sayButton } from './voice';

const RATINGS: [Rating, string][] = [['again', 'Oublié'], ['hard', 'Difficile'], ['good', 'Bien'], ['easy', 'Facile']];

export function reviewScreen(store: AppStore): Screen {
  const el = h('main', { class: 'page review' });

  function show(): void {
    const due = store.due();
    // Une carte oubliée repasse après les autres.
    const id = due.find((d) => !store.save.cards[d] || store.save.cards[d].reps > 0) ?? due[0];
    const head = heading('Cartes', due.length ? h('span', { class: 'count' }, `${due.length} à revoir`) : null);
    const entry = id ? store.library.get(id) : undefined;
    if (!id || !entry) {
      const next = Object.values(store.save.cards).map((c) => c.due).filter((d) => d > store.today()).sort()[0];
      el.replaceChildren(head, h('section', { class: 'card result' }, h('h2', {}, 'C’est tout pour aujourd’hui'),
        h('p', {}, next ? `Prochaine carte le ${dayName(new Date(`${next}T12:00:00`))}.` : 'Importe une leçon pour créer des cartes.')));
      return;
    }
    const front = h('div', { class: 'front' }, question(entry)), back = h('div', { class: 'back aided', hidden: true }, ...answer(entry));
    const foot = h('div', { class: 'rates' });
    foot.append(button('btn primary', () => {
      back.hidden = false; front.classList.add('aided'); // la réponse, c'est aussi la lecture
      foot.replaceChildren(...RATINGS.map(([r, text]) => button(`btn rate ${r}`, () => {
        foot.inert = true; // un double appui ne doit pas noter deux fois
        void store.rate(id, r).then(show, () => toast('Enregistrement impossible : espace insuffisant ?', true));
      }, text)));
    }, 'Voir la réponse'));
    el.replaceChildren(head, h('section', { class: 'flash', 'data-key': id }, front, back), foot);
  }
  show();
  return { el };
}

function question(e: Entry): Node {
  if (e.kind === 'grammar') return h('p', { class: 'title' }, mixed((e.item as GrammarItem).title.split(' : ')[0]!));
  if (e.kind === 'counter') return h('div', {}, jp((e.item as CounterItem).jp, 'huge'), h('p', { class: 'hint' }, 'On compte quoi ? Et de 1 à 10 ?'));
  if (e.kind === 'kanji') return jp((e.item as KanjiItem).char, 'huge');
  const v = e.item as VocabItem;
  // Deux homonymes (高い) ont chacun leur carte : la précision dit lequel est demandé.
  return h('div', {}, jp(taught(v), 'huge'), v.about ? h('p', { class: 'hint' }, mixed(v.about)) : null, sayButton(taught(v)));
}
function answer(e: Entry): Node[] {
  if (e.kind === 'grammar') {
    const g = e.item as GrammarItem;
    return [h('p', { class: 'fr' }, mixed(g.title)), h('p', {}, mixed(g.summary)), ...g.examples.slice(0, 1).map((x) => h('p', { class: 'example' }, jp(x.jp, 'use'), h('span', {}, x.fr)))];
  }
  if (e.kind === 'counter') { const c = e.item as CounterItem; return [h('p', { class: 'fr' }, c.fr), h('p', { class: 'readings' }, jp(c.forms.map((f) => toKana(f.jp)).join('、')))]; }
  if (e.kind === 'kanji') { const k = e.item as KanjiItem; return [h('p', { class: 'fr' }, k.fr), h('p', {}, jp([...k.on, ...k.kun].join('、')))]; }
  const v = e.item as VocabItem;
  return [h('p', { class: 'fr' }, v.fr), ...(v.polite ? [h('p', { class: 'hint' }, 'Dans le dictionnaire : ', jp(v.jp))] : []), ...(v.scene ? [sceneView(v.scene)] : [])];
}
