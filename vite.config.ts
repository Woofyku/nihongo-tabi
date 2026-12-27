import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/**
 * `PACK=private/cours.tabi.json npx vite build` : le site complet avec les vraies leçons, pour un serveur protégé (voir deploy/LISEZ-MOI.md).
 * Il sort alors dans /private, jamais dans dist : c'est dist que GitHub peut mettre en ligne.
 */
const PACK = process.env['PACK'], OUT = PACK ? 'private/serveur/site' : 'dist';

const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'self'",
  "manifest-src 'self'", "worker-src 'self'", "base-uri 'none'", "form-action 'none'",
].join('; ');

const csp = (): Plugin => ({
  name: 'csp', apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
});

/** Les thèmes au choix ont leur dossier : ni copiés d'avance hors ligne, ni comptés dans le poids du site. */
const THEMES = 'assets/themes/';

const serviceWorker = (): Plugin => ({
  name: 'service-worker', apply: 'build',
  closeBundle() {
    const dist = join(import.meta.dirname, OUT);
    const files = readdirSync(dist, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && f.name !== 'sw.js').map((f) => relative(dist, join(f.parentPath, f.name)).replaceAll('\\', '/')).sort();
    const hash = createHash('sha256');
    for (const f of files) hash.update(f).update(readFileSync(join(dist, f)));
    const urls = files.filter((f) => !f.startsWith(THEMES)).map((f) => (f === 'index.html' ? './' : `./${f}`));
    writeFileSync(join(dist, 'sw.js'), readFileSync(join(import.meta.dirname, 'src/sw.template.js'), 'utf8')
      .replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(urls)).replace('__THEMES__', JSON.stringify(files.filter((f) => f.startsWith(THEMES)).map((f) => `./${f}`))));
  },
});

export default defineConfig({
  base: './', ...(PACK ? { mode: 'serveur' } : {}),
  plugins: [...(PACK ? [(await import('./tools/pack.ts')).privatePack(PACK)] : []), csp(), serviceWorker()],
  build: { outDir: OUT, emptyOutDir: true, target: 'es2022', modulePreload: { polyfill: false }, assetsInlineLimit: 0,
    rolldownOptions: { output: { assetFileNames: (f) => `${[...f.originalFileNames, ...f.names].some((n) => n.includes('src/themes/') || /^(indigo|cafe)\.css$/.test(n)) ? THEMES : 'assets/'}[name]-[hash][extname]` } } },
});
