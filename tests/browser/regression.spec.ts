/** Un test par bug corrigé, quand il faut un navigateur pour le voir. */
import { expect, test } from '@playwright/test';
import { countRaw, richRaw, scenesRaw } from '../helpers';
import { SCREENS, giveVoice, start, upload } from './helpers';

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

test('deux pages demandées coup sur coup : la règle visée reste ouverte', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(countRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await page.evaluate(() => { location.hash = '#verbes'; location.hash = '#cours/compte/un/grammaire/naide'; });
  await expect(page.locator('[data-fold=regle-naide]')).toHaveAttribute('open', '');
  await page.waitForTimeout(300); // le second affichage la refermait aussitôt
  await expect(page.locator('[data-fold=regle-naide]')).toHaveAttribute('open', '');
});

test('un mot ne se coupe pas avant sa dernière syllabe quand sa traduction est longue', async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 700 });
  const pack = countRaw();
  pack.lessons[0].vocab.push({ id: 'kaburu', jp: 'かぶる', fr: 'mettre, porter (sur la tête, comme un chapeau)', group: 'godan' });
  await start(page, '#reglages');
  await upload(page, JSON.stringify(pack));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#cours/compte/un/mots');
  const word = page.locator('.entry.vocab .head .jp', { hasText: 'かぶ' });
  expect(await word.evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; })).toBe(1);
});

test('avec une voix japonaise, seule la page défile : la barre du haut ne sort jamais de l’écran', async ({ page }) => {
  await giveVoice(page);
  await start(page, '#reglages');
  await upload(page, JSON.stringify(richRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  for (const hash of ['#cours/riche/un', '#cours/riche/un/mots', '#cours/demo/gare/grammaire/tekudasai', '#grammaire', '#exercices/theme/ecoute/0', ...SCREENS.map(([h]) => h)]) {
    await start(page, hash);
    await page.locator('.fold').evaluateAll((es) => es.forEach((e) => { if (e instanceof HTMLDetailsElement) e.open = true; }));
    await page.waitForTimeout(30);
    expect(await page.evaluate(() => { const d = document.documentElement; return [d.scrollHeight - d.clientHeight, d.scrollTop]; }), hash).toEqual([0, 0]);
  }
});

test('une règle ouverte depuis le résumé ne se cache pas sous les intercalaires', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await start(page, '#reglages');
  await upload(page, JSON.stringify(scenesRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#cours/scenes/un/grammaire/r7');
  const title = page.locator('.fold[open] > summary');
  await expect(title).toBeInViewport();
  await page.waitForTimeout(300);
  const [tabs, rule] = await Promise.all(['.dividers', '.fold[open] > summary'].map((s) => page.locator(s).boundingBox()));
  expect(rule!.y).toBeGreaterThanOrEqual(tabs!.y + tabs!.height);
});
