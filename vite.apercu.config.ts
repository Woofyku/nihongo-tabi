/**
 * Version d'essai en un seul fichier HTML, avec une leçon privée à la place de la leçon d'essai :
 *   PACK=private/cours.tabi.json npx vite build --config vite.apercu.config.ts
 * Le résultat va dans /private, ignoré par git.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const pack = resolve(process.env['PACK'] ?? 'content/demo.tabi.json');

const singleFile = (): Plugin => ({
  name: 'une-page', enforce: 'post',
  generateBundle(_o, bundle) {
    const html = bundle['index.html'];
    if (html?.type !== 'asset') throw new Error('index.html absent');
    let page = String(html.source).replace(/\s*<link rel="(?:manifest|icon|stylesheet)"[^>]*>/g, '').replace(/\s*<script type="module"[^>]*><\/script>/, '');
    for (const [name, f] of Object.entries(bundle)) {
      if (f.type === 'chunk') page = page.replace('</body>', () => `<script type="module">${f.code.replaceAll('</script', '<\\/script')}</script>\n</body>`);
      else if (name.endsWith('.css')) page = page.replace('</head>', () => `<style>${String(f.source)}</style>\n</head>`);
      if (name !== 'index.html') delete bundle[name];
    }
    html.source = page.replace('</title>', '</title>\n  <meta name="claude:search" content="Carnet de japonais pour débutant : fiches de leçon, dialogue, vocabulaire, tableaux de kana, cartes de révision et exercices. Fond clair et pastel, pensé pour le téléphone.">');
  },
});

export default defineConfig({
  mode: 'apercu', base: './', publicDir: false,
  plugins: [{ name: 'lecon-privee', enforce: 'pre', load: (id) => (id.endsWith('/content/demo.tabi.json') ? readFileSync(pack, 'utf8') : null) }, singleFile()],
  build: { target: 'es2022', outDir: 'private/apercu', emptyOutDir: true, assetsInlineLimit: 1e6, modulePreload: { polyfill: false } },
});
