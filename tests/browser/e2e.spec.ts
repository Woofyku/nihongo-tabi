import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { demoRaw } from '../helpers';
import { answer, lesson, playQuest, start, upload } from './player';

test('partie complète : quatre énigmes, du quai au konbini', async ({ page }) => {
  await start(page);
  for (let i = 0; i < 4; i++) await playQuest(page, i);
  await expect(page.locator('.goal')).toContainText('Voyage terminé');
  await page.getByText('Sac', { exact: true }).click();
  await expect(page.locator('.tools li')).toHaveCount(4);
});

test('hors ligne : le jeu redémarre et une énigme se termine sans réseau', async ({ page, context }) => {
  await start(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => new Promise<void>((ok) => {
    if (navigator.serviceWorker.controller) ok(); else navigator.serviceWorker.addEventListener('controllerchange', () => ok());
  })));
  await context.setOffline(true);
  await page.reload();
  await page.locator('.stage[data-ready]').waitFor();
  await playQuest(page, 0);
});

test('fermer en pleine énigme : on reprend au même endroit', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Y aller' }).click();
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Continuer' }).click();
  await page.getByRole('button', { name: 'J’essaie' }).click();
  await answer(page, lesson.quests[0]!.steps[0]!);
  await expect(page.locator('.exercise[data-type=particle]')).toBeVisible();
  const tile = await page.locator('.stage').getAttribute('data-tile');
  await page.reload();
  await page.locator('.stage[data-ready]').waitFor();
  expect(await page.locator('.stage').getAttribute('data-tile')).toBe(tile);
  await page.getByRole('button', { name: /^Parler/ }).click();
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Continuer' }).click();
  await expect(page.locator('.exercise[data-type=particle]')).toBeVisible();
});

test('une erreur est expliquée sans pénalité, puis on réessaie', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Y aller' }).click();
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Continuer' }).click();
  await page.getByRole('button', { name: 'J’essaie' }).click();
  await page.locator('.choices.stem .tile:not([data-value="行[い]き"])').first().click();
  await page.locator('.choices.ending .tile[data-value="たい"]').click();
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.locator('.verdict.bad')).toContainText('devient');
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await answer(page, lesson.quests[0]!.steps[0]!);
});

test('marcher en touchant le sol et au clavier, sans traverser les murs', async ({ page }) => {
  await start(page);
  const stage = page.locator('.stage');
  await expect(stage).toHaveAttribute('data-tile', '7,21');
  await page.keyboard.press('ArrowUp', { delay: 100 });
  await expect(stage).not.toHaveAttribute('data-tile', '7,21');
  const box = (await stage.boundingBox())!;
  const before = await stage.getAttribute('data-tile');
  // Sous le centre : en bas de la carte, la caméra est calée et le centre tombe sur le comptoir.
  await page.touchscreen.tap(box.x + box.width / 2 + 100, box.y + box.height / 2 + 70);
  await expect(stage).not.toHaveAttribute('data-tile', before!);
  await page.keyboard.down('ArrowDown'); await page.waitForTimeout(1200); await page.keyboard.up('ArrowDown');
  expect(Number((await stage.getAttribute('data-tile'))!.split(',')[1])).toBeLessThanOrEqual(22);
});

test('importer une leçon : elle apparaît dans le carnet', async ({ page }) => {
  await start(page, '#sac');
  const p = demoRaw(); p.id = 'cours1'; p.title = 'Lot 1';
  p.lessons[0].title = 'Ma leçon'; p.lessons[0].order = 1; p.lessons[0].vocab.push({ id: 'oyogu', jp: '泳[およ]ぐ', fr: 'nager', group: 'godan' });
  await upload(page, JSON.stringify(p));
  await expect(page.locator('#toast')).toContainText('Lot 1');
  await page.getByText('Carnet', { exact: true }).click();
  await page.getByRole('searchbox').fill('oyoide');
  await expect(page.locator('.entry')).toHaveCount(1);
  await page.locator('.entry summary').click();
  await expect(page.locator('.entry tr')).toHaveCount(17);
});

test('exporter, tout effacer, restaurer', async ({ page, browser, baseURL }) => {
  await start(page);
  await playQuest(page, 0);
  await page.getByText('Sac', { exact: true }).click();
  const wait = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter ma sauvegarde' }).click();
  const file = await wait;
  expect(file.suggestedFilename()).toMatch(/^nihongo-tabi-\d{4}-\d\d-\d\d\.json$/);
  const text = readFileSync(await file.path(), 'utf8');

  // Un autre téléphone, vide.
  const other = await (await browser.newContext({ baseURL: baseURL! })).newPage();
  await start(other, '#sac');
  await upload(other, text);
  await expect(other.locator('#toast')).toContainText('restaurée');
  await expect(other.locator('.tools li')).toHaveCount(1);
  await other.getByText('Aventure', { exact: true }).click();
  await expect(other.locator('.goal strong')).toHaveText(lesson.quests[1]!.goal);
  await other.context().close();
});

test('restaurer par-dessus une partie demande confirmation', async ({ page }) => {
  await start(page, '#cartes');
  await page.getByRole('button', { name: 'Voir la réponse' }).click();
  await page.getByRole('button', { name: 'Bien' }).click();
  await page.getByText('Sac', { exact: true }).click();
  const now = new Date().toISOString();
  await upload(page, JSON.stringify({ format: 'nihongo-tabi-save', version: 1, exportedAt: now, packs: [], save: { version: 1, createdAt: now, lastExport: null, done: [], steps: {}, cards: {}, newCards: { day: '2026-01-01', count: 0 }, position: null, settings: { furigana: true, romaji: false } } }));
  await page.getByRole('button', { name: 'Annuler' }).click();
  await expect(page.locator('.packs li')).toHaveCount(1);
});

test('cartes : réviser fait baisser le compteur, et le résultat est gardé', async ({ page }) => {
  await start(page, '#cartes');
  await expect(page.locator('.count')).toHaveText('10 à revoir');
  for (let i = 0; i < 3; i++) {
    const key = await page.locator('.flash').getAttribute('data-key');
    await page.getByRole('button', { name: 'Voir la réponse' }).click();
    await page.getByRole('button', { name: 'Bien' }).click();
    await expect(page.locator('.flash')).not.toHaveAttribute('data-key', key!);
  }
  await page.reload();
  await expect(page.locator('.count')).toHaveText('7 à revoir');
});

test('atelier : une série complète, les erreurs reviennent', async ({ page }) => {
  await start(page, '#atelier');
  await page.getByRole('button', { name: /^S’entraîner/ }).click();
  let turns = 0;
  while (!(await page.locator('.score').isVisible())) {
    await page.locator('.choices.stem .tile').first().click();
    await page.locator('.choices.ending .tile').first().click();
    await page.getByRole('button', { name: 'Vérifier' }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();
    expect(++turns).toBeLessThanOrEqual(20);
  }
  const right = Number((await page.locator('.score').innerText()).split('/')[0]);
  expect(turns).toBe(10 + (10 - right));
});

test('réglages : masquer les furigana, afficher les rōmaji', async ({ page }) => {
  await start(page, '#sac');
  await page.getByLabel('Afficher les furigana').uncheck();
  await page.getByLabel('Afficher les rōmaji').check();
  await page.waitForTimeout(200); // le temps d'écrire sur le disque
  await page.reload();
  await page.getByText('Carnet', { exact: true }).click();
  await page.getByRole('searchbox').fill('boire');
  await expect(page.locator('.entry.vocab small').first()).toHaveText('nomu');
  await expect(page.locator('.entry.vocab rt').first()).toBeHidden();
});

test('petit écran (320 px) : rien ne déborde', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const tab of ['', '#carnet', '#atelier', '#cartes', '#sac']) {
    await start(page, tab);
    expect(await page.evaluate(() => [...document.querySelectorAll('#app *')].filter((e) => !e.closest('.stage') && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className || e.tagName))).toEqual([]);
  }
});
