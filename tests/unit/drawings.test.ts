import { expect, it } from 'vitest';
import { ACTION_SCENES, ADJ_SCENES, COUNTER_SCENES } from '../../src/domain/pack';
import type { Shape } from '../../src/ui/dom';
import { action } from '../../src/ui/actions';
import { drawing } from '../../src/ui/drawings';
import { tally } from '../../src/ui/tallies';

const all: [string, () => Shape[]][] = [...ADJ_SCENES.map((id): [string, () => Shape[]] => [id, () => drawing(id)]), ...ACTION_SCENES.map((id): [string, () => Shape[]] => [id, () => action(id)]), ...COUNTER_SCENES.map((id): [string, () => Shape[]] => [id, () => tally(id)])];
it.each(all)('dessin %s : tracés valides, sans rōmaji', (_, make) => {
  const shapes = make();
  expect(shapes.length).toBeGreaterThan(2);
  for (const [tag, attrs, text] of shapes) {
    for (const [k, v] of Object.entries(attrs)) expect(v, `${tag} ${k}`).not.toMatch(/--|NaN|undefined|Infinity/);
    if (tag === 'path') expect(attrs['d']).toMatch(/^M[\d\s.,a-zA-Z-]+$/);
    // Les unités (km, kg) et les calculs restent ; un son s'écrit en kana.
    if (tag === 'text') { expect(text).toBeTruthy(); expect(text!.replace(/\b(km|m|kg|g|t|x|y)\b/g, '').replace(/x²|5y/g, '')).not.toMatch(/[a-z]/i); }
  }
});
it('les verbes contraires ont des dessins différents', () => {
  for (const [a, b] of [['ageru', 'morau'], ['kasu', 'kariru'], ['oshieru', 'narau'], ['akeru', 'shimeru'], ['tsukeru', 'kesu'], ['oku', 'toru2'], ['ireru', 'dasu'], ['noru', 'oriru']] as const) expect(action(a)).not.toEqual(action(b));
});
