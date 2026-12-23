import { describe, expect, it } from 'vitest';
import { FileError, parseFile } from '../../src/domain/files';
import { demoRaw, demoText } from '../helpers';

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
    ['quête vers une phrase absente', (p: any) => { p.lessons[0].quests[0].steps[1].sentence = 'nope'; }],
    ['conjugaison d’un nom', (p: any) => { p.lessons[0].quests[0].steps[0].vocab = 'eki'; }],
    ['bonne réponse hors des choix', (p: any) => { p.lessons[0].quests[2].steps[0].answer = 9; }],
    ['notion absente', (p: any) => { p.lessons[0].quests[0].teaches = 'nope'; }],
    ['deux quêtes au même endroit', (p: any) => { p.lessons[0].quests[1].slot = 1; }],
    ['identifiant en double', (p: any) => { p.lessons[0].vocab[1].id = 'iku'; }],
    ['particule hors de la phrase', (p: any) => { p.lessons[0].sentences[0].particle = 12; }],
    ['exercice de particule sans particule', (p: any) => { delete p.lessons[0].sentences[0].particle; }],
    ['verbe dans le mauvais groupe', (p: any) => { p.lessons[0].vocab[0].group = 'ichidan'; }],
    ['champ inconnu', (p: any) => { p.lessons[0].html = '<b>'; }],
    ['version future', (p: any) => { p.version = 2; }],
  ])('refuse : %s', (_n, breakIt) => {
    const p = demoRaw(); breakIt(p);
    expect(() => parse(p)).toThrow(FileError);
  });
});
