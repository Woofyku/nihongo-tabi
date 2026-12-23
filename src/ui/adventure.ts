import type { AppStore } from '../storage/store';
import type { Station } from '../game/station';
import type { LineData, QuestData, StepData } from '../domain/pack';
import type { LessonRef } from '../domain/library';
import { completeQuest, currentLesson, currentQuest, openGates, questKey } from '../domain/progress';
import { button, h, jp, mixed, toast } from './dom';
import { exerciseView, type Exercise } from './exercise';

export interface Screen { el: HTMLElement; destroy?(): void }

export function adventureScreen(store: AppStore): Screen {
  const stage = h('div', { class: 'stage', 'aria-label': 'Plan de la gare. Touche le sol pour marcher.' });
  const goal = h('div', { class: 'goal' });
  const talk = h('div', { class: 'talk' });
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-label': 'Conversation', hidden: true });
  const el = h('main', { class: 'adventure' }, stage, goal, talk, sheet);
  let station: Station | null = null;
  let dead = false;

  const lesson = (): LessonRef | null => currentLesson(store.library, store.save);
  const state = () => {
    const l = lesson();
    const q = l && currentQuest(l, store.save);
    return { open: l ? openGates(l, store.save) : [1, 2, 3], target: q?.slot ?? null, slots: l ? l.lesson.quests.map((x) => x.slot) : [] };
  };

  function refresh(): void {
    const l = lesson();
    const q = l && currentQuest(l, store.save);
    goal.replaceChildren(...(q
      ? [h('div', {}, h('small', {}, l.lesson.title), h('strong', {}, q.goal)), button('btn small', () => station?.goTo(q.slot), 'Y aller')]
      : [h('div', {}, h('small', {}, l ? 'Voyage terminé' : 'Aucune leçon'), h('strong', {}, l ? 'Importe ta prochaine leçon pour repartir' : 'Importe une leçon pour jouer')), h('a', { class: 'btn small', href: '#sac' }, 'Importer')]));
    station?.set(state());
  }

  function near(slot: number | null): void {
    const q = lesson()?.lesson.quests.find((x) => x.slot === slot);
    talk.replaceChildren(...(q ? [button('btn primary', () => open(q.slot), `Parler : ${q.speaker}`)] : []));
  }

  function open(slot: number): void {
    const l = lesson();
    const q = l?.lesson.quests.find((x) => x.slot === slot);
    if (!l || !q || !sheet.hidden) return;
    station?.lock(true); sheet.hidden = false; el.classList.add('talking');
    const done = store.save.done.includes(questKey(l, q));
    const active = currentQuest(l, store.save)?.id === q.id;
    if (done || !active) { lines(q, done ? q.outro : [{ fr: `Reviens me voir plus tard. D’abord : ${currentQuest(l, store.save)?.goal ?? ''}.` }], close); return; }
    const from = Math.min(store.save.steps[questKey(l, q)] ?? 0, q.steps.length - 1);
    lines(q, q.intro, () => (q.teaches && from === 0 ? lessonCard(l, q, () => step(l, q, 0)) : step(l, q, from)));
  }

  function close(): void {
    sheet.hidden = true; sheet.replaceChildren(); el.classList.remove('talking'); station?.lock(false); refresh();
  }
  const show = (q: QuestData, progress: number, ...content: Node[]): void => {
    const bar = h('div', { class: 'dots', 'aria-hidden': 'true' }, ...q.steps.map((_s, i) => h('i', i < progress ? { class: 'on' } : {})));
    sheet.replaceChildren(h('div', { class: 'sheet-head' }, h('strong', {}, q.speaker), bar, button('close', close, 'Quitter')), ...content);
    sheet.scrollTop = 0;
  };

  function lines(q: QuestData, all: LineData[], then: () => void, i = 0, progress = 0): void {
    const line = all[i]!;
    const go = button('btn primary', () => (i + 1 < all.length ? lines(q, all, then, i + 1, progress) : then()), 'Continuer');
    show(q, progress, h('div', { class: 'bubble' }, line.jp ? h('p', { class: 'said' }, jp(line.jp)) : null, h('p', { class: line.jp ? 'fr' : 'narration' }, mixed(line.fr))), go);
    go.focus({ preventScroll: true });
  }

  function lessonCard(l: LessonRef, q: QuestData, then: () => void): void {
    const g = l.lesson.grammar.find((x) => x.id === q.teaches)!;
    show(q, 0, h('div', { class: 'tool' }, h('h2', {}, mixed(g.title)), h('p', {}, mixed(g.summary)),
      ...g.examples.slice(0, 2).map((e) => h('p', { class: 'example' }, jp(e.jp), h('span', {}, e.fr)))), button('btn primary', then, 'J’essaie'));
  }

  function step(l: LessonRef, q: QuestData, i: number): void {
    show(q, i, exerciseView(toExercise(l, q.steps[i]!), true, () => {
      const last = i + 1 >= q.steps.length;
      const oldLesson = l.key;
      void store.update((save) => {
        if (last) completeQuest(save, l, q); else save.steps[questKey(l, q)] = i + 1;
      }).catch(() => toast('Enregistrement impossible : espace insuffisant ?', true)).then(() => { if (!sheet.hidden) after(); });

      // On n'avance qu'une fois l'étape écrite : fermer le jeu ne fait alors rien perdre.
      function after(): void {
        if (!last) return step(l, q, i + 1);
        const g = l.lesson.grammar.find((x) => x.id === q.teaches);
        lines(q, q.outro, () => {
          const finish = (): void => {
            close();
            if (lesson()?.key !== oldLesson) { station?.restart(); toast(`Nouveau voyage : ${lesson()!.lesson.title}`); }
          };
          if (!g) return finish();
          show(q, q.steps.length, h('div', { class: 'tool won' }, h('small', {}, 'Nouvel outil dans ton sac'), h('h2', {}, mixed(g.title))), button('btn primary', finish, 'Continuer le voyage'));
        }, 0, q.steps.length);
      }
    }));
  }

  void import('../game/station').then(({ createStation }) => {
    if (dead) return;
    station = createStation(stage, { position: store.save.position, ...state() }, {
      onMove: (at) => {
        stage.dataset['tile'] = `${at.x},${at.y}`;
        const p = store.save.position;
        if (p?.x !== at.x || p.y !== at.y) void store.update((s) => { s.position = { x: at.x, y: at.y }; }).catch(() => undefined);
      },
      onNear: near, onTalk: open,
    });
    stage.dataset['ready'] = 'true';
  }).catch(() => { stage.replaceChildren(h('p', { class: 'fail' }, 'Le décor n’a pas pu se charger. Vérifie ta connexion puis rouvre le jeu.')); });

  refresh();
  return { el, destroy: () => { dead = true; station?.destroy(); } };
}

export function toExercise(l: LessonRef, s: StepData): Exercise {
  if (s.type === 'choice') return s;
  if (s.type === 'conjugate') {
    const v = l.lesson.vocab.find((x) => x.id === s.vocab)!;
    return { type: 'conjugate', verb: { jp: v.jp, group: v.group! }, fr: v.fr, form: s.form, prompt: s.prompt };
  }
  return { type: s.type, sentence: l.lesson.sentences.find((x) => x.id === s.sentence)! };
}
