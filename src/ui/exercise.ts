import { FORMS, type FormId, type Verb } from '../domain/conjugation';
import { checkChoice, checkConjugation, checkOrder, checkParticle, makeConjugation, makeOrder, makeParticle, type Choice, type Result, type Rng, type Sentence } from '../domain/exercises';
import { toSurface } from '../domain/japanese';
import type { KanjiItem } from '../domain/pack';
import { button, h, icon, jp, label, mixed } from './dom';
import { clockView } from './clock';
import { padView } from './pad';
import { garmentPhoto } from './photo';
import { sceneView } from './scene';
import { maySpeak, say, sayButton } from './voice';

export type Exercise =
  | { type: 'conjugate'; verb: Verb; shown: string; fr: string; form: FormId }
  | { type: 'choice'; choice: Choice }
  | { type: 'order'; sentence: Sentence }
  | { type: 'particle'; sentence: Sentence }
  | { type: 'write'; kanji: KanjiItem };
/** Un exercice, avec la notion qu'il fait travailler et ce qui est en jeu : le mot, le verbe, la question. */
export type Task = Exercise & { notion?: string; item?: string };

const rng: Rng = Math.random;

/** 来[き] et 来[こ] : quand deux réponses s'écrivent pareil, seule la lecture les distingue. */
const alike = (options: readonly string[]): boolean => new Set(options.map(toSurface)).size < options.length;
/** Ce que montre une question à choix : dessin, horloge, vêtement, puis le mot ou la phrase. */
export const askNodes = (c: Choice): (Node | string)[] => [c.scene ? sceneView(c.scene) : '', c.clock ? clockView(c.clock) : '', c.photo ? garmentPhoto(c.photo) : '', c.prompt ? h('p', { class: `prompt ${c.prompt.length > 14 ? 'long' : ''}`.trim() }, mixed(c.prompt)) : ''];
/** La disposition des réponses : deux par ligne, ou l'une sous l'autre quand elles sont longues. */
export const optionsClass = (c: Choice): string => `choices ${c.options.some((o) => toSurface(o).length > 11 || /^[ぁ-んー]{7,}$/.test(toSurface(o))) && !c.photos ? 'stack' : 'grid'}${alike(c.options) ? ' aided' : ''}`;
export const optionTile = (text: string, i: number, photos: Choice['photos'], click: (e: Event) => void): HTMLButtonElement => h('button', { type: 'button', class: 'tile', 'data-value': text, 'aria-pressed': 'false', click }, photos?.[i] ? garmentPhoto(photos[i]) : null, h('span', {}, label(text)));

/** Affiche un exercice, puis appelle `next` avec le résultat. */
/** `judged` : dès la correction, même si l'élève quitte la série ensuite. `next` : après « Continuer ». */
export function exerciseView(ex: Exercise, judged: (ok: boolean) => void, next: (ok: boolean) => void): HTMLElement {
  const body = h('div', { class: 'ex-body' });
  const foot = h('div', { class: 'ex-foot', 'aria-live': 'polite' });
  const root = h('section', { class: 'exercise', 'data-type': ex.type }, body, foot);
  const check = button('btn primary', () => finish(evaluate()), 'Vérifier');
  let evaluate: () => Result = () => ({ ok: false, explain: '' });
  const ready = (on: boolean): void => { check.disabled = !on; };

  function finish(r: Result): void {
    body.inert = true; judged(r.ok);
    foot.replaceChildren(h('div', { class: `verdict aided ${r.ok ? 'good' : 'bad'}` }, h('strong', {}, r.ok ? 'Exact !' : 'Pas encore.'), h('p', {}, mixed(r.explain)), heard()),
      button('btn primary', () => { foot.inert = true; next(r.ok); }, 'Continuer'));
    foot.querySelector('button')!.focus({ preventScroll: true });
  }

  /** Une phrase remise en ordre, ou complétée, s'écoute une fois corrigée. */
  const heard = (): HTMLElement | null => (ex.type === 'order' || ex.type === 'particle' ? sayButton(ex.sentence.tokens.join(' ')) : null);
  /** La question d'écoute : rien d'écrit, seulement un son, que l'on peut redemander plus lentement. */
  function listen(text: string): HTMLElement {
    const play = (slowly?: boolean): void => say(text, slowly ? { slowly } : {});
    if (maySpeak()) setTimeout(() => { if (root.isConnected) play(); }, 250);
    return h('div', { class: 'listen' }, h('button', { type: 'button', class: 'ear big', click: () => play() }, icon('say'), h('span', { class: 'sr' }, 'Écouter')), button('btn quiet', () => play(true), 'Plus lentement'));
  }

  /** Groupe de choix exclusifs. */
  function choices(name: string, options: string[], pick: (value: string, index: number) => void, cls = '', photos?: Choice['photos']): HTMLElement {
    const box = h('div', { class: cls.startsWith('choices') ? cls : `choices ${cls}${alike(options) ? ' aided' : ''}`, role: 'group', 'aria-label': name });
    options.forEach((o, i) => box.append(optionTile(o, i, photos, (e) => {
      box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
      pick(o, i);
    })));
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
        h('p', { class: 'ask' }, mixed(`Construis : ${FORMS[ex.form].label}`)),
        h('p', { class: 'hint' }, jp(ex.shown), mixed(` ${ex.fr} → ${FORMS[ex.form].label}`)),
        h('div', { class: 'assembly' }, slotA, slotB),
        h('h3', {}, 'Base'), choices('Base', c.stems, (v) => { stem = v; update(); }, 'stem'),
        h('h3', {}, 'Terminaison'), choices('Terminaison', c.endings, (v) => { ending = v; update(); }, 'ending'),
      );
      evaluate = () => checkConjugation(c, stem!, ending!);
    } else if (ex.type === 'choice') {
      const c = ex.choice;
      let picked = '';
      body.replaceChildren(h('p', { class: 'ask' }, mixed(c.ask)), c.say ? listen(c.say) : '', ...askNodes(c), choices('Réponses', c.options, (v) => { picked = v; ready(true); }, optionsClass(c), c.photos));
      evaluate = () => checkChoice(c, picked);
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
    } else if (ex.type === 'write') {
      const k = ex.kanji, reads = [...k.on, ...k.kun].slice(0, 3).map((r) => r.replace('.', ''));
      foot.replaceChildren();
      body.replaceChildren(h('p', { class: 'ask' }, 'Écris ce kanji de mémoire'), h('p', { class: 'to-write' }, h('strong', {}, k.fr), jp(reads.join('、'))),
        padView(k.strokes!, { mode: 'memoire', done: ({ ok, faults }) => finish({ ok, explain: faults ? `${faults} hésitation${faults > 1 ? 's' : ''} pour ${k.strokes!.length} traits.` : `${k.strokes!.length} trait${k.strokes!.length > 1 ? 's' : ''}, sans hésiter.` }) }));
    } else {
      const s = ex.sentence;
      const p = makeParticle(s, rng);
      let picked = '';
      const gap = h('span', { class: 'slot gap' });
      body.replaceChildren(h('p', { class: 'ask' }, 'Quelle particule manque ?'), h('p', { class: 'hint' }, s.fr),
        h('p', { class: 'sentence' }, ...p.before.map((t) => jp(t)), gap, ...p.after.map((t) => jp(t))),
        choices('Particule', p.options, (v) => { picked = v; gap.replaceChildren(jp(v)); ready(true); }));
      evaluate = () => checkParticle(s, picked);
    }
  }
  build();
  return root;
}
