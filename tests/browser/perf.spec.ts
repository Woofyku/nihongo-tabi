import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { demoRaw } from '../helpers';
import { start, upload } from './player';

test('poids : démarrage < 80 Ko, jeu complet < 450 Ko (compressés)', () => {
  const dir = new URL('../../dist/assets/', import.meta.url);
  const size = Object.fromEntries(readdirSync(dir).map((f) => [f, gzipSync(readFileSync(new URL(f, dir))).length]));
  const boot = Object.entries(size).filter(([f]) => !f.startsWith('station')).reduce((n, [, s]) => n + s, 0);
  const all = Object.values(size).reduce((a, b) => a + b, 0);
  console.log(`démarrage ${(boot / 1024).toFixed(0)} Ko, total ${(all / 1024).toFixed(0)} Ko`);
  expect(boot).toBeLessThan(80 * 1024); expect(all).toBeLessThan(450 * 1024);
});

test('premier démarrage en 4G, processeur ralenti 4 fois : jouable en moins de 3 s', async ({ page, context }) => {
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 165, downloadThroughput: 9e6 / 8 * 0.9, uploadThroughput: 1.5e6 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const t0 = Date.now();
  await start(page);
  const ms = Date.now() - t0;
  console.log(`jouable en ${ms} ms`);
  expect(ms).toBeLessThan(3000);
});

test('fluidité pendant la marche', async ({ page }) => {
  await start(page);
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Y aller' }).click();
  const f = await page.evaluate(() => new Promise<number[]>((ok) => {
    const d: number[] = []; let last = performance.now(); const end = last + 500;
    const tick = (t: number): void => { d.push(t - last); last = t; if (t < end) requestAnimationFrame(tick); else ok(d.slice(1)); };
    requestAnimationFrame(tick);
  }));
  const fps = 1000 / (f.reduce((a, b) => a + b, 0) / f.length);
  console.log(`${fps.toFixed(0)} images/s, pire image ${Math.max(...f).toFixed(0)} ms`);
  // Les machines de GitHub n'ont pas de carte graphique : seuil réduit là-bas.
  expect(fps).toBeGreaterThan(process.env['CI'] ? 30 : 55);
});

test('carnet avec 3 000 mots, processeur ralenti 4 fois : ouverture et recherche rapides', async ({ page, context }) => {
  const p = demoRaw(); p.id = 'gros';
  const base = p.lessons[0];
  p.lessons = Array.from({ length: 10 }, (_, i) => ({ ...base, id: `l${i}`, order: i + 1, quests: [], vocab: Array.from({ length: 300 }, (_x, j) => ({ id: `v${j}`, jp: '飲[の]む', fr: `mot ${i}-${j}`, group: 'godan' })) }));
  await start(page, '#sac');
  await upload(page, JSON.stringify(p));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const open = Date.now();
  await page.getByText('Carnet', { exact: true }).click();
  await expect(page.locator('.entry').first()).toBeVisible();
  const opened = Date.now() - open;
  const find = Date.now();
  await page.getByRole('searchbox').fill('mot 7-123');
  await expect(page.locator('.entry')).toHaveCount(1);
  const found = Date.now() - find;
  console.log(`ouverture ${opened} ms, première recherche ${found} ms`);
  expect(opened).toBeLessThan(1000); expect(found).toBeLessThan(1500);
});
