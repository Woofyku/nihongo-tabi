/** Un test par bug corrigé, quand il faut un navigateur pour le voir. */
import { expect, test } from '@playwright/test';
import { countRaw, demoRaw, richRaw, knownRaw } from '../helpers';
import { SCREENS, giveVoice, start, tab, upload } from './helpers';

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

test('deux pages demandées coup sur coup : la seconde reste affichée', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(countRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await page.evaluate(() => { location.hash = '#verbes'; location.hash = '#cours/compte/un/grammaire/naide'; });
  await expect(page.locator('.step-head')).toContainText('2 sur 2');
  await page.waitForTimeout(300); // un second affichage ramenait ailleurs aussitôt
  await expect(page.locator('.step-head')).toContainText('2 sur 2');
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

test('page d’une étape : rien ne dépasse sous « Compris », et la fin du texte n’est pas couverte', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 500 });
  for (const hash of ['#cours/demo/gare/grammaire/tai', '#cours/demo/gare/mots']) {
    await start(page, hash);
    const box = () => page.evaluate(() => { const at = (s: string) => document.querySelector(s)!.getBoundingClientRect(), foot = at('.step-foot'), last = document.querySelector('.step-foot')!.previousElementSibling!.getBoundingClientRect(); return { foot: foot.bottom, top: foot.top, main: at('main').bottom, last: last.bottom }; });
    const a = await box(); expect(Math.abs(a.foot - a.main)).toBeLessThanOrEqual(1);
    await page.locator('main').evaluate((m) => { m.scrollTop = m.scrollHeight; });
    const b = await box(); expect(Math.abs(b.foot - b.main)).toBeLessThanOrEqual(1); expect(b.last).toBeLessThanOrEqual(b.top);
  }
});

test('dialogue : un personnage, une couleur ; toutes les répliques sur la même marge, sur toute la largeur', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await start(page, '#reglages');
  await upload(page, JSON.stringify(richRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#cours/riche/un/dialogue');
  await expect(page.locator('.reply')).toHaveCount(3);
  const faces = await page.locator('.reply .face').evaluateAll((es) => es.map((e) => getComputedStyle(e).backgroundColor));
  expect(faces).toHaveLength(3);
  expect(faces[0]).toBe(faces[2]);
  expect(faces[0]).not.toBe(faces[1]);
  expect(faces).not.toContain('rgba(0, 0, 0, 0)');
  const lines = await page.locator('.reply .say').evaluateAll((es) => es.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.width]; }));
  expect(new Set(lines.map(([x]) => x)).size).toBe(1);
  expect(lines[0]![1]).toBeGreaterThan(250);
});

test('dialogue : une journée racontée se lit heure par heure, sans personnage', async ({ page }) => {
  await start(page, '#reglages');
  const p = richRaw(); p.lessons[0].dialogue = [{ who: '9:00', jp: 'おきました。', fr: 'Je me suis levé.' }, { who: '9:30', jp: 'たべました。', fr: 'J’ai mangé.' }];
  await upload(page, JSON.stringify(p));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#cours/riche/un');
  await page.locator('.counts a', { hasText: 'journée' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Une journée, heure par heure');
  await expect(page.locator('.reply .when')).toHaveText(['9:00', '9:30']);
  await expect(page.locator('.face')).toHaveCount(0);
});

test('couleur : le haut de page dit le lieu, les tuiles restent neutres', async ({ page }) => {
  const paint = (s: string) => page.locator(s).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  await start(page, '#formes');
  const [top, tile] = [await paint('#top'), await paint('.tiles > *')];
  await start(page, '#fetes');
  expect(await paint('#top')).not.toBe(top);
  expect(await paint('.tiles > *')).toBe(tile);
});

test('habits : quitter l’écran pendant que les images se fabriquent ne casse rien', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await start(page, '#habits');
  await page.locator('.dresser.ready').waitFor();
  await page.locator('.spot', { hasText: 'つけます' }).click();
  await tab(page, 'Cours');
  await page.waitForTimeout(900);
  await start(page, '#habits');
  await expect(page.locator('.hanger .photo canvas')).toHaveCount(5);
  expect(errors).toEqual([]);
});

test('furigana : le tableau de 来ます garde ses lectures ; toucher un mot ne fait pas sauter la page', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(knownRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#verbes/connus/un/kuru');
  for (const rt of await page.locator('main ruby rt').all()) await expect(rt).toBeVisible();
  await start(page, '#cours/connus/cinq/grammaire/de');
  const line = page.locator('.goal .example'), before = (await line.boundingBox())!.height;
  await line.locator('ruby.known').first().click();
  expect(Math.abs((await line.boundingBox())!.height - before)).toBeLessThanOrEqual(8);
});

test('de A à Z : aucun mot n’est coupé, ni japonais ni français, et les lettres tiennent au-dessus de la barre des onglets', async ({ page }) => {
  await start(page, '#reglages');
  const p = demoRaw(); p.id = 'long'; p.lessons[0].vocab = [{ id: 'a', jp: 'コンピューター', fr: 'ordinateur de bureau' }, { id: 'b', jp: 'いらっしゃいませ', fr: 'bienvenue (magasin)' }, { id: 'c', jp: 'つける', fr: 'porter (accessoire)', group: 'ichidan' }, { id: 'd', jp: 'ティッシュペーパー', fr: 'mouchoir' }]; delete p.lessons[0].goals;
  await upload(page, JSON.stringify(p));
  await expect(page.locator('.packs li')).toHaveCount(2);
  for (const [width, height] of [[320, 568], [360, 740], [740, 360]] as const) {
    await page.setViewportSize({ width, height });
    await start(page, '#glossaire');
    const lines = await page.locator('.az-word summary .jp').evaluateAll((all) => all.map((e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((b) => Math.round(b.bottom))).size; }));
    expect(lines.length).toBeGreaterThan(17); expect(Math.max(...lines)).toBeLessThanOrEqual(2); // la lecture au-dessus, le mot dessous
    const cut = await page.locator('.az-word summary .fr').evaluateAll((all) => all.flatMap((e) => [...e.textContent.matchAll(/\S+/g)].filter((m) => { const r = document.createRange(); r.setStart(e.firstChild!, m.index); r.setEnd(e.firstChild!, m.index + m[0].length); return new Set([...r.getClientRects()].map((b) => Math.round(b.top))).size > 1; }).map((m) => m[0])));
    expect(cut).toEqual([]);
    // L'écran vient de changer de taille : les lettres se replacent à l'image suivante.
    await expect(async () => {
      const [rail, bar] = [(await page.locator('.rail').boundingBox())!, (await page.locator('#tabs').boundingBox())!];
      expect(rail.y + rail.height).toBeLessThanOrEqual(bar.y); expect(rail.x + rail.width).toBeLessThanOrEqual(width); expect(rail.x + rail.width).toBeGreaterThan(Math.min(width, 640) - 1);
      expect(await page.locator('.az-word .plus').evaluateAll((all, x) => all.every((e) => e.getBoundingClientRect().right <= x), rail.x + 10)).toBe(true);
    }).toPass({ timeout: 5000 });
  }
});

test('de A à Z : au retour d’une leçon, le mot touché est à la même hauteur', async ({ page }) => {
  await start(page, '#reglages');
  const p = demoRaw(), kana = [...'かきくけこさしすせそ']; p.id = 'longue'; delete p.lessons[0].goals;
  // Des lignes à deux étages : tant qu'on ne les voit pas, leur hauteur est mal devinée.
  p.lessons[0].vocab = kana.flatMap((a, i) => kana.map((b, j) => ({ id: `v${i}${j}`, jp: `${a}${b}いらっしゃい`, fr: `mot assez long ${i}${j}` })));
  await upload(page, JSON.stringify(p));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await page.setViewportSize({ width: 320, height: 640 });
  await start(page, '#glossaire');
  // Descendre comme au doigt : les lignes traversées prennent leur vraie hauteur.
  for (let i = 0; i < 14; i++) { await page.locator('main').evaluate((e) => { e.scrollTop += 420; }); await page.waitForTimeout(20); }
  const at = await page.locator('.az-word').evaluateAll((all) => all.findIndex((e) => e.getBoundingClientRect().top > 250)), row = page.locator('.az-word').nth(at);
  await row.locator('summary').click(); const before = (await row.boundingBox())!.y;
  await row.getByRole('link').click(); await expect(page.locator('.az')).toHaveCount(0);
  await page.goBack(); await expect(row.locator('details')).toHaveAttribute('open');
  await expect(async () => { expect(Math.abs((await row.boundingBox())!.y - before)).toBeLessThanOrEqual(4); }).toPass({ timeout: 3000 });
});
