/** Un test par bug corrigé, quand il faut un navigateur pour le voir. */
import { expect, test } from '@playwright/test';
import { start } from './helpers';

test('téléphone lent : une carte affichée comme notée est déjà enregistrée', async ({ page }) => {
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
  await start(page, '#cartes');
  await page.getByRole('button', { name: 'Voir la réponse' }).click();
  await page.getByRole('button', { name: 'Bien' }).click();
  await expect(page.locator('.count')).toHaveText('9 à revoir');
  await page.reload();
  await expect(page.locator('.count')).toHaveText('9 à revoir');
});
