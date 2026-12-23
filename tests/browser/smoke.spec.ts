import { expect, test } from '@playwright/test';
import { answer, lesson, start } from './player';

test('le jeu démarre et une énigme fonctionne', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await start(page);
  await page.getByRole('button', { name: 'Y aller' }).click();
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Continuer' }).click();
  await page.getByRole('button', { name: 'J’essaie' }).click();
  await answer(page, lesson.quests[0]!.steps[0]!);
  expect(errors).toEqual([]);
});
test('tous les écrans s’ouvrent', async ({ page }) => {
  await start(page);
  for (const name of ['Carnet', 'Atelier', 'Cartes', 'Sac']) {
    await page.getByRole('navigation').getByText(name).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  }
});
