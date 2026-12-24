import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { demoRaw, richRaw } from '../helpers';
import { start, tab, upload } from './helpers';

test('lire une fiche complète, puis voir toutes les formes d’un verbe', async ({ page }) => {
  await start(page);
  await page.locator('.lessons a').first().click();
  for (const t of ['À retenir', 'Grammaire', 'Vocabulaire', 'Kanji', 'Phrases']) await expect(page.getByRole('heading', { name: t })).toBeVisible();
  await page.locator('[data-key="vocab:demo/gare/nomu"] summary').click();
  await page.locator('[data-key="vocab:demo/gare/nomu"]').getByText('Voir ses formes').click();
  await expect(page.locator('.form')).toHaveCount(4); // d’abord celles vues en cours
  await page.getByRole('button', { name: 'Tout', exact: true }).click();
  await expect(page.locator('.form')).toHaveCount(17);
  const te = page.locator('[data-form=te]');
  await expect(te).toContainText('んで');
  await te.click();
  await expect(page.locator('.hero .rule')).toContainText('む devient ん');
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'À retenir' })).toBeVisible();
});

test('un raccourci de l’accueil ouvre la bonne forme, les filtres trient', async ({ page }) => {
  await start(page);
  await page.locator('.chip', { hasText: 'interdiction' }).click();
  await expect(page.locator('.hero')).toContainText('il ne faut pas faire');
  await page.getByRole('button', { name: 'Envie', exact: true }).click();
  await expect(page.locator('.form')).toHaveCount(2);
});

test('hors ligne : fiches, recherche et cartes fonctionnent sans réseau', async ({ page, context }) => {
  await start(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => new Promise<void>((ok) => {
    if (navigator.serviceWorker.controller) ok(); else navigator.serviceWorker.addEventListener('controllerchange', () => ok());
  })));
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('searchbox').fill('boire');
  await expect(page.locator('.entry.vocab')).toHaveCount(1);
  await tab(page, 'Cartes');
  await page.getByRole('button', { name: 'Voir la réponse' }).click();
  await page.getByRole('button', { name: 'Bien' }).click();
  await expect(page.locator('.count')).toHaveText('9 à revoir');
});

test('importer une leçon : elle apparaît dans la recherche et les verbes', async ({ page }) => {
  await start(page, '#reglages');
  const p = demoRaw(); p.id = 'cours1'; p.title = 'Lot 1';
  p.lessons[0].title = 'Ma leçon'; p.lessons[0].order = 1; p.lessons[0].vocab.push({ id: 'oyogu', jp: '泳[およ]ぐ', fr: 'nager', group: 'godan' });
  await upload(page, JSON.stringify(p));
  await expect(page.locator('#toast')).toContainText('Lot 1');
  await tab(page, 'Cours');
  await page.getByRole('searchbox').fill('oyoide');
  await expect(page.locator('.entry')).toHaveCount(1);
  await tab(page, 'Verbes');
  await page.getByLabel('Verbe').selectOption({ label: '泳ぐ (およぐ) : nager' });
  await expect(page.locator('.form')).toHaveCount(4); // seulement les formes vues en cours
  await page.getByRole('button', { name: 'Tout', exact: true }).click();
  await expect(page.locator('[data-form=te]')).toContainText('いで');
});

test('exporter, tout effacer, restaurer', async ({ page, browser, baseURL }) => {
  await start(page, '#cartes');
  await page.getByRole('button', { name: 'Voir la réponse' }).click();
  await page.getByRole('button', { name: 'Facile' }).click();
  await expect(page.locator('.count')).toHaveText('9 à revoir');
  await tab(page, 'Réglages');
  const wait = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter ma sauvegarde' }).click();
  const file = await wait;
  expect(file.suggestedFilename()).toMatch(/^nihongo-tabi-\d{4}-\d\d-\d\d\.json$/);
  const text = readFileSync(await file.path(), 'utf8');

  // Un autre téléphone, vide.
  const other = await (await browser.newContext({ baseURL: baseURL! })).newPage();
  await start(other, '#reglages');
  await upload(other, text);
  await expect(other.locator('#toast')).toContainText('restaurée');
  await tab(other, 'Cartes');
  await expect(other.locator('.count')).toHaveText('9 à revoir');
  await other.context().close();
});

test('restaurer par-dessus une progression demande confirmation', async ({ page }) => {
  await start(page, '#cartes');
  await page.getByRole('button', { name: 'Voir la réponse' }).click();
  await page.getByRole('button', { name: 'Bien' }).click();
  await tab(page, 'Réglages');
  const now = new Date().toISOString();
  await upload(page, JSON.stringify({ format: 'nihongo-tabi-save', version: 1, exportedAt: now, packs: [], save: { version: 1, createdAt: now, lastExport: null, cards: {}, newCards: { day: '2026-01-01', count: 0 }, settings: { furigana: true, romaji: false } } }));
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
  await start(page, '#exercices');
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
  await start(page, '#reglages');
  await page.getByLabel('Afficher les furigana').uncheck();
  await page.getByLabel('Afficher les rōmaji').check();
  await page.waitForTimeout(200); // le temps d'écrire sur le disque
  await page.reload();
  await tab(page, 'Cours');
  await page.getByRole('searchbox').fill('boire');
  await expect(page.locator('.entry.vocab small').first()).toHaveText('nomu');
  await expect(page.locator('.entry.vocab rt').first()).toBeHidden();
});

test('petit écran (320 px) : rien ne déborde', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await start(page, '#reglages');
  await upload(page, JSON.stringify(richRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  for (const hash of ['#cours', '#cours/demo/gare', '#cours/riche/un', '#exercices/riche/un', '#kana', '#compter', '#verbes', '#exercices', '#cartes', '#reglages']) {
    await start(page, hash);
    expect(await page.evaluate(() => [...document.querySelectorAll('#app *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className || e.tagName))).toEqual([]);
  }
});

test('leçon riche : dialogue, tableau, thèmes, puis une série sur cette leçon', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(richRaw()));
  await expect(page.locator('#toast')).toContainText('Lot riche');
  await start(page, '#cours/riche/un');
  await expect(page.locator('.bubble')).toHaveCount(3);
  await expect(page.locator('.bubble.right .fr')).toBeVisible();
  await page.getByRole('button', { name: 'Cacher le français' }).click();
  await expect(page.locator('.bubble.right .fr')).toBeHidden();
  await expect(page.getByRole('table')).toContainText('immeuble');
  await page.locator('.theme summary', { hasText: 'Fruits' }).click();
  await expect(page.locator('[data-key="vocab:riche/un/ringo"]')).toBeVisible();
  await page.getByRole('link', { name: 'S’exercer sur cette leçon' }).click();
  await expect(page.locator('.exercise')).toBeVisible();
  await page.getByRole('button', { name: 'Quitter' }).click();
  await expect(page.locator('.bubble')).toHaveCount(3);
});

test('kana : tableaux, puis dix questions', async ({ page }) => {
  await start(page, '#kana');
  await expect(page.locator('.kana')).toHaveCount(104);
  await page.getByRole('button', { name: 'Katakana' }).click();
  await expect(page.locator('.kana')).toHaveCount(122);
  await page.getByRole('link', { name: 'Passer aux exercices' }).click();
  await page.getByRole('button', { name: 'Hiragana' }).click();
  for (let i = 0; i < 20 && !(await page.locator('.score').isVisible()); i++) {
    await page.locator('.choices .tile').first().click();
    await page.getByRole('button', { name: 'Vérifier' }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();
  }
  await expect(page.locator('.score')).toContainText('/ 10');
});

test('classificateurs : onglet, tableau, recherche et exercice', async ({ page }) => {
  await start(page, '#compter');
  await expect(page.getByText('apparaîtront ici')).toBeVisible();
  await tab(page, 'Cours');
  await page.getByRole('link', { name: 'Réglages' }).click();
  await upload(page, JSON.stringify(richRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await tab(page, 'Compter');
  await expect(page.locator('.tally > div')).toHaveCount(10);
  await expect(page.locator('.tally .odd')).toHaveCount(5);
  await tab(page, 'Cours');
  await page.getByRole('searchbox').fill('sanbon');
  await page.locator('.entry.counter summary').click();
  await page.getByRole('link', { name: 'Voir le tableau' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Classificateurs' })).toBeVisible();
  await tab(page, 'Exercices');
  await page.getByRole('button', { name: 'Compter' }).click();
  await expect(page.locator('.choices .tile')).toHaveCount(4);
});

test('questions de cours, dessins et nombres', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(richRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#cours/riche/un');
  await expect(page.locator('.gallery .scene svg')).toBeVisible();
  await expect(page.locator('.lesson-head')).toContainText('Leçon 1');
  await tab(page, 'Exercices');
  await page.getByRole('button', { name: 'Répondre' }).click();
  await expect(page.locator('.exercise .scene')).toBeVisible();
  await page.locator('.tile[data-value="うえ"]').click();
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.locator('.verdict.good')).toBeVisible();
  await tab(page, 'Cours'); await tab(page, 'Exercices');
  await page.getByRole('button', { name: 'Lire les nombres' }).click();
  await expect(page.locator('.choices .tile')).toHaveCount(4);
});

test('verbe appris en ます : affiché ainsi dans la fiche, les verbes et les cartes', async ({ page }) => {
  await start(page, '#reglages');
  const p = demoRaw(); p.id = 'poli'; p.title = 'Lot poli';
  Object.assign(p.lessons[0], { id: 'un', order: 9, title: 'Aller', kanji: [], grammar: [], sentences: [], vocab: [{ id: 'iku', jp: '行[い]く', fr: 'aller', group: 'godan', polite: true }] });
  await upload(page, JSON.stringify(p));
  await expect(page.locator('#toast')).toContainText('Lot poli');
  await start(page, '#cours/poli/un');
  await expect(page.locator('.entry .head')).toContainText('きます');
  await page.locator('.entry summary').click();
  await page.getByRole('link', { name: 'Voir ses formes' }).click();
  await expect(page.locator('.hero h2')).toContainText('きます');
  await tab(page, 'Cartes');
  await expect(page.locator('.flash .front')).toContainText('きます');
  await page.getByRole('button', { name: 'Voir la réponse' }).click();
  await expect(page.locator('.flash .back')).toContainText('Dans le dictionnaire');
});
