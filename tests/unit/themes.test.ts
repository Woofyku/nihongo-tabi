import { readFileSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { newSave, SaveSchema, THEMES } from '../../src/domain/progress';

const signs = new Set(readFileSync('tools/signes.txt', 'utf8').match(/[一-鿿]/g));
const missing = (text: string): string[] => [...new Set(text.match(/[一-龥]/g) ?? [])].filter((c) => !signs.has(c));

describe('thèmes', () => {
  it('on commence avec la charte d’origine ; une sauvegarde d’avant la garde aussi', () => {
    const save = newSave(new Date());
    expect(save.settings.theme).toBe('base');
    const before = { furigana: true, slow: false, fade: true };
    expect(SaveSchema.parse({ ...save, settings: before }).settings.theme).toBe('base');
  });
  it('un thème inconnu est refusé', () => {
    const save = newSave(new Date());
    for (const theme of THEMES) expect(SaveSchema.parse({ ...save, settings: { ...save.settings, theme } }).settings.theme).toBe(theme);
    expect(SaveSchema.safeParse({ ...save, settings: { ...save.settings, theme: '../autre' } }).success).toBe(false);
  });
  it('les polices ont tous les kanji de la leçon d’essai et du site (tools/polices.py)', () => {
    expect(missing(readFileSync('content/demo.tabi.json', 'utf8'))).toEqual([]);
    const code = ['src/domain', 'src/ui'].flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(`${d}/${f}`, 'utf8'))).join('');
    expect(missing(code)).toEqual([]);
  });
  it('chaque thème a sa feuille, sans rien demander à un autre site, et ne touche pas à la charte d’origine', () => {
    for (const theme of THEMES.filter((t) => t !== 'base')) {
      const css = readFileSync(`src/themes/${theme}.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      expect(css).not.toMatch(/https?:|@import/);
      // Hors des polices, tout est sous l'attribut du thème.
      const top = css.replace(/@font-face\s*\{[^}]*\}/g, '').replace(/\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}/g, '{}').split('{}').map((s) => s.trim()).filter(Boolean);
      expect(top).toEqual([`:root[data-theme=${theme}]`]);
      for (const [, file] of css.matchAll(/url\("\.\/([^"]+)"\)/g)) expect(statSync(`src/themes/${file}`).size).toBeLessThan(180 * 1024);
    }
  });
});
