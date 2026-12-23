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
    ['identifiant en double', (p: any) => { p.lessons[0].vocab[1].id = 'iku'; }],
    ['particule hors de la phrase', (p: any) => { p.lessons[0].sentences[0].particle = 12; }],
    ['verbe dans le mauvais groupe', (p: any) => { p.lessons[0].vocab[0].group = 'ichidan'; }],
    ['champ inconnu', (p: any) => { p.lessons[0].html = '<b>'; }],
    ['version future', (p: any) => { p.version = 2; }],
  ])('refuse : %s', (_n, breakIt) => {
    const p = demoRaw(); breakIt(p);
    expect(() => parse(p)).toThrow(FileError);
  });
});
