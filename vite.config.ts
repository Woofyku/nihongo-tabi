import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'self'",
  "manifest-src 'self'", "worker-src 'self'", "base-uri 'none'", "form-action 'none'",
].join('; ');

const csp = (): Plugin => ({
  name: 'csp', apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
});

const serviceWorker = (): Plugin => ({
  name: 'service-worker', apply: 'build',
  closeBundle() {
    const dist = join(import.meta.dirname, 'dist');
    const files = readdirSync(dist, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && f.name !== 'sw.js').map((f) => relative(dist, join(f.parentPath, f.name)).replaceAll('\\', '/')).sort();
    const hash = createHash('sha256');
    for (const f of files) hash.update(f).update(readFileSync(join(dist, f)));
    const urls = files.map((f) => (f === 'index.html' ? './' : `./${f}`));
    writeFileSync(join(dist, 'sw.js'), readFileSync(join(import.meta.dirname, 'src/sw.template.js'), 'utf8')
      .replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(urls)));
  },
});

export default defineConfig({
  base: './',
  plugins: [csp(), serviceWorker()],
  build: { target: 'es2022', modulePreload: { polyfill: false }, assetsInlineLimit: 0 },
});
