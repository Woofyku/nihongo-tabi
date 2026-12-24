/** Un test par bug corrigé, quand il faut un navigateur pour le voir. */
import { expect, test } from '@playwright/test';
import { countRaw } from '../helpers';
import { start, upload } from './helpers';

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

test('mise en page : ni « ? » seul en début de ligne, ni 〜つ coupé après son 〜', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(countRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#exercices/theme/compter');
  const asks = new Set<string>();
  for (let i = 0; i < 4; i++) {
    asks.add((await page.locator('.ask').textContent())!);
    for (const cited of await page.locator('.ask .jp').all()) await expect(cited).toHaveClass(/tight/);
    await page.locator('.choices .tile').first().click();
    await page.getByRole('button', { name: 'Vérifier' }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();
  }
  for (const a of asks) expect(a).toMatch(/\u00a0\?$/);
});
