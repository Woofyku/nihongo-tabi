import './demos.css';
import type { AppStore } from '../storage/store';
import { ACTS, BUILDS, DEMOS, GOING, SEASONS, SPOTS, TASTES, TRIPS, VERBS, WHEN, actLine, buildSteps, compareLine, demoOf, durationLine, goingLine, seasonLine, spotLine, tasteLine, thingLine, tripLine, whenLine, type Act, type Build, type Demo, type Family, type Goal, type Going, type How, type Season, type Spot, type Taste, type When, type Where } from '../domain/demos';
import { conjugate } from '../domain/conjugation';
import { lessonName } from '../domain/library';
import type { DemoId } from '../domain/pack';
import type { SoundForm } from '../domain/verbs';
import { BROWN, DARK, DEEP, GREEN, GREY, INK, LIGHT, LILAC, NAVY, PALE, PEACH, RED, SAGE, WHITE, YELLOW, box, c, cake, dog, drop, e, f, face, flower, house, l, moon, pencil, person, snow, star, sun, t, tick, type Mood, type S } from './brush';
import { button, h, heading, jp, mixed, segments, type Child, type Screen } from './dom';
import { actor, board, calm, chips, inScene, slider, stage, type Actor } from './motion';
import { sayButton } from './voice';

const GROUND = l('M8 95H192', SAGE, 4);
const CAT = '#5b5674';
const cat = (): S => [l('M11-6q15-1 10-19', CAT, 5), e(0, -11, 13, 12, CAT), e(-6, -2, 5, 3, WHITE), e(6, -2, 5, 3, WHITE), f('M-10-31l0-12 9 6zM10-31l0-12-9 6z', CAT), c(0, -27, 11.5, CAT), c(-4.500, -28, 2.6, YELLOW), c(4.500, -28, 2.6, YELLOW), c(-4.500, -28, 1.2, INK), c(4.500, -28, 1.2, INK), e(0, -21.500, 4.500, 3, '#8f8aa8'), c(0, -23, 1.2, PEACH)];
const ball = (): S => [c(0, -11, 11, PEACH), l('M-10-14q10 5 20 0M-3-21q-5 10 0 20', '#fbd9cb', 2)];
/** Haru en bleu, Yuki en lilas : les mêmes couleurs partout. */
const haru = (mood: Mood = 'smile'): S => person(0, -40, NAVY, mood), yuki = (mood: Mood = 'smile'): S => person(0, -40, LILAC, mood, '', false, undefined, 'long');
const book = (): S => [box(-11, -28, 22, 28, PEACH, 2), f('M-11-28h4v28h-4z', '#d97f5b'), l('M-2-20h9M-2-14h9', WHITE, 2)];
const one = <T extends { id: string }>(all: readonly T[]): T['id'] => all[0]!.id;
type Make = (start: string) => Child[];

/** Le chat, ou la balle, autour de la boîte. */
const positions: Make = () => {
  const s = stage('Un animal ou une balle, et une boîte', [GROUND]), b = board();
  const FRONT: S = [box(-25, -31, 50, 31, '#e2c09a', 3), l('M0-29v9', '#c99f74', 6)], LID: S = [f('M-25-30l7-9h36l7 9z', '#edd3b3'), l('M0-38v7', '#c99f74', 5)], HOLE: S = [f('M-25-30l7-9h36l7 9z', '#a87d52')];
  const legs = actor([f('M-21 0h6v38h-6zM15 0h6v38h-6z', BROWN)], 100, 94), tree = actor([l('M0 0v-34', BROWN, 7), c(-9, -40, 14, GREEN), c(9, -40, 14, GREEN), c(0, -52, 15, '#a3c491')], 236, 94);
  const back = actor([...HOLE, ...FRONT], 100, 94), lid = actor(LID, 100, 94), over = actor(FRONT, 100, 94), overLid = actor(LID, 100, 94);
  const who = { cat: actor(cat(), 100, 94), ball: actor(ball(), 100, 94) };
  s.add(tree, legs, back, lid, who.cat, who.ball, over, overLid);
  const AT: Record<Spot, Record<'cat' | 'ball', [number, number, number]>> = {
    ue: { cat: [100, 60, 1], ball: [100, 60, 1] }, shita: { cat: [100, 95, 0.8], ball: [100, 94, 1] }, naka: { cat: [100, 86, 1], ball: [100, 74, 1] }, mae: { cat: [98, 107, 1.1], ball: [98, 107, 1.2] },
    ushiro: { cat: [124, 86, 1.1], ball: [122, 74, 1.1] }, yoko: { cat: [152, 94, 1], ball: [146, 94, 1] }, aida: { cat: [104, 94, 1], ball: [104, 94, 1] },
  };
  let spot: Spot = 'ue', kind: 'cat' | 'ball' = 'cat';
  const draw = (): void => {
    const x = spot === 'aida' ? 48 : 100, y = spot === 'shita' ? 56 : 94, behind = spot === 'ushiro';
    for (const p of [back, lid, over, overLid]) p.to(x, y);
    legs.to(x, spot === 'shita' ? 56 : 94).show(spot === 'shita'); tree.to(spot === 'aida' ? 164 : 236, 94);
    lid.show(spot !== 'naka'); over.show(behind || spot === 'naka'); overLid.show(behind);
    who[kind].hop(...AT[spot][kind]); who.cat.show(kind === 'cat'); who.ball.show(kind === 'ball');
    b.say(spotLine(spot, kind));
  };
  draw();
  return [s.el, b.el, chips('Position', SPOTS.map((x) => ({ id: x.id, name: x.jp })), spot, (x) => { spot = x; draw(); }),
    segments('Qui', ['Le chat', 'La balle'], 'Le chat', (n) => { const [x, y, k] = AT[spot][n === 'Le chat' ? 'cat' : 'ball']; kind = n === 'Le chat' ? 'cat' : 'ball'; who[kind].to(x, y, k); draw(); })];
};

/** Un livre près de moi, près de toi, ou là-bas. Chacun dit son mot. */
const distance: Make = (start) => {
  const s = stage('Deux personnes et un livre', [f('M52 95q18-38 48-38t48 38z', '#dcebd6'), GROUND, t(34, 109, 9, 'moi', '#5a6078'), t(166, 109, 9, 'toi', '#5a6078')]), b = board();
  const bubble = (x: number): { a: Actor; text: Element } => {
    const a = actor([f('M-31-22h62a7 7 0 0 1 7 7v8a7 7 0 0 1-7 7H4l-5 6-3-6h-27a7 7 0 0 1-7-7v-8a7 7 0 0 1 7-7z', WHITE), t(0, -6, 12, '')], x, 32);
    return { a, text: a.el.querySelector('text')! };
  };
  const mine = bubble(42), yours = bubble(158), it = actor(book(), 64, 94);
  s.add(actor(haru(), 34, 95), actor(yuki(), 166, 95), it, mine.a, yours.a);
  mine.text.setAttribute('fill', '#3949a8'); yours.text.setAttribute('fill', '#7c3f96');
  let where: Where = 'me', family: Family = start === 'noun' ? 'noun' : 'thing';
  const AT: Record<Where, [number, number, number]> = { me: [66, 94, 1], you: [134, 94, 1], far: [100, 60, 0.62] };
  const draw = (): void => { const x = thingLine(where, family); it.hop(...AT[where]); mine.text.textContent = inScene(x.mine); yours.text.textContent = inScene(x.yours); b.say(x.line, where === 'far' ? 'Loin de nous deux, nous disons le même mot.' : 'Dans les bulles : mon mot, et le tien, pour le même livre.'); };
  draw();
  const NAMES = { これ: 'thing', 'この ＋ nom': 'noun', ここ: 'place' } as const;
  return [s.el, b.el, chips('Où est le livre', [{ id: 'me', name: 'Près de moi' }, { id: 'you', name: 'Près de toi' }, { id: 'far', name: 'Là-bas' }], where, (x) => { where = x; draw(); }),
    segments('Mots', Object.keys(NAMES), Object.entries(NAMES).find(([, v]) => v === family)![0], (n) => { family = NAMES[n as 'これ']; draw(); })];
};

const sea = (): S => [...sun(6, -46, 10), f('M-30-14q8-7 15 0t15 0 15 0 15 0v14h-60z', DEEP), f('M-30-6q8-6 15 0t15 0 15 0 15 0v8h-60z', NAVY)];
const ring = (x: number, y: number, r: number): S[number] => ['circle', { cx: String(x), cy: String(y), r: String(r), fill: 'none', stroke: INK, 'stroke-width': '2.5' }];

/** Un trajet : le moyen, l'ami et le but changent, la phrase suit. */
const voyage: Make = () => {
  const s = stage('Un trajet depuis la maison', [GROUND, ...house(28, 94, 0.72)]), b = board();
  const goals: Record<Goal, Actor> = {
    umi: actor(sea(), 166, 94), yama: actor([f('M-34 0l28-56 16 30 8-12 16 38z', GREEN), f('M-6-56l-9 18 6 4 4-4 5 4 3-5z', WHITE)], 164, 94),
    gakkou: actor([box(-26, -40, 52, 40, '#fbe3b5', 3), f('M-30-39l30-17 30 17z', PEACH), c(0, -36, 7, WHITE), l('M0-36v-4M0-36h3', INK, 1.5), f('M-20-24h10v9h-10zM10-24h10v9h-10z', LIGHT), f('M-6-18h12v18h-12z', DARK)], 164, 94),
  };
  const head = (x: number, y: number, r: number, friend: boolean): S => face(x, y, r, 'smile', friend ? 'long' : true);
  const bike = (color: string, friend: boolean): S => [ring(-13, -7, 7), ring(13, -7, 7), l('M-13-7l7-10h12l7 10M6-17l3-7h4M-6-17l-1-4', GREY, 2.5), f('M-7-19v-8a7 7 0 0 1 14 0v8z', color), l('M3-24l7 0M0-19l3 9', color, 4), ...head(0, -39, 8.5, friend)];
  const walker = (color: string, friend: boolean): S => person(0, -50, color, 'smile', '', true, undefined, friend ? 'long' : true);
  /** Le véhicule, puis ses deux passagers : l'ami peut rester à la maison. */
  const modes = { bus: [box(-33, -42, 66, 36, PEACH, 8), box(-27, -36, 16, 16, LIGHT, 3), box(-8, -36, 16, 16, LIGHT, 3), box(11, -36, 16, 16, LIGHT, 3), f('M-33-15h66v4h-66z', '#d97f5b'), c(-19, -5, 6, INK), c(19, -5, 6, INK), c(-19, -5, 2.5, GREY), c(19, -5, 2.5, GREY)], train: [box(-38, -44, 76, 38, SAGE, 10), box(-31, -37, 20, 16, LIGHT, 3), box(-8, -37, 16, 16, LIGHT, 3), box(11, -37, 20, 16, LIGHT, 5), f('M-38-16h76v4h-76z', GREEN), c(-22, -4, 4, INK), c(-10, -4, 4, INK), c(10, -4, 4, INK), c(22, -4, 4, INK)], bike: [], walk: [] } as Record<How, S>;
  const friends = { bus: actor([...head(0, -26, 6, true)]), train: actor([...head(0, -27, 6, true)]), bike: actor(bike(LILAC, true), -34, 0), walk: actor(walker(LILAC, true), -24, 0, 0.78) };
  const mine = { bus: actor(head(19, -26, 6, false)), train: actor(head(20, -27, 6, false)), bike: actor(bike(NAVY, false)), walk: actor(walker(NAVY, false), 0, 0, 0.78) };
  const rides = Object.fromEntries(TRIPS.how.map(({ id }) => [id, actor(modes[id], 0, 0, 1, friends[id], mine[id])])) as Record<How, Actor>;
  const trip = actor([], 60, 94, 0.9, ...Object.values(rides));
  s.add(...Object.values(goals), trip);
  let how: How = 'bus', where: Goal = 'umi', friend = true;
  const draw = (): void => {
    for (const { id } of TRIPS.how) { rides[id].show(id === how); friends[id].show(friend); }
    for (const { id } of TRIPS.where) goals[id].show(id === where);
    trip.travel([58, 94], [118, 94], 1500); b.say(tripLine(how, where, friend));
  };
  draw();
  return [s.el, b.el, chips('Moyen de transport', TRIPS.how, how, (x) => { how = x; draw(); }), chips('But', TRIPS.where, where, (x) => { where = x; draw(); }),
    segments('Avec qui', ['Avec un ami', 'Tout seul'], 'Avec un ami', (n) => { friend = n === 'Avec un ami'; draw(); })];
};

/** L'ami part, vient ou rentre ; moi, je ne bouge pas. */
const aller: Make = () => {
  const s = stage('Une maison, moi au milieu, et la mer', [GROUND, ...house(26, 94, 0.72)]), b = board(), friend = actor(yuki(), 150, 94, 0.95);
  const PATH: Record<Going, [number, number]> = { iku: [112, 150], kuru: [150, 112], kaeru: [112, 46] };
  const arrows = GOING.map(({ id }) => { const [a, z] = PATH[id], d = z > a ? -5 : 5; return [id, actor([l(`M${a} 105H${z}M${z + d} 101l${-d} 4 ${d} 4`, PEACH, 3)])] as const; });
  s.add(actor(sea(), 176, 94, 0.8), actor([f('M-14-18h28v14h-10l-4 5-4-5h-10z', WHITE), t(0, -7, 10, 'ここ', '#3949a8')], 80, 38), actor(haru(), 80, 94, 0.95), ...arrows.map(([, a]) => a), friend);
  let id: Going = 'iku';
  const draw = (): void => { const [a, z] = PATH[id]; arrows.forEach(([x, el]) => el.show(x === id)); friend.travel([a, 94], [z, 94], 1300); b.say(goingLine(id), GOING.find((g) => g.id === id)!.why); };
  draw();
  return [s.el, b.el, chips('Verbe', GOING, id, (x) => { id = x; draw(); }), button('btn', draw, 'Revoir')];
};

/** Haru donne, Yuki reçoit. La scène ne change pas, la phrase si. */
const cadeau: Make = (start) => {
  const s = stage('Haru et Yuki', [GROUND, t(44, 109, 9, 'ハル', '#5a6078'), t(156, 109, 9, 'ユキ', '#5a6078')]), b = board();
  const halo = actor([e(0, 0, 27, 7, YELLOW)], 44, 94), gifts: Record<Act, Actor> = { hana: actor(flower(0, -26)), hon: actor(book()), nihongo: actor([f('M-13-26h26a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6h-26a6 6 0 0 1-6-6v-10a6 6 0 0 1 6-6z', WHITE), t(0, -10, 13, 'あ', '#7c3f96')]) };
  s.add(halo, actor(haru(), 44, 95), actor(yuki('laugh'), 156, 95), ...Object.values(gifts));
  let act: Act = start === 'nihongo' ? 'nihongo' : 'hana', side: 'giver' | 'taker' = 'giver';
  const draw = (): void => {
    for (const { id } of ACTS) gifts[id].show(id === act);
    halo.to(side === 'giver' ? 44 : 156, 94); gifts[act].travel([72, 80], [128, 80], 1100, 22);
    b.say(actLine(act, side), side === 'giver' ? 'に : la personne qui reçoit.' : 'に : la personne d’où cela vient.');
  };
  draw();
  return [s.el, b.el, segments('De qui parle-t-on', ['Haru', 'Yuki'], 'Haru', (n) => { side = n === 'Haru' ? 'giver' : 'taker'; draw(); }), chips('Ce qui passe de l’un à l’autre', ACTS, act, (x) => { act = x; draw(); })];
};

/** Deux réglettes : le début et la fin. La bande dit combien de temps. */
const duree: Make = (start) => {
  const X = (hour: number): number => 14 + (hour - 1) * 15.6;
  const s = stage('L’après-midi et la soirée, de une heure à minuit', [f('M0 0h84v66h-84z', LIGHT), f('M84 0h32v66h-32z', '#fbe0cf'), f('M116 0h84v66h-84z', '#8f95c9'), ...sun(30, 20, 8), moon(176, 20, 8), star(132, 16, 4), star(152, 32, 3), ...Array.from({ length: 12 }, (_, i) => t(X(i + 1), 104, 8, String(i + 1), '#5a6078')), l('M8 90H192', GREY, 2)]), b = board();
  const bar = actor([f('M0-10h1v10h-1z', NAVY)], X(2), 90), who = actor([...haru(), box(-15, -13, 30, 5, BROWN, 2), f('M-9-13l9 3 9-3v-9l-9 3-9-3z', WHITE)], 100, 80, 0.9);
  s.add(bar, who);
  let from = 2, to = 4, mode: 'clock' | 'span' = start === 'span' ? 'span' : 'clock';
  const first = slider('Début', [1, 11, from], (v) => { from = v; if (to <= from) { to = from + 1; last.set(to); } draw(); }, 'Début'), last = slider('Fin', [2, 12, to], (v) => { to = v; if (from >= to) { from = to - 1; first.set(from); } draw(); }, 'Fin');
  const draw = (): void => {
    bar.to(X(from), 90); bar.el.style.transform = `translate(${X(from)}px, 90px) scale(${X(to) - X(from)}, 1)`; who.to((X(from) + X(to)) / 2, 80);
    b.say(durationLine(from, to, mode), [4, 7, 9].some((n) => (mode === 'clock' ? n === from || n === to : n === to - from)) ? 'Attention à 4, 7 et 9 : よ, しち, く.' : null);
  };
  draw();
  return [s.el, b.el, first.el, last.el, segments('Façon de le dire', ['から… まで', '時間[じかん]'], mode === 'clock' ? 'から… まで' : '時間[じかん]', (n) => { mode = n === 'から… まで' ? 'clock' : 'span'; draw(); })];
};

/** Le temps passe sous le doigt : la tasse se vide, la lettre s'écrit, et le verbe change. */
const moment: Make = (start) => {
  const s = stage('Une action, du début à la fin', [GROUND]), b = board();
  const moods = { before: actor(haru('smile')), now: actor(haru('laugh')), after: actor(haru('sleep')) }, who = actor([], 58, 94, 1.15, moods.before, moods.now, moods.after);
  const coffee = actor([f('M-16-31h32l-4 27h-24z', '#9a6b45')]), steam = actor([l('M-7-46q-5-5 0-10M5-46q-5-5 0-10', GREY, 3)]);
  const slices = [-15, -5, 5, 15].map((x) => actor([f(`M${x - 5}-2v-22h10v22z`, '#fbe3b5'), f(`M${x - 5}-15h10v5h-10z`, PEACH), f(`M${x - 5}-29h10v7h-10z`, WHITE), c(x, -31, 3, RED)]));
  const lines = [-38, -30, -22, -14].map((y) => actor([l('M1 0h31', NAVY, 2.5)], -17, y)), pen = actor(pencil(0, -18, 40).slice(1), 0, 0, 0.6);
  const things: Record<Build, Actor> = {
    coffee: actor([l('M18-26q14 0 12 10t-14 8', WHITE, 5), f('M-21-36h42l-5 34h-32z', WHITE), e(0, 0, 28, 4, GREY)], 0, 0, 1.15, coffee, steam),
    cake: actor([e(0, 0, 30, 4, GREY)], 0, 0, 1.15, ...slices), letter: actor([box(-24, -48, 48, 48, WHITE, 3)], 0, 0, 1.15, ...lines, pen),
  };
  s.add(who, actor([], 136, 94, 1, ...Object.values(things)));
  let id: Build = 'coffee', p = 0, noun = start === 'noun', shown = '';
  const phase = (): When => (p < 12 ? 'before' : p > 88 ? 'after' : 'now');
  const draw = (): void => {
    const now = phase(), k = Math.min(1, Math.max(0, (p - 12) / 76));
    coffee.el.style.transform = `scale(1, ${1 - k})`; steam.show(k < 0.5);
    slices.forEach((x, i) => x.show(k < (4 - i) / 4 - 0.001));
    lines.forEach((x, i) => { x.el.style.transform = `translate(-17px, ${-38 + i * 8}px) scale(${Math.min(1, Math.max(0, k * 4 - i))}, 1)`; });
    const row = Math.min(3, Math.floor(k * 4)), along = k >= 1 ? 1 : k * 4 - row;
    pen.to(-18 + along * 32, -38 + row * 8).show(now === 'now');
    for (const w of ['before', 'now', 'after'] as const) moods[w].show(w === now);
    for (const x of BUILDS) things[x.id].show(x.id === id);
    const key = `${id}${now}${noun}`;
    if (key !== shown) { shown = key; b.say(whenLine(id, now, noun)); }
  };
  draw();
  const time = slider('Le temps qui passe', [0, 100, 0], (v) => { p = v; draw(); });
  return [s.el, b.el, h('div', { class: 'time' }, time.el, h('div', { class: 'time-names', 'aria-hidden': 'true' }, ...Object.values(WHEN).map((w) => jp(w)))),
    segments('Façon de le dire', ['Une phrase', 'Devant un nom'], noun ? 'Devant un nom' : 'Une phrase', (n) => { noun = n === 'Devant un nom'; draw(); }),
    chips('Action', BUILDS.map((x) => ({ id: x.id, name: conjugate(x.verb, 'masu').jp })), id, (x) => { id = x; draw(); })];
};

/** Le chien et le chat grandissent à tour de rôle. */
const comparer: Make = (start) => {
  const s = stage('Un chien et un chat', [GROUND]), b = board(), d = actor(dog(0, 0, 1), 58, 94), k = actor(cat(), 142, 94);
  s.add(d, k);
  let v = 1, asked = start === 'asked';
  const draw = (): void => { d.to(58, 94, 0.88 + v * 0.17); k.to(142, 94, 1.32 - v * 0.26); b.say(compareLine(v, asked), asked ? 'ねこと いぬと どちらが 大[おお]きいですか。' : v ? 'より suit celui qui sert de repère.' : 'À égalité, on ne choisit pas.'); };
  draw();
  return [s.el, b.el, slider('Du chat le plus grand au chien le plus grand', [-3, 3, v], (x) => { v = x; draw(); }).el,
    segments('Façon de le dire', ['より', 'の ほうが'], asked ? 'の ほうが' : 'より', (n) => { asked = n !== 'より'; draw(); })];
};

/** Un même paysage, au fil des saisons, puis du matin et de la nuit. */
const devenir: Make = () => {
  const s = stage('Un arbre et une rue'), b = board();
  const sky = actor([f('M0 0h200v112h-200z', LIGHT)]), hill = actor([e(100, 112, 130, 26, SAGE)]), light = actor(sun(0, 0, 11), 166, 24), night = actor([moon(166, 24, 11), star(30, 18, 4), star(96, 12, 3), star(122, 34, 3)]);
  const leaf = [[-15, -46, 17], [15, -46, 17], [0, -60, 19]].map(([x, y, r]) => actor([c(x!, y!, r!, GREEN)])), tree = actor([l('M0 0v-34M0-22l-10-14M0-24l10-14', BROWN, 7)], 50, 97, 1, ...leaf);
  const panes = actor([f('M-18-24h8v8h-8zM10-24h8v8h-8z', YELLOW)]), home = actor([...house(0, 0, 0.9), f('M-18-24h8v8h-8zM10-24h8v8h-8z', WHITE)], 146, 98, 1, panes);
  const flakes = actor([[18, 20], [40, 60], [82, 26], [98, 66], [120, 18], [186, 50], [70, 8], [176, 12]].map(([x, y]) => snow(x!, y!, 5))), petals = actor([[28, 78], [74, 70], [84, 88], [36, 34], [62, 50], [50, 28], [44, 46]].map(([x, y]) => c(x!, y!, 2.6, '#fff')));
  const people = actor([], 0, 0, 1, actor(haru('laugh'), 90, 106, 0.6), actor(yuki('laugh'), 110, 108, 0.6), actor(person(0, -40, PEACH, 'smile'), 186, 107, 0.6));
  s.add(sky, light, night, hill, tree, home, flakes, petals, people);
  const LOOK: Record<Season, { sky: string; hill: string; leaf: string }> = { haru: { sky: '#e4eefc', hill: '#cfe3c4', leaf: '#f6c3cf' }, natsu: { sky: '#cfe4fb', hill: '#a9cf9a', leaf: '#7fae6c' }, aki: { sky: '#f6eadd', hill: '#e3cfa4', leaf: '#e2915a' }, fuyu: { sky: '#e3e6f1', hill: '#ffffff', leaf: '#eef1f8' }, asa: { sky: '#fdeede', hill: '#cfe3c4', leaf: GREEN }, yoru: { sky: '#4f568f', hill: '#7f9a86', leaf: '#5f8467' } };
  const paint = (a: Actor, color: string): void => { (a.el.firstElementChild as SVGElement).style.fill = color; };
  let id: Season = one(SEASONS);
  const draw = (): void => {
    const look = LOOK[id], dark = id === 'yoru', x = seasonLine(id);
    paint(sky, look.sky); paint(hill, look.hill); leaf.forEach((y) => paint(y, look.leaf));
    light.show(!dark && id !== 'fuyu').to(166, id === 'asa' ? 40 : 24, id === 'natsu' ? 1.35 : 1); night.show(dark); flakes.show(id === 'fuyu'); petals.show(id === 'haru'); people.show(id === 'asa'); panes.show(dark);
    b.say(x, h('span', { class: 'becomes' }, jp(x.from), h('span', { role: 'img', 'aria-label': 'devient' }, '→'), h('span', {}, jp(x.to, 'stem'), jp(x.end, 'ending'))));
  };
  draw();
  return [s.el, b.el, chips('Moment', SEASONS.map((x) => ({ id: x.id, name: x.jp })), id, (x) => { id = x; draw(); })];
};

/** Juger à l'œil, essayer, puis en parler au passé. */
const air: Make = () => {
  const s = stage('Quelqu’un devant un objet', [GROUND]), b = board();
  const FACES: Record<Taste, [Mood, Mood, Mood]> = { cake: ['love', 'laugh', 'smile'], bag: ['worry', 'yuck', 'smile'], test: ['worry', 'yuck', 'laugh'] };
  const moods = [...new Set(Object.values(FACES).flat())].map((m) => [m, actor(haru(m))] as const), who = actor([], 62, 94, 1.15, ...moods.map(([, a]) => a));
  const sweat = actor([drop(-20, -50, 3), drop(20, -54, 3), drop(24, -40, 2.4)], 62, 94, 1.1), shine = actor([star(-26, -34, 6), star(27, -40, 7), star(20, -8, 4)]);
  const whole = actor(cake(0, 0)), bitten = actor([f('M-18 0v-18h16l4 5-3 5 5 4-2 4z', '#fbe3b5'), f('M-18-12h20l-2 5h-18z', PEACH), f('M-18-18q0-6 6-6h8l2 6z', WHITE), e(0, 2, 26, 3, GREY)]), plate = actor([e(0, 2, 26, 3, GREY), c(-7, -2, 1.6, '#e2c09a'), c(5, -1, 1.3, '#e2c09a')]);
  const load = actor([l('M-9-30q0-13 9-13t9 13', DARK, 5), box(-21, -32, 42, 32, PEACH, 8), box(-13, -16, 26, 12, '#d97f5b', 4)]), blank = actor([box(-19, -46, 38, 46, WHITE, 2), t(0, -28, 15, '？', RED), l('M-12-18h24M-12-11h24', PALE, 2.5)]), half = actor([box(-19, -46, 38, 46, WHITE, 2), l('M-12-36h24M-12-29h14', NAVY, 2.5), l('M-12-18h24M-12-11h24', PALE, 2.5), ...pencil(4, -32, 34).slice(1)]), done = actor([box(-19, -46, 38, 46, WHITE, 2), l('M-12-36h24M-12-29h24M-12-22h24', NAVY, 2.5), tick(2, -9, 7)]);
  s.add(sweat, who, actor([], 136, 94, 1.2, shine, whole, bitten, plate, load, blank, half, done));
  const SHOWN: Record<Taste, Actor[]> = { cake: [whole, bitten, plate], bag: [load, load, load], test: [blank, half, done] };
  let id: Taste = 'cake', step: 0 | 1 | 2 = 0;
  const acts = h('div');
  const draw = (): void => {
    const now = SHOWN[id][step]!, mood = FACES[id][step];
    for (const a of [whole, bitten, plate, load, blank, half, done]) a.show(a === now);
    for (const [m, a] of moods) a.show(m === mood);
    load.to(0, id === 'bag' && step === 1 ? -20 : 0); shine.show(id === 'cake' && !step); sweat.show(id !== 'cake' && step === 1);
    b.say(tasteLine(id, step), ['À l’œil, sans avoir essayé.', 'J’essaie : maintenant, je sais.', 'C’est fini : l’adjectif passe au passé.'][step]!);
  };
  const steps = (): void => { const names: readonly string[] = TASTES.find((x) => x.id === id)!.acts; acts.replaceChildren(segments('Étape', names, names[step]!, (n) => { step = names.indexOf(n) as 0; draw(); })); };
  steps(); draw();
  return [s.el, b.el, acts, chips('Objet', TASTES, id, (x) => { id = x; step = 0; steps(); draw(); })];
};

/** ます tombe, le son change, la fin arrive. On devine d'abord. */
const machine: Make = (start) => {
  const NAMES: Record<string, SoundForm> = { て: 'te', ない: 'nai', た: 'ta', Dictionnaire: 'dictionary' };
  let form: SoundForm = (Object.values(NAMES).includes(start as SoundForm) ? start : 'te') as SoundForm, i = 0, timers: number[] = [];
  const track = h('div', { class: 'machine' }), note = h('div', { class: 'demo-say', 'aria-live': 'polite' }), go = h('div', { class: 'pair-buttons one' });
  const load = (): void => {
    timers.forEach(clearTimeout); timers = [];
    const v = VERBS[i]!, x = buildSteps(v, form), cell = (cls: string, ...inside: Child[]): HTMLElement => h('span', { class: cls }, ...inside);
    track.className = 'machine';
    track.replaceChildren(...[x.keep ? cell('keep', jp(x.keep)) : null, x.from ? cell(`turn${x.from === x.to ? ' same' : ''}`, jp(x.from), jp(x.to)) : null, cell(`tail${x.end ? '' : ' none'}`, jp('ます'), x.end ? jp(x.end) : null)].filter((n): n is HTMLElement => !!n));
    note.replaceChildren(h('div', {}, h('p', { class: 'fr' }, v.fr), h('p', { class: 'hint' }, 'Devine le résultat, puis lance la machine.')));
    const run = button('btn primary', () => {
      const made = conjugate(v, form).jp;
      const wait = calm() ? 0 : 480;
      ['fall', 'flip', 'land'].forEach((c, n) => timers.push(window.setTimeout(() => track.classList.add(c), n * wait)));
      timers.push(window.setTimeout(() => note.replaceChildren(h('div', {}, h('p', { class: 'model' }, jp(made)), h('p', {}, mixed(x.why))), sayButton(made)), wait * 3));
      go.replaceChildren(button('btn primary', () => { i = (i + 1) % VERBS.length; load(); }, 'Verbe suivant'));
    }, 'Transformer');
    go.replaceChildren(run);
  };
  load();
  return [track, note, go, segments('Forme voulue', Object.keys(NAMES), Object.entries(NAMES).find(([, f2]) => f2 === form)![0], (n) => { form = NAMES[n]!; load(); })];
};

const MAKE: Record<string, Make> = { positions, distance, voyage, aller, cadeau, duree, machine, moment, comparer, devenir, air };
/** Une animation, prête à être placée dans une règle ou sur sa page. */
export function demoView(id: DemoId): HTMLElement {
  const { demo, start } = demoOf(id)!;
  return h('div', { class: 'demo', 'data-demo': demo.id }, ...MAKE[demo.id]!(start));
}

/** `#animations` : toutes, dans l'ordre du cours. `#animations/<id>` : une seule, avec les règles qu'elle montre. */
export function demosScreen(store: AppStore): Screen {
  const rules = (d: Demo) => store.library.grammar.filter((g) => g.item.demo?.split('-')[0] === d.id);
  const id = location.hash.split('/')[1], open = DEMOS.find((d) => d.id === id);
  if (open) return { el: h('main', { class: 'page' }, heading(open.name), h('p', { class: 'hint' }, mixed(`${open.about}.`)), h('section', { class: 'card' }, demoView(open.id as DemoId)),
    ...(rules(open).length ? [h('h2', {}, 'Les règles'), h('div', { class: 'card rows' }, ...rules(open).map((g) => h('a', { class: 'fold go', href: `#cours/${g.lesson.key}/grammaire/${g.item.id}` }, h('span', { class: 'fold-title' }, mixed(g.item.title.split(' : ')[0]!)), h('span', { class: 'hint' }, lessonName(g.lesson.lesson)))))] : [])) };
  return { el: h('main', { class: 'page' }, heading('Animations'), h('p', { class: 'hint' }, 'Touche, déplace, et regarde la phrase changer.'),
    h('ul', { class: 'card rows refs signed' }, ...DEMOS.map((d) => h('li', {}, h('a', { href: `#animations/${d.id}` }, h('span', { class: 'bit long tint-0', 'aria-hidden': 'true' }, jp(d.sign)),
      h('span', {}, h('strong', {}, d.name), ' ', h('small', {}, mixed(d.about)))))))) };
}
