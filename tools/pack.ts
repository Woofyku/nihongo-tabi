import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { parseFile } from '../src/domain/files';
import { withoutFurigana } from '../src/domain/pack';

/** Refuse un fichier invalide, ou un kanji sans furigana. */
function checked(path: string): string {
  const text = readFileSync(resolve(path), 'utf8');
  const file = parseFile(text);
  if (file.kind !== 'pack') throw new Error('Ce fichier n’est pas une leçon.');
  const bare = withoutFurigana(file.pack);
  if (bare.length) throw new Error(`Kanji sans furigana :\n${bare.join('\n')}`);
  return text;
}
/** Met les leçons privées à la place de la leçon d'essai, le temps d'une construction. */
export const privatePack = (path: string): Plugin => ({ name: 'lecon-privee', enforce: 'pre', load: (id) => (id.endsWith('/content/demo.tabi.json') ? checked(path) : null) });
