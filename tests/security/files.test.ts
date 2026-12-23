import { describe, expect, it } from 'vitest';
import { FileError, MAX_FILE_BYTES, parseFile } from '../../src/domain/files';
import { demoRaw, demoText } from '../helpers';

describe('fichiers piégés', () => {
  it.each(['', 'null', '[]', '42', '"x"', '{', '<html>', '{}', '{"format":"autre"}'])('refuse proprement %j', (t) => {
    expect(() => parseFile(t)).toThrow(FileError);
  });
  it('refuse un fichier trop lourd avant de le lire', () => {
    expect(() => parseFile(' '.repeat(MAX_FILE_BYTES + 1))).toThrow(/trop lourd/);
  });
  it.each(['__proto__', 'constructor', 'prototype'])('refuse la pollution de prototype par %s', (key) => {
    const t = demoText.replace('"id": "demo"', `"id": "demo", "${key}": {"polluted": true}`);
    expect(() => parseFile(t)).toThrow(FileError);
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
  });
  it('refuse la clé __proto__ même au fond des cartes', () => {
    const t = '{"format":"nihongo-tabi-save","version":1,"save":{"cards":{"__proto__":{}}}}';
    expect(() => parseFile(t)).toThrow(/clé interdite/);
  });
  it.each(['../x', 'a/b', 'a b', '<img>', 'x'.repeat(65)])('refuse l’identifiant %s', (id) => {
    const p = demoRaw(); p.id = id;
    expect(() => parseFile(JSON.stringify(p))).toThrow(FileError);
  });
  it('refuse les caractères invisibles qui inversent le texte', () => {
    const p = demoRaw(); p.title = 'abc\u202Edef';
    expect(() => parseFile(JSON.stringify(p))).toThrow(FileError);
  });
  it('refuse les listes et textes démesurés', () => {
    const p = demoRaw(); p.title = 'x'.repeat(5000);
    expect(() => parseFile(JSON.stringify(p))).toThrow(FileError);
    const q = demoRaw(); q.lessons = Array(500).fill(q.lessons[0]);
    expect(() => parseFile(JSON.stringify(q))).toThrow(FileError);
  });
  it('un JSON très imbriqué ne fait pas planter le jeu', () => {
    expect(() => parseFile('['.repeat(200_000) + ']'.repeat(200_000))).toThrow(FileError);
  });
  it('analyse vite un texte conçu pour ralentir (ReDoS)', () => {
    const p = demoRaw(); p.lessons[0].summary = '飲['.repeat(900);
    const t0 = performance.now();
    try { parseFile(JSON.stringify(p)); } catch { /* refus accepté */ }
    expect(performance.now() - t0).toBeLessThan(500);
  });
});
