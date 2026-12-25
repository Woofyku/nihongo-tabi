import { describe, expect, it } from 'vitest';
import { PackSchema, type LessonData } from '../../src/domain/pack';
import { pointsOf, signOf } from '../../src/domain/plan';
import { toSurface } from '../../src/domain/japanese';
import { demoRaw } from '../helpers';

const rule = (id: string, title: string) => ({ id, title, summary: 'x', examples: [] });
const lesson = (goals: unknown[], grammar: unknown[]): LessonData => ({ ...demoRaw().lessons[0], goals, grammar }) as LessonData;

describe('plan d’une leçon', () => {
  it('les buts d’abord, dans l’ordre, puis les règles qu’aucun but ne cite', () => {
    const l = lesson([{ say: 'Boire', jp: 'の', fr: 'x', rule: 'b' }, { say: 'Lire', rows: [{ label: 'x', jp: 'あ' }] }], [rule('a', '〜か : question'), rule('b', '〜を : objet')]);
    expect(pointsOf(l).map((p) => [p.id, p.goal?.say, p.rule?.id])).toEqual([['b', 'Boire', 'b'], ['but-2', 'Lire', undefined], ['a', undefined, 'a']]);
  });
  it('deux buts sur la même règle ont chacun leur page, et gardent la règle', () => {
    const l = lesson([{ say: 'Un', jp: 'の', fr: 'x', rule: 'a' }, { say: 'Deux', jp: 'の', fr: 'x', rule: 'a' }], [rule('a', '〜か : question')]);
    expect(pointsOf(l).map((p) => [p.id, p.rule?.id])).toEqual([['a', 'a'], ['but-2', 'a']]);
  });
  it('sans but, une page par règle ; sans rien, aucun point', () => {
    expect(pointsOf(lesson([], [rule('a', 'x'), rule('b', 'y')])).map((p) => p.id)).toEqual(['a', 'b']);
    expect(pointsOf(lesson([], []))).toEqual([]);
  });
});

describe('le signe d’une tuile', () => {
  const sign = (goal: object | undefined, title?: string) => toSurface(signOf({ id: 'x', ...(goal ? { goal: { say: 'x', ...goal } as never } : {}), ...(title ? { rule: rule('r', title) as never } : {}) }));
  it('celui que donne la leçon passe avant tout', () => expect(sign({ sign: 'て', jp: 'のんで', fr: 'x', key: 'で' }, '〜て : x')).toBe('て'));
  it('sinon le début de la règle, s’il est court et tout en japonais', () => {
    expect(sign({ jp: 'たべる まえに', fr: 'x', key: 'まえに' }, '〜前[まえ]に : avant de')).toBe('〜前に');
    expect(sign({ jp: 'x', fr: 'x' }, '〜て います (2) : un état')).toBe('〜て います');
  });
  it('sinon le mot surligné, avec 〜 quand il se colle à un autre', () => {
    expect(sign({ jp: 'パリに いきます', fr: 'x', key: 'に' }, 'lieu + に : la destination')).toBe('〜に');
    expect(sign({ jp: 'x', fr: 'x', key: '一週間[いっしゅうかん]に 二回[にかい]' }, 'Combien de fois')).toBe('一週間に 二回');
  });
  it('sinon la dernière étape de la première ligne', () => {
    expect(sign({ rows: [{ label: 'x', jp: '飲[の]みます', stem: '飲[の]', end: 'む' }] }, 'La forme du dictionnaire')).toBe('飲む');
    expect(sign({ rows: [{ label: 'x', jp: '四時[よじ]' }] })).toBe('四時');
  });
  it('une règle sans but : son titre, ou le japonais qu’il contient', () => {
    expect(sign(undefined, '〜ません : je ne fais pas')).toBe('〜ません');
    expect(sign(undefined, 'lieu + に 送[おく]ります : envoyer')).toBe('〜に 送ります');
    expect(sign(undefined, 'Lire la date')).toBe('');
  });
});

it('un but peut porter son signe dans le fichier de leçon', () => {
  const p = demoRaw(); p.lessons[0].goals[0].sign = '〜たい';
  expect(PackSchema.parse(p).lessons[0]!.goals![0]!.sign).toBe('〜たい');
});
