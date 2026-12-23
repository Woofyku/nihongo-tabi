import { FORMS, type FormId, type Verb } from '../domain/conjugation';
import { checkConjugation, checkOrder, checkParticle, makeConjugation, makeOrder, makeParticle, type Result, type Rng, type Sentence } from '../domain/exercises';
import { button, h, jp, label, mixed } from './dom';

export type Exercise =
  | { type: 'conjugate'; verb: Verb; fr: string; form: FormId; prompt?: string }
  | { type: 'order'; sentence: Sentence }
  | { type: 'particle'; sentence: Sentence }
  | { type: 'choice'; prompt: string; options: string[]; answer: number; explain: string };

const rng: Rng = Math.random;

/** Affiche un exercice. `next(true)` après une réussite ; en cas d'erreur, `retry` permet de recommencer, sinon on passe. */
export function exerciseView(ex: Exercise, retry: boolean, next: (ok: boolean) => void): HTMLElement {
  const body = h('div', { class: 'ex-body' });
  const foot = h('div', { class: 'ex-foot', 'aria-live': 'polite' });
  const root = h('section', { class: 'exercise', 'data-type': ex.type }, body, foot);
  const check = button('btn primary', () => finish(evaluate()), 'Vérifier');
  let evaluate: () => Result = () => ({ ok: false, explain: '' });
  const ready = (on: boolean): void => { check.disabled = !on; };

  function finish(r: Result): void {
    body.inert = true;
    foot.replaceChildren(h('div', { class: `verdict ${r.ok ? 'good' : 'bad'}` }, h('strong', {}, r.ok ? 'Exact !' : 'Pas encore.'), h('p', {}, mixed(r.explain))),
      button('btn primary', () => { if (!r.ok && retry) build(); else { foot.inert = true; next(r.ok); } }, r.ok || !retry ? 'Continuer' : 'Réessayer'));
    foot.querySelector('button')!.focus({ preventScroll: true });
  }

  /** Groupe de choix exclusifs. */
  function choices(name: string, options: string[], pick: (value: string, index: number) => void, cls = ''): HTMLElement {
    const box = h('div', { class: `choices ${cls}`, role: 'group', 'aria-label': name });
    options.forEach((o, i) => box.append(h('button', {
      type: 'button', class: 'tile', 'data-value': o, 'aria-pressed': 'false',
      click: (e) => {
        box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
        pick(o, i);
      },
    }, label(o))));
    return box;
  }

  function build(): void {
    body.inert = foot.inert = false; ready(false); foot.replaceChildren(check);
    if (ex.type === 'conjugate') {
      const c = makeConjugation(ex.verb, ex.form, rng);
      let stem: string | null = null, ending: string | null = null;
      const slotA = h('span', { class: 'slot stem' }), slotB = h('span', { class: 'slot ending' });
      const update = (): void => {
        slotA.replaceChildren(stem === null ? '' : jp(stem)); slotB.replaceChildren(ending === null ? '' : jp(ending));
        ready(stem !== null && ending !== null);
      };
      body.replaceChildren(
        h('p', { class: 'ask' }, ex.prompt ? mixed(ex.prompt) : `Construis : ${FORMS[ex.form].label}`),
        h('p', { class: 'hint' }, jp(ex.verb.jp), ` ${ex.fr} → ${FORMS[ex.form].label}`),
        h('div', { class: 'assembly' }, slotA, slotB),
        h('h3', {}, 'Base'), choices('Base', c.stems, (v) => { stem = v; update(); }, 'stem'),
        h('h3', {}, 'Terminaison'), choices('Terminaison', c.endings, (v) => { ending = v; update(); }, 'ending'),
      );
      evaluate = () => checkConjugation(c, stem!, ending!);
    } else if (ex.type === 'order') {
      const s = ex.sentence;
      const line = h('div', { class: 'line', 'aria-label': 'Ta phrase' });
      const bank = h('div', { class: 'choices bank', 'aria-label': 'Mots disponibles' });
      makeOrder(s, rng).tiles.forEach((t) => {
        const b = h('button', { type: 'button', class: 'tile', 'data-value': t, click: () => { (b.parentElement === bank ? line : bank).append(b); ready(line.childElementCount > 0); } }, jp(t));
        bank.append(b);
      });
      body.replaceChildren(h('p', { class: 'ask' }, `Dis : « ${s.fr} »`), h('p', { class: 'hint' }, 'Touche les mots dans l’ordre. Il peut y avoir un intrus.'), line, bank);
      evaluate = () => checkOrder(s, [...line.children].map((b) => (b as HTMLElement).dataset['value']!));
    } else if (ex.type === 'particle') {
      const s = ex.sentence;
      const p = makeParticle(s, rng);
      let picked = '';
      const gap = h('span', { class: 'slot gap' });
      body.replaceChildren(h('p', { class: 'ask' }, 'Quelle particule manque ?'), h('p', { class: 'hint' }, s.fr),
        h('p', { class: 'sentence' }, ...p.before.map((t) => jp(t)), gap, ...p.after.map((t) => jp(t))),
        choices('Particule', p.options, (v) => { picked = v; gap.replaceChildren(jp(v)); ready(true); }));
      evaluate = () => checkParticle(s, picked);
    } else {
      let picked = -1;
      body.replaceChildren(h('p', { class: 'ask' }, mixed(ex.prompt)), choices('Réponse', ex.options, (_v, i) => { picked = i; ready(true); }, 'wide'));
      evaluate = () => ({ ok: picked === ex.answer, explain: ex.explain });
    }
  }
  build();
  return root;
}
