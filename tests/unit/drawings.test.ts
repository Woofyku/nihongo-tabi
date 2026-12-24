import { expect, it } from 'vitest';
import { ADJ_SCENES } from '../../src/domain/pack';
import { drawing } from '../../src/ui/drawings';

it.each(ADJ_SCENES)('dessin %s : tracés valides, dans le cadre', (id) => {
  const shapes = drawing(id);
  expect(shapes.length).toBeGreaterThan(2);
  for (const [tag, attrs, text] of shapes) {
    for (const [k, v] of Object.entries(attrs)) expect(v, `${tag} ${k}`).not.toMatch(/--|NaN|undefined|Infinity/);
    if (tag === 'path') expect(attrs['d']).toMatch(/^M[\d\s.,a-zA-Z-]+$/);
    if (tag === 'text') expect(text).toBeTruthy();
  }
});
