import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { demoRaw } from '../helpers';
import { start, tab, upload } from './helpers';

test('poids du site : moins de 80 Ko compressés', () => {
  const dir = new URL('../../dist/assets/', import.meta.url);
  const all = readdirSync(dir).reduce((n, f) => n + gzipSync(readFileSync(new URL(f, dir))).length, 0);
  console.log(`total ${(all / 1024).toFixed(0)} Ko`);
  expect(all).toBeLessThan(80 * 1024);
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
  await expect(page.locator('.lessons a').first()).toBeVisible();
  const opened = Date.now() - open;
  const find = Date.now();
  await page.getByRole('searchbox').fill('mot 7-123');
  await expect(page.locator('.entry')).toHaveCount(1);
  const found = Date.now() - find;
  console.log(`ouverture ${opened} ms, première recherche ${found} ms`);
  expect(opened).toBeLessThan(1000); expect(found).toBeLessThan(1500);
});
