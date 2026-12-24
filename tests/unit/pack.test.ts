import { describe, expect, it } from 'vitest';
import { FileError, parseFile } from '../../src/domain/files';
import { PackSchema, withoutFurigana } from '../../src/domain/pack';
import { demoRaw, demoText, dureesRaw } from '../helpers';

const parse = (o: unknown) => parseFile(JSON.stringify(o));

describe('fichier de leçons', () => {
  it('accepte la leçon d’essai', () => {
    const f = parseFile(demoText);
    expect(f.kind).toBe('pack');
  });
  it('explique où se trouve l’erreur', () => {
    const p = demoRaw(); p.lessons[0].vocab[0].fr = '';
    expect(() => parse(p)).toThrow(FileError);
    expect(() => parse(p)).toThrow(/lessons.*vocab.*fr/);
  });
  it.each([
    ['identifiant en double', (p: any) => { p.lessons[0].vocab[1].id = 'iku'; }],
    ['particule hors de la phrase', (p: any) => { p.lessons[0].sentences[0].particle = 12; }],
    ['verbe dans le mauvais groupe', (p: any) => { p.lessons[0].vocab[0].group = 'ichidan'; }],
    ['champ inconnu', (p: any) => { p.lessons[0].html = '<b>'; }],
    ['version future', (p: any) => { p.version = 2; }],
  ])('refuse : %s', (_n, breakIt) => {
    const p = demoRaw(); breakIt(p);
    expect(() => parse(p)).toThrow(FileError);
  });
  it('une règle peut enseigner une forme d’adjectif, une leçon les durées', () => {
    expect(parse(dureesRaw()).kind).toBe('pack');
    const wrong = dureesRaw(); wrong.lessons[1].grammar[0].adj = 'futur'; expect(() => parse(wrong)).toThrow(FileError);
    const off = dureesRaw(); off.lessons[1].spans = false; expect(() => parse(off)).toThrow(FileError);
  });
});

describe('buts d’une leçon', () => {
  const withGoals = (goals: unknown) => { const p = demoRaw(); p.lessons[0].goals = goals; return PackSchema.safeParse(p); };
  const good = { say: 'Dire son envie', rule: 'tai', jp: 'みずを 飲[の]みたいです。', key: '飲[の]みたい', fr: 'J’aimerais boire de l’eau' };
  it('une phrase modèle, ou des lignes à comparer', () => {
    expect(withGoals([good, { say: 'Montrer', rows: [{ label: 'Près de moi', jp: 'これ' }, { label: 'Groupe 1', jp: '飲[の]みます', stem: '飲[の]ま', end: 'ない' }] }]).success).toBe(true);
  });
  it.each([
    ['sans phrase ni lignes', { say: 'Vide' }], ['phrase sans traduction', { ...good, fr: undefined }], ['mot surligné absent de la phrase', { ...good, key: 'たべたい' }],
    ['règle introuvable', { ...good, rule: 'nulle' }], ['terminaison sans base', { say: 'x', rows: [{ label: 'a', jp: 'b', end: 'ない' }] }], ['mot surligné sans phrase', { say: 'x', key: 'a', rows: [{ label: 'a', jp: 'b' }] }],
  ])('refuse : %s', (_nom, goal) => { expect(withGoals([goal]).success).toBe(false); });
  it('les furigana y sont vérifiés comme ailleurs', () => {
    const p = demoRaw(); p.lessons[0].goals = [{ ...good, jp: '水を 飲[の]みたいです。' }];
    expect(withoutFurigana(p)).toEqual(['gare › goals › 0 › jp : 水を 飲[の]みたいです。']);
  });
});
