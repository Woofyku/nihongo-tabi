import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { demoRaw, traitsRaw } from '../helpers';
import { start, tab, upload } from './helpers';

// Le démarrage ne charge ni les exercices, ni les dessins, ni la 3D : ces modules arrivent quand on ouvre leur écran.
test('poids : moins de 95 Ko au démarrage, 215 Ko en tout, une fois compressés', () => {
  const dir = new URL('../../dist/assets/', import.meta.url);
  const weigh = (names: string[]): number => names.reduce((n, f) => n + gzipSync(readFileSync(new URL(f, dir))).length, 0) / 1024;
  // Ce que la page demande, puis ce que chaque module réclame aussitôt : le nom des autres change dès que l'un d'eux en partage un morceau.
  const names = readdirSync(dir).filter((f) => f !== 'themes'), html = readFileSync(new URL('../../dist/index.html', import.meta.url), 'utf8');
  const first = new Set(names.filter((f) => html.includes(`/${f}`) || /\.(woff2|svg)$/.test(f)));
  for (const f of first) if (f.endsWith('.js')) for (const [, to] of readFileSync(new URL(f, dir), 'utf8').matchAll(/(?:\bfrom|\bimport)\s*["']\.\/([^"']+)["']/g)) first.add(to!);
  const start = weigh([...first]), all = weigh(names);
  console.log(`démarrage ${start.toFixed(0)} Ko, total ${all.toFixed(0)} Ko`);
  expect([...first].filter((f) => /^(workshop|guides|drawings|actions|viewer|dresser|demos)-/.test(f))).toEqual([]);
  expect([...first].some((f) => /^index-.*\.js$/.test(f))).toBe(true);
  expect(start).toBeLessThan(95); expect(all).toBeLessThan(215);
});

test('thèmes : moins de 210 Ko chacun, polices comprises, et rien au démarrage', () => {
  const dir = new URL('../../dist/assets/themes/', import.meta.url), names = readdirSync(dir), html = readFileSync(new URL('../../dist/index.html', import.meta.url), 'utf8');
  for (const theme of ['indigo', 'cafe']) {
    const sheet = names.find((f) => f.startsWith(`${theme}-`) && f.endsWith('.css'))!, css = readFileSync(new URL(sheet, dir), 'utf8'), fonts = names.filter((f) => css.includes(f));
    const weight = [sheet, ...fonts].reduce((n, f) => n + gzipSync(readFileSync(new URL(f, dir))).length, 0) / 1024;
    console.log(`${theme} ${weight.toFixed(0)} Ko`);
    expect(fonts).toHaveLength(3); expect(weight).toBeLessThan(210);
  }
  expect(html).not.toContain('themes/');
});

test('premier démarrage en 4G, processeur ralenti 4 fois : utilisable en moins de 2 s', async ({ page, context }) => {
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 165, downloadThroughput: 9e6 / 8 * 0.9, uploadThroughput: 1.5e6 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const t0 = Date.now();
  await start(page);
  const ms = Date.now() - t0;
  console.log(`utilisable en ${ms} ms`);
  expect(ms).toBeLessThan(2000);
});

test('cours avec 3 000 mots, processeur ralenti 4 fois : ouverture et recherche rapides', async ({ page, context }) => {
  const p = demoRaw(); p.id = 'gros';
  const base = p.lessons[0];
  p.lessons = Array.from({ length: 10 }, (_, i) => ({ ...base, id: `l${i}`, order: i + 1, vocab: Array.from({ length: 300 }, (_x, j) => ({ id: `v${j}`, jp: '飲[の]む', fr: `mot ${i}-${j}`, group: 'godan' })) }));
  await start(page, '#reglages');
  await upload(page, JSON.stringify(p));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const open = Date.now();
  await tab(page, 'Cours');
  await expect(page.locator('.latest')).toBeVisible();
  const opened = Date.now() - open;
  const find = Date.now();
  await page.getByRole('searchbox').fill('mot 7-123');
  await expect(page.locator('.entry')).toHaveCount(1);
  const found = Date.now() - find;
  const list = Date.now();
  await page.evaluate(() => { location.hash = '#glossaire'; });
  await expect(page.locator('.count')).toHaveText('3015 mots');
  const listed = Date.now() - list;
  console.log(`ouverture ${opened} ms, première recherche ${found} ms, mots de A à Z ${listed} ms`);
  expect(opened).toBeLessThan(1000); expect(found).toBeLessThan(1500); expect(listed).toBeLessThan(3000);
});

test('corps en 3D, processeur ralenti 4 fois : le personnage apparaît en moins de 4 s', async ({ page, context }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(traitsRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const t0 = Date.now();
  await page.evaluate(() => { location.hash = '#corps'; });
  await page.locator('.figure.ready').waitFor();
  const ms = Date.now() - t0;
  console.log(`personnage en ${ms} ms`);
  expect(ms).toBeLessThan(4000);
});
