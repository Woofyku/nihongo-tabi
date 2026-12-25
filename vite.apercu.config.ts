/**
 * Version d'essai en un seul fichier HTML, avec une leçon privée à la place de la leçon d'essai :
 *   PACK=private/cours.tabi.json npx vite build --config vite.apercu.config.ts
 * Le résultat va dans /private, ignoré par git.
 */
import { defineConfig, type Plugin } from 'vite';
import { privatePack } from './tools/pack';

const singleFile = (): Plugin => ({
  name: 'une-page', enforce: 'post',
  generateBundle(_o, bundle) {
    const html = bundle['index.html'];
    if (html?.type !== 'asset') throw new Error('index.html absent');
    let page = String(html.source).replace(/\s*<link rel="(?:manifest|icon|stylesheet)"[^>]*>/g, '').replace(/\s*<script type="module"[^>]*><\/script>/, '');
    // Un seul script : les modules chargés à la demande (dessins, 3D) sont déjà dedans, rien à précharger.
    for (const [name, f] of Object.entries(bundle)) {
      if (f.type === 'chunk') page = page.replace('</body>', () => `<script type="module">${f.code.replaceAll('</script', '<\\/script').replace(/__VITE_PRELOAD__\w*/g, 'void 0')}</script>\n</body>`);
      else if (name.endsWith('.css')) page = page.replace('</head>', () => `<style>${String(f.source)}</style>\n</head>`);
      if (name !== 'index.html') delete bundle[name];
    }
    html.source = page.replace('</title>', '</title>\n  <meta name="claude:search" content="Carnet de japonais pour débutant : fiches de leçon, dialogue, vocabulaire, tableaux de kana, cartes de révision et exercices. Fond clair et pastel, pensé pour le téléphone.">');
  },
});

/** Un cadre isolé peut interdire IndexedDB : l'essai continue alors en mémoire, et les réglages le disent. */
const memoryFallback = (): Plugin => ({
  name: 'secours-memoire', enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('/src/storage/db.ts')) return null;
    if (!code.includes('indexedDB.open(NAME, 1)')) throw new Error('db.ts a changé : adapter le secours');
    return `import { IDBFactory as MemoryFactory } from 'fake-indexeddb';
async function factory(): Promise<IDBFactory> {
  try { await done(indexedDB.open('essai', 1)); return indexedDB; }
  catch { document.documentElement.dataset['volatile'] = ''; return new MemoryFactory(); }
}
${code.replace('indexedDB.open(NAME, 1)', '(await factory()).open(NAME, 1)')}`;
  },
});

export default defineConfig({
  mode: 'apercu', base: './', publicDir: false,
  plugins: [privatePack(process.env['PACK'] ?? 'content/demo.tabi.json'), memoryFallback(), singleFile()],
  build: { target: 'es2022', outDir: 'private/apercu', emptyOutDir: true, assetsInlineLimit: 1e6, modulePreload: { polyfill: false }, rolldownOptions: { output: { codeSplitting: false } } },
});
