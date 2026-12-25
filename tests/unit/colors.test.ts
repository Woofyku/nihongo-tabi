import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../../src/style.css', import.meta.url), 'utf8');
const value = (block: string, name: string): string => new RegExp(`--${name}: (#[0-9a-f]{6})`).exec(block)![1]!;
const root = css.slice(css.indexOf(':root {')), tones = [...css.matchAll(/\.tone-(\d) \{([^}]+)\}/g)];
const light = (hex: string): number => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i]!, 0);
const contrast = (a: string, b: string): number => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m) as [number, number]; return (x + 0.05) / (y + 0.05); };

describe('couleurs des lieux : le texte reste lisible partout', () => {
  it('cinq couleurs', () => { expect(tones.map((t) => t[1])).toEqual(['0', '1', '2', '3', '4']); });
  it.each(tones.map((t) => [t[1]!, t[2]!]))('couleur %s', (_, tone) => {
    const page = value(root, 'page'), soft = value(root, 'card'), [on, tint, deep] = ['on', 'tint', 'deep'].map((n) => value(tone, n)) as [string, string, string];
    for (const back of [page, soft, tint, deep]) expect(contrast(on, back), `on sur ${back}`).toBeGreaterThanOrEqual(4.5);
    for (const [name, backs] of [['ink', [page, soft, tint, deep]], ['quiet', [page, soft, tint, deep]], ['muted', [page, soft, tint]]] as const) for (const back of backs) expect(contrast(value(root, name), back), `${name} sur ${back}`).toBeGreaterThanOrEqual(4.5);
    expect(contrast(value(root, 'accent'), tint), 'lien de retour').toBeGreaterThanOrEqual(4.5);
  });
});
