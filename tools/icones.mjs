/** Les icônes de public/, tirées de src/logo.svg : node tools/icones.mjs */
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import { chromium } from '@playwright/test';

const logo = readFileSync(new URL('../src/logo.svg', import.meta.url), 'utf8');
/** Fond jusqu'au bord, pour les téléphones qui découpent l'icône eux-mêmes ; le dessin reste dans le cercle sûr. */
const full = logo.replace(' rx="26"', '').replace(/(<rect[^>]*>)(.*)<\/svg>/s, '$1<g transform="translate(50 50) scale(.92) translate(-50 -50)">$2</g></svg>');
const browser = await chromium.launch(), page = await browser.newPage();
for (const [name, size, svg] of [['icon-192', 192, logo], ['icon-512', 512, logo], ['icon-plein-512', 512, full], ['apple-touch-icon', 180, full]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
  await page.screenshot({ path: new URL(`../public/${name}.png`, import.meta.url).pathname, omitBackground: true });
}
await browser.close();
