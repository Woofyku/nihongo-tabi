import { describe, expect, it } from 'vitest';
import { GARMENTS, garmentNamed, makeGarmentQuiz, makeWearQuiz } from '../../src/domain/clothes';
import { DUEL_LENGTH, codeIn, duelQuestions, outcome, readView, roundLine, seconds, type DuelView } from '../../src/domain/duel';
import type { Choice } from '../../src/domain/exercises';
import { isQuestion } from '../../deploy/defi/relais.mjs';

const q = (prompt: string, more: Partial<Choice> = {}): Choice => ({ ask: 'Quoi ?', prompt, options: ['a', 'b'], answer: 'a', explain: 'a.', ...more });
const side = (x: Partial<DuelView['me']> = {}): DuelView['me'] => ({ score: 0, here: true, answered: true, again: false, ...x });
const view = (x: object = {}): string => JSON.stringify({ phase: 'question', game: 1, index: 0, total: 10, left: 1000, limit: 20000, me: side(), them: side(), question: q('x'), ...x });

describe('les questions du défi', () => {
  it('dix au plus, sans doublon, sans écoute', () => {
    const all = [...Array.from({ length: 30 }, (_, i) => q(`p${i % 15}`)), q('son', { say: 'おと' })];
    const picked = duelQuestions(all, Math.random);
    expect(picked).toHaveLength(DUEL_LENGTH);
    expect(new Set(picked.map((x) => x.prompt)).size).toBe(DUEL_LENGTH);
    expect(duelQuestions([q('son', { say: 'おと' })], Math.random)).toEqual([]);
  });
  it('le relais accepte ce que le site envoie', () => {
    const sent = duelQuestions([...GARMENTS.map((g) => makeWearQuiz(g, Math.random)), ...GARMENTS.map((g) => makeGarmentQuiz(g, 'jp', Math.random))], Math.random, 30);
    expect(sent).toHaveLength(30);
    for (const x of sent) { expect(isQuestion(JSON.parse(JSON.stringify(x)))).toBe(true); expect(x.photos ?? [x.photo]).not.toContain(undefined); }
  });
});

describe('ce qui arrive du relais est vérifié', () => {
  it('un état juste passe, et ce qui est en trop disparaît', () => { expect(readView(view({ extra: 1 }))).not.toHaveProperty('extra'); expect(readView(view())!.phase).toBe('question'); });
  it.each([['pas du JSON', '{'], ['phase inconnue', view({ phase: 'x' })], ['réponse absente des choix', view({ question: q('x', { answer: 'z' }) })], ['dessin inconnu', view({ question: { ...q('x'), scene: '../x' } })],
    ['vêtement inconnu', view({ question: { ...q('x'), photo: 'x' } })], ['texte immense', view({ question: q('x'.repeat(301)) })], ['heure folle', view({ question: { ...q('x'), clock: { h: 99, m: 0 } } })]])('%s', (_n, raw) => expect(readView(raw)).toBeUndefined());
});

describe('le code', () => {
  it.each([['4721', '4721'], [' 4721 ', '4721'], ['Défi, code 4721 : https://hiori.exemple.fr/#exercices/defi/4721', '4721'], ['472', undefined], ['47210', undefined], ['', undefined], ['abcd', undefined]])('« %s »', (typed, code) => expect(codeIn(typed)).toBe(code));
});

describe('ce que l’on dit de la manche', () => {
  const ok = (ms: number, gain: number) => side({ ok: true, choice: 'a', ms, gain }), no = side({ ok: false, choice: 'b', ms: 900 }), late = side({ answered: false });
  it.each([
    [ok(1200, 2), ok(2000, 1), 'Juste tous les deux, et tu as été plus rapide de 0,8 s'], [ok(2000, 1), ok(1980, 2), 'Juste tous les deux, l’autre a été plus rapide de 0,1 s'],
    [ok(900, 2), ok(900, 2), 'Juste tous les deux, exactement en même temps'], [ok(1500, 2), no, 'Juste en 1,5 s, et l’autre s’est trompé'], [ok(1500, 2), late, 'Juste en 1,5 s, et l’autre n’a pas répondu'],
    [no, ok(1500, 2), 'Pas encore. L’autre a trouvé en 1,5 s'], [late, no, 'Temps écoulé. L’autre non plus'],
  ])('%#', (me, them, line) => expect(roundLine({ me, them })).toBe(line));
  it('le résultat', () => { expect([[3, 1], [1, 3], [2, 2]].map(([a, b]) => outcome({ me: side({ score: a! }), them: side({ score: b! }) }))).toEqual(['Gagné !', 'Perdu', 'Égalité']); expect(outcome({ me: side({ score: 1 }), them: null })).toBe('Gagné !'); expect(seconds(1249)).toBe('1,2 s'); });
});

describe('les images des vêtements', () => {
  it('un mot du cours trouve sa photo, en kanji comme en hiragana', () => { expect(garmentNamed('帽子[ぼうし]')).toBe('boushi'); expect(garmentNamed('ぼうし')).toBe('boushi'); expect(garmentNamed('いぬ')).toBeUndefined(); });
  it('en français, une photo par réponse, dans le même ordre', () => {
    for (const g of GARMENTS) { const c = makeGarmentQuiz(g, 'jp', Math.random); expect(c.photos!.map((id) => GARMENTS.find((x) => x.id === id)!.fr)).toEqual(c.options); expect(c.photo).toBeUndefined(); }
  });
  it('à trouver en japonais, seule la chose demandée est montrée', () => { const c = makeGarmentQuiz(GARMENTS[0]!, 'fr', Math.random); expect(c.photo).toBe(GARMENTS[0]!.id); expect(c.photos).toBeUndefined(); });
});
