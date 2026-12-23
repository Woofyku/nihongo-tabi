/** Un test par bug corrigé, quand il faut un navigateur pour le voir. */
import { expect, test } from '@playwright/test';
import { answer, lesson, start } from './player';

test('le décor reste visible au-dessus du panneau de conversation', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Y aller' }).click();
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Continuer' }).click();
  await page.waitForTimeout(300);
  const png = (await page.screenshot({ clip: { x: 0, y: 0, width: 400, height: 250 } })).toString('base64');
  const black = await page.evaluate(async (data) => {
    const img = new Image(); img.src = `data:image/png;base64,${data}`; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d')!; x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i]! + d[i + 1]! + d[i + 2]! < 10) n++;
    return n / (d.length / 4);
  }, png);
  expect(black).toBeLessThan(0.05);
});

test('téléphone lent : une étape affichée comme réussie est déjà enregistrée', async ({ page }) => {
  // Chaque écriture dure 300 ms de plus.
  await page.addInitScript(() => {
    const open = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (stores, mode, options) {
      const tx = open.call(this, stores, mode, options);
      if (mode === 'readwrite') {
        const end = performance.now() + 300;
        const hold = (): void => { tx.objectStore('state').get('x').onsuccess = () => { if (performance.now() < end) hold(); }; };
        hold();
      }
      return tx;
    };
  });
  const intro = async (): Promise<void> => { for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Continuer' }).click(); };
  await start(page);
  await page.getByRole('button', { name: 'Y aller' }).click();
  await intro();
  await page.getByRole('button', { name: 'J’essaie' }).click();
  await answer(page, lesson.quests[0]!.steps[0]!);
  await expect(page.locator('.exercise[data-type=particle]')).toBeVisible();
  await page.reload();
  await page.locator('.stage[data-ready]').waitFor();
  await page.getByRole('button', { name: 'Y aller' }).click();
  await intro();
  await expect(page.locator('.exercise[data-type=particle]')).toBeVisible();
});
