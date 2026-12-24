import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { demoRaw, gestesRaw, richRaw, traitsRaw } from '../helpers';
import { start, tab, upload } from './helpers';

test('lire une fiche complète, puis voir toutes les formes d’un verbe', async ({ page }) => {
  await start(page);
  await page.locator('.lessons a').first().click();
  for (const t of ['À retenir', 'Grammaire', 'Vocabulaire', 'Kanji', 'Phrases']) await expect(page.getByRole('heading', { name: t })).toBeVisible();
  await page.locator('[data-key="vocab:demo/gare/nomu"] summary').click();
  await page.locator('[data-key="vocab:demo/gare/nomu"]').getByText('Voir ses formes').click();
  await expect(page.locator('.form')).toHaveCount(4); // d’abord celles vues en cours
  await page.getByRole('button', { name: 'Tout', exact: true }).click();
  await expect(page.locator('.form')).toHaveCount(19);
  const te = page.locator('[data-form=te]');
  await expect(te).toContainText('んで');
  await te.click();
  await expect(page.locator('.hero .rule')).toContainText('み devient ん');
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

test('réglages : masquer les furigana ; les rōmaji ne servent qu’à chercher', async ({ page }) => {
  await start(page, '#reglages');
  await expect(page.getByText(/r[oō]maji/i)).toHaveCount(0);
  await page.getByLabel('Afficher les furigana').uncheck();
  await page.waitForTimeout(200); // le temps d'écrire sur le disque
  await page.reload();
  await tab(page, 'Cours');
  await page.getByRole('searchbox').fill('nomu');
  await expect(page.locator('.entry.vocab').first()).toContainText('boire');
  await expect(page.locator('.entry.vocab').first()).not.toContainText('nomu');
  await expect(page.locator('.entry.vocab rt').first()).toBeHidden();
});

test('petit écran (320 px) : rien ne déborde', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await start(page, '#reglages');
  await upload(page, JSON.stringify(richRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await upload(page, JSON.stringify(traitsRaw()));
  await expect(page.locator('.packs li')).toHaveCount(3);
  await upload(page, JSON.stringify(gestesRaw()));
  await expect(page.locator('.packs li')).toHaveCount(4);
  for (const hash of ['#heure', '#verbes/forme-te', '#verbes/groupes', '#verbes/gestes/un/oyogu', '#cours/gestes/un', '#adjectifs', '#adjectifs/traits/un/takai', '#nuances', '#corps', '#cours/traits/un', '#exercices/traits/un', '#cours', '#cours/demo/gare', '#cours/riche/un', '#exercices/riche/un', '#kana', '#compter', '#verbes', '#exercices', '#cartes', '#reglages']) {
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

async function gestes(page: Page, hash: string): Promise<void> {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(gestesRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, hash);
}

test('forme en て : le tableau par son, les réponses à cacher', async ({ page }) => {
  await gestes(page, '#cours');
  await page.getByRole('link', { name: 'Forme en て le tableau' }).click();
  await expect(page.locator('.views [aria-current]')).toHaveText('Forme en て');
  const line = (id: string) => page.locator(`[data-key="vocab:gestes/un/${id}"]`);
  await expect(line('oyogu').locator('.to')).toContainText('いで');
  await expect(line('iku')).toHaveClass(/odd/);
  await expect(page.getByText('Exception :')).toBeVisible();
  await page.getByRole('button', { name: 'Cacher les réponses' }).click();
  await expect(line('oyogu').locator('.to')).toHaveText('？');
  await line('oyogu').click();
  await expect(line('oyogu').locator('.to')).toContainText('いで');
  await line('oyogu').click(); // une fois la réponse vue, la ligne mène au verbe
  await expect(page.locator('.hero')).toContainText('nager');
  await expect(page.locator('.hero .scene svg path').first()).toBeAttached();
});

test('groupes : les exceptions, leur suite et les paires à ne pas confondre', async ({ page }) => {
  await gestes(page, '#cours');
  await page.getByRole('link', { name: /Exceptions/ }).click();
  await expect(page.locator('.exceptions .gallery a')).toHaveCount(3); // 見る, 起きる, 借りる
  await expect(page.locator('.exceptions tbody tr')).toHaveCount(3);
  await expect(page.locator('.exceptions')).toContainText('plus tard');
  await expect(page.locator('.versus')).toHaveCount(1);
  await expect(page.locator('.versus')).toContainText('poser');
  await page.locator('.exceptions .gallery a', { hasText: 'emprunter' }).click();
  await expect(page.locator('.hero')).toContainText('emprunter');
  await expect(page.getByRole('link', { name: 'voir les autres' })).toBeVisible();
});

test('horloge : la lecture suit les réglages', async ({ page }) => {
  await gestes(page, '#cours/gestes/un');
  await page.getByRole('link', { name: 'Ouvrir l’horloge' }).click();
  await page.getByLabel('Heures', { exact: true }).fill('8');
  await page.getByLabel('Minutes', { exact: true }).fill('55');
  await expect(page.locator('.clock strong')).toHaveText('8:55');
  await expect(page.locator('main')).toContainText('くじ ごふんまえ');
  await page.getByRole('button', { name: 'Heures : plus un' }).click();
  await expect(page.locator('.pair .stem')).toHaveText('くじ');
});

test('verbes et heure : une série de chaque', async ({ page }) => {
  await gestes(page, '#exercices');
  for (const name of ['Forme en て', 'Trouver le groupe', 'Verbes en images', 'Lire l’heure']) {
    await page.getByRole('button', { name, exact: true }).click();
    if (name === 'Verbes en images') await expect(page.locator('.exercise .scene svg path').first()).toBeAttached();
    if (name === 'Lire l’heure') await expect(page.locator('.exercise .clock svg')).toBeVisible();
    await page.locator('.choices .tile').first().click();
    await page.getByRole('button', { name: 'Vérifier' }).click();
    await expect(page.locator('.verdict')).toBeVisible();
    await page.getByRole('button', { name: 'Quitter' }).click();
  }
});

async function traits(page: Page, hash: string): Promise<void> {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(traitsRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, hash);
}

test('adjectifs : galerie par contraires, filtre, puis les formes', async ({ page }) => {
  await traits(page, '#cours/traits/un');
  await page.getByRole('link', { name: 'Voir les 11 adjectifs' }).click();
  await expect(page.locator('.duo')).toHaveCount(6);
  await expect(page.locator('.duo.solo')).toHaveCount(1);
  await expect(page.locator('.duo .scene svg path').first()).toBeAttached(); // les dessins arrivent d’un module à part
  await page.getByRole('button', { name: 'en な' }).click();
  await expect(page.locator('.duo')).toHaveCount(2);
  await page.getByRole('link', { name: 'calme' }).click();
  await expect(page.locator('.form')).toHaveCount(4);
  await page.locator('[data-form=kunai]').click();
  await expect(page.locator('.pair .ending')).toHaveText('じゃ ありません');
  await expect(page.locator('.rule')).toContainText('な disparaît');
  await page.locator('.opposite').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('にぎやか [な]');
  await start(page, '#adjectifs/traits/un/ii');
  await expect(page.locator('[data-form=kunai]')).toContainText('よくないです');
});

test('adjectifs et nuances : une série d’exercices de chaque', async ({ page }) => {
  await traits(page, '#exercices');
  for (const name of ['Réviser les adjectifs', 'Choisir la nuance']) {
    await page.getByRole('button', { name }).click();
    for (let i = 0; i < 4; i++) {
      await page.locator('.choices .tile').first().click();
      await page.getByRole('button', { name: 'Vérifier' }).click();
      await expect(page.locator('.verdict')).toBeVisible();
      await page.getByRole('button', { name: 'Continuer' }).click();
    }
    await page.getByRole('button', { name: 'Quitter' }).click();
  }
});

test('nuances : toucher une marche montre la phrase entière', async ({ page }) => {
  await traits(page, '#cours');
  await page.getByRole('link', { name: /Nuances/ }).click();
  await expect(page.locator('.spoken')).toContainText('C’est très grand.');
  await page.getByRole('button', { name: 'ぜんぜん' }).click();
  await expect(page.locator('.spoken .say')).toHaveText('これは ぜんぜん おおきくないです。');
  await expect(page.locator('.spoken')).toContainText('Ce n’est pas grand du tout.');
});

test('corps en 3D : le personnage se dessine, tourne et montre les mots', async ({ page }) => {
  await traits(page, '#cours');
  await page.getByRole('link', { name: /Le corps/ }).click();
  await expect(page.locator('.figure.ready')).toBeVisible({ timeout: 20_000 });
  // Des pixels de la couleur du t-shirt, à l’écran : la 3D est bien là, et pas seulement ses étiquettes.
  await expect.poll(async () => {
    const shot = (await page.locator('.figure').screenshot()).toString('base64');
    return page.evaluate(async (data) => {
      const img = new Image(); img.src = `data:image/png;base64,${data}`; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
      const px = g.getImageData(0, 0, c.width, c.height).data;
      let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i]! > px[i + 1]! + 20 && px[i + 2]! > px[i + 1]! + 30 && px[i]! > 150) n++;
      return n / (px.length / 4);
    }, shot);
  }).toBeGreaterThan(0.03);
  const back = page.locator('[data-part=senaka]');
  await expect(back).toHaveClass(/away/);
  await back.click();
  await expect(back).not.toHaveClass(/away/); // le personnage s’est retourné
  await expect(page.locator('.about')).toContainText('dos');
  await page.getByRole('button', { name: 'Tête' }).click();
  await expect(page.locator('.name')).toHaveCount(2);
});

test('corps en 3D : le test cache les mots, puis corrige', async ({ page }) => {
  await traits(page, '#corps');
  await page.getByRole('button', { name: 'Me tester' }).click({ timeout: 20_000 });
  await expect(page.locator('.name').first()).toHaveText('?');
  const asked = await page.locator('.about .say').innerText();
  await page.locator('.name').first().click();
  await expect(page.locator('.verdict')).toContainText(/Exact|Pas encore/);
  // Juste ou faux, la partie demandée s’allume et montre son nom.
  await expect(page.locator('.name[aria-pressed=true] .jp')).toHaveText(asked, { useInnerText: true });
  await page.getByRole('button', { name: 'Continuer' }).click();
  expect(await page.locator('.about .say').innerText()).not.toBe(asked);
  await page.getByRole('button', { name: 'Arrêter le test' }).click();
  await expect(page.locator('.names')).toHaveText([/main/, /./]);
});

test('sans WebGL : les mots du corps restent lisibles', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await traits(page, '#corps');
  await expect(page.locator('.figure.flat')).toBeVisible();
  await page.locator('[data-part=te]').click();
  await expect(page.locator('.about')).toContainText('main');
});

test('homonyme : la carte précise lequel est demandé', async ({ page }) => {
  await traits(page, '#cartes');
  const hint = page.locator('.flash[data-key="vocab:traits/un/takai"] .front .hint');
  for (let i = 0; i < 10 && !(await hint.count()); i++) {
    const count = await page.locator('.count').innerText();
    await page.getByRole('button', { name: 'Voir la réponse' }).click();
    await page.getByRole('button', { name: 'Bien' }).click();
    await expect(page.locator('.count')).not.toHaveText(count);
  }
  await expect(hint).toHaveText('prix');
});
