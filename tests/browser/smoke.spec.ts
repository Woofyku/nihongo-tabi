import { expect, test } from '@playwright/test';
import { TABS, start, tab } from './helpers';

test('le site démarre, tous les écrans et une fiche s’ouvrent', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await start(page);
  for (const [name, title] of TABS) {
    await tab(page, name);
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  }
  await tab(page, 'Cours');
  await page.locator('.lessons a').first().click();
  await expect(page.getByRole('heading', { name: 'À retenir' })).toBeVisible();
  expect(errors).toEqual([]);
});
test('un exercice fonctionne', async ({ page }) => {
  await start(page, '#exercices');
  await page.getByRole('button', { name: /^S’entraîner/ }).click();
  await page.locator('.choices.stem .tile').first().click();
  await page.locator('.choices.ending .tile').first().click();
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.locator('.verdict')).toBeVisible();
});
