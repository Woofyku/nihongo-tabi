import type { Choice } from '../domain/exercises';
import { DUEL_LENGTH, codeIn, duelQuestions, outcome, readView, roundLine, type DuelQuestion, type DuelView } from '../domain/duel';
import { button, h, heading, mixed, segments, toast, type Child, type Screen } from './dom';
import { askNodes, optionTile, optionsClass } from './exercise';

/** Un sujet de défi, et de quoi en tirer des questions. */
export interface Topic { name: string; make: () => Choice[] }
/** La partie en cours, le temps de l'onglet : partir envoyer le code dans une autre application ne la fait pas perdre. */
interface Seat { code: string; token: string; topic: string; host: boolean }
const KEY = 'hiori-defi';
const seat = (): Seat | null => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Seat | null; } catch { return null; } };
const keep = (s: Seat | null): void => { try { if (s) sessionStorage.setItem(KEY, JSON.stringify(s)); else sessionStorage.removeItem(KEY); } catch { /* sans mémoire d'onglet, la partie tient tant que l'écran reste ouvert */ } };

const TROUBLE: Record<string, string> = {
  inconnu: 'Aucun défi avec ce code. Vérifie les quatre chiffres, ou demandes-en un nouveau.', complet: 'Ce défi se joue déjà à deux.', plein: 'Trop de défis en même temps. Réessaie dans quelques minutes.', attends: 'Trop d’essais. Attends une minute.', joueur: 'Cette partie est terminée.',
};
const ABSENT = 'Le défi se joue avec le site en ligne et une connexion. Vérifie ta connexion, puis réessaie.';
const place = (path = ''): URL => new URL(`defi/${path}`, document.baseURI);
async function post<T>(path: string, body: object = {}): Promise<T> {
  let answer: Response, data: { error?: string };
  try { answer = await fetch(place(path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); data = await answer.json() as typeof data; } catch { throw new Error(ABSENT); }
  if (!answer.ok) throw new Error(TROUBLE[data.error ?? ''] ?? ABSENT);
  return data as T;
}

/** `#exercices/defi` : le même quiz sur deux téléphones, au plus rapide. `#exercices/defi/4721` : rejoindre par un lien. */
export function duelScreen(topics: readonly Topic[], asked: string | undefined): Screen {
  const el = h('main', { class: 'page duel' });
  let topic = topics[0]!.name, me: Seat | null = null, stream: EventSource | null = null, shown = '', view: DuelView | undefined, timer = 0;
  /** Ce que l'on a manqué, à relire à la fin. */
  let missed: DuelQuestion[] = [];

  const guard = (work: () => Promise<unknown>) => (): void => { el.inert = true; void work().catch((e: unknown) => toast((e as Error).message, true)).finally(() => { el.inert = false; }); };
  const questions = (name: string): DuelQuestion[] => duelQuestions((topics.find((t) => t.name === name) ?? topics[0]!).make(), Math.random);

  function menu(code = ''): void {
    const field = h('input', { id: 'code', inputmode: 'numeric', autocomplete: 'off', maxlength: '60', placeholder: '4721', value: code, 'aria-label': 'Code du défi' });
    const join = guard(async () => {
      const typed = codeIn(field.value);
      if (!typed) throw new Error('Le code fait quatre chiffres.');
      const { token } = await post<{ token: string }>(`${typed}/rejoindre`);
      sit({ code: typed, token, topic, host: false });
    });
    const create = guard(async () => { const got = await post<{ code: string; token: string }>('', { questions: questions(topic) }); sit({ ...got, topic, host: true }); });
    el.replaceChildren(heading('Défi à deux'),
      h('p', {}, `Chacun son téléphone, ${DUEL_LENGTH} questions, les mêmes au même moment. Une bonne réponse vaut 1 point, et 2 pour la plus rapide.`),
      ...(code ? [] : [h('section', { class: 'card' }, h('h2', {}, 'Lancer un défi'), segments('Sujet', topics.map((t) => t.name), topic, (n) => { topic = n; }), button('btn primary', create, 'Créer le défi'))]),
      h('section', { class: 'card' }, h('h2', {}, code ? 'On t’attend' : 'Rejoindre'), h('form', { class: 'join', submit: (e) => { e.preventDefault(); join(); } }, field, h('button', { class: `btn ${code ? 'primary' : ''}`.trim(), type: 'submit' }, 'Rejoindre'))),
      ...(code ? [button('btn quiet', () => menu(), 'Lancer plutôt un défi')] : []));
  }

  function sit(s: Seat): void { me = s; topic = s.topic; keep(s); shown = ''; missed = []; follow(); }
  function follow(again = false): void {
    stream?.close();
    if (!me) return;
    let heard = false;
    const mine = stream = new EventSource(place(`${me.code}/suivre?token=${encodeURIComponent(me.token)}`));
    mine.onmessage = (e: MessageEvent<string>) => { const v = readView(e.data); if (v && mine === stream) { heard = true; view = v; draw(v); } };
    // Le navigateur se reconnecte seul après une coupure. S'il renonce, on retente une fois ; si rien ne vient, la partie n'existe plus.
    // L'attente compte : une page que l'on recharge coupe aussi le fil, et ne doit pas oublier la partie en s'en allant.
    mine.onerror = () => { if (mine.readyState === EventSource.CLOSED) setTimeout(() => {
      if (mine !== stream) return;
      if (heard || !again) { shown = ''; follow(true); return; }
      const known = view; leave(false); toast(known ? 'Le défi s’est arrêté.' : ABSENT, true); menu();
    }, 400); };
  }
  function leave(tell = true): void {
    clearInterval(timer); stream?.close(); stream = null;
    // `keepalive` : l'envoi part même si l'on quitte l'écran aussitôt.
    if (me && tell) void fetch(place(`${me.code}/quitter`), { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: me.token }) }).catch(() => undefined);
    me = null; view = undefined; keep(null);
  }

  const share = (): void => {
    const url = `${location.href.split('#')[0]}#exercices/defi/${me!.code}`, text = `Défi de japonais sur Hiori, code ${me!.code}`;
    if (navigator.share) void navigator.share({ text, url }).catch(() => undefined);
    else void navigator.clipboard.writeText(`${text} : ${url}`).then(() => toast('Lien copié.'), () => toast(`Donne le code ${me!.code}.`));
  };
  const board = (v: DuelView): HTMLElement => {
    const side = (name: string, s: DuelView['me'] | null): HTMLElement => h('div', { class: s?.answered && v.phase === 'question' ? 'ready' : '' }, h('small', {}, name), h('strong', {}, String(s?.score ?? 0)), s?.gain && v.phase === 'reponse' ? h('i', {}, `+${s.gain}`) : null);
    return h('div', { class: 'board' }, side('Toi', v.me), h('span', { class: 'hint' }, `${v.index + 1} / ${v.total}`), side(v.them?.here === false ? 'Absent' : 'L’autre', v.them));
  };
  /** Le temps qui reste, et le compte à rebours du départ. */
  function tick(show: (left: number) => void, left: number): void {
    const end = performance.now() + left, go = (): void => show(Math.max(0, end - performance.now()));
    clearInterval(timer); go(); timer = window.setInterval(() => { if (el.isConnected) go(); else clearInterval(timer); }, 100);
  }

  /** L'état arrive entier à chaque changement. Une question déjà à l'écran n'est pas refaite : on ne touche qu'à ce qui a changé. */
  function draw(v: DuelView): void {
    const key = `${v.game}|${v.phase}|${v.index}`, again = key === shown;
    shown = key;
    if (v.phase === 'question' && again) { el.querySelector('.board')!.replaceWith(board(v)); say(v); return; }
    clearInterval(timer);
    if (v.phase === 'attente') wait(v); else if (v.phase === 'pret') ready(v); else if (v.phase === 'question') ask(v); else if (v.phase === 'reponse') correct(v); else if (v.phase === 'fin') end(v); else gone();
    if (!again) el.scrollTop = 0;
  }
  const wait = (v: DuelView): void => el.replaceChildren(heading('Défi à deux'), h('section', { class: 'card center' }, h('p', { class: 'hint' }, v.them ? 'L’autre téléphone arrive…' : 'Donne ce code, ou envoie le lien'), h('p', { class: 'code' }, me!.code),
    button('btn primary', share, 'Envoyer le lien'), h('p', { class: 'hint' }, `${me!.topic}, ${v.total} questions. La partie commence dès que vous êtes deux.`)), button('btn quiet', () => { leave(); menu(); }, 'Annuler'));
  function ready(v: DuelView): void {
    const count = h('p', { class: 'code' });
    if (v.index === 0) missed = [];
    el.replaceChildren(heading('Prêt ?'), h('section', { class: 'card center', 'aria-live': 'polite' }, h('p', { class: 'hint' }, 'Les mêmes questions, au même moment'), count));
    tick((left) => { count.textContent = String(Math.max(1, Math.ceil(left / 1000))); }, v.left);
  }
  const say = (v: DuelView): void => { el.querySelector('.told-so')!.textContent = v.me.answered ? (v.them?.answered ? '' : v.them?.here === false ? 'Répondu. L’autre s’est absenté.' : 'Répondu. L’autre réfléchit…') : v.them?.answered ? 'L’autre a répondu.' : ''; };
  const layout = (v: DuelView, ...more: Child[]): void => {
    const q = v.question!;
    el.replaceChildren(board(v), ...more.slice(0, 1).filter((x) => !!x) as Node[], h('section', { class: 'exercise' }, h('div', { class: 'ex-body' }, h('p', { class: 'ask' }, mixed(q.ask)), ...askNodes(q as Choice))), ...more.slice(1).filter((x) => !!x) as Node[]);
  };
  function ask(v: DuelView): void {
    const q = v.question!, from = performance.now(), bar = h('progress', { max: String(v.limit), 'aria-label': 'Temps restant' });
    layout(v, bar, h('p', { class: 'told-so hint', 'aria-live': 'polite' }));
    const box = h('div', { class: optionsClass(q as Choice), role: 'group', 'aria-label': 'Réponses' }, ...q.options.map((o, i) => {
      const b = optionTile(o, i, q.photos, () => {
        b.setAttribute('aria-pressed', 'true'); box.inert = true;
        post(`${me!.code}/repondre`, { token: me!.token, index: v.index, choice: o, ms: performance.now() - from }).catch((e: unknown) => { box.inert = false; b.setAttribute('aria-pressed', 'false'); toast((e as Error).message, true); });
      });
      if (v.me.choice === o) b.setAttribute('aria-pressed', 'true');
      return b;
    }));
    box.inert = v.me.answered; el.querySelector('.ex-body')!.append(box); say(v);
    tick((left) => { bar.setAttribute('value', String(left)); }, v.left);
  }
  function correct(v: DuelView): void {
    const q = v.question!;
    if (!v.me.ok && !missed.some((m) => m === q || (m.ask === q.ask && m.prompt === q.prompt && m.answer === q.answer))) missed.push(q);
    layout(v, null, h('div', { class: `verdict aided ${v.me.ok ? 'good' : 'bad'}`, 'aria-live': 'polite' }, h('strong', {}, roundLine(v)), h('p', {}, mixed(q.explain))));
    const box = h('div', { class: optionsClass(q as Choice) }, ...q.options.map((o, i) => { const b = optionTile(o, i, q.photos, () => undefined); b.classList.add(...(o === q.answer ? ['right'] : o === v.me.choice ? ['wrong'] : ['dull'])); return b; }));
    box.inert = true; el.querySelector('.ex-body')!.append(box);
  }
  function end(v: DuelView): void {
    const again = guard(() => post(`${me!.code}/encore`, { token: me!.token, ...(me!.host ? { questions: questions(me!.topic) } : {}) }));
    el.replaceChildren(heading(outcome(v)), h('section', { class: 'card center' }, h('p', { class: 'code' }, `${v.me.score} – ${v.them?.score ?? 0}`), h('p', { class: 'hint' }, 'Toi, puis l’autre'),
      v.me.again ? h('p', { 'aria-live': 'polite' }, 'Revanche demandée, on attend l’autre…') : button('btn primary', again, v.them?.again ? 'Accepter la revanche' : 'Revanche'), h('a', { class: 'btn', href: '#exercices' }, 'Terminer')),
      ...(missed.length ? [h('section', { class: 'card' }, h('h2', {}, 'À revoir'), h('ul', { class: 'review-list aided' }, ...missed.map((q) => h('li', {}, mixed(q.explain)))))] : []));
  }
  function gone(): void { leave(false); el.replaceChildren(heading('Défi à deux'), h('section', { class: 'card center' }, h('p', {}, 'L’autre a quitté le défi.'), button('btn primary', () => menu(), 'Un autre défi'))); }

  // Un téléphone mis en veille n'est plus là : il se retire, et reprend la partie où elle en est à son retour.
  const seen = (): void => { if (!me) return; if (document.hidden) { stream?.close(); stream = null; } else if (!stream) { shown = ''; follow(); } };
  document.addEventListener('visibilitychange', seen);
  addEventListener('hashchange', () => { document.removeEventListener('visibilitychange', seen); leave(); }, { once: true });

  const before = seat();
  if (before && (!asked || asked === before.code)) sit(before); else menu(codeIn(asked ?? ''));
  return { el, back: ['#exercices', 'Réviser'] };
}
