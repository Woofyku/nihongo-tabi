import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { countRaw, demoRaw, dureesRaw, gestesRaw, richRaw, scenesRaw, signsRaw, traitsRaw, knownRaw } from '../helpers';
import { FORM_IDS } from '../../src/domain/conjugation';
import { serializeBackup } from '../../src/domain/files';
import { newSave } from '../../src/domain/progress';
import { pathPoints } from '../../src/domain/strokes';
import { back, giveVoice, part, spoken, start, tab, unfold, upload } from './helpers';

test('lire une leçon : le plan, un point, les phrases, les mots, puis toutes les formes d’un verbe', async ({ page }) => {
  await start(page);
  await page.locator('.latest').click();
  await expect(page.locator('.points li').first()).toBeVisible();
  await expect(page.locator('.plan a')).toHaveCount(4);
  await expect(page.locator('.counts a')).toHaveText([/phrases/, /mots/, /kanji/]);
  await part(page, 'phrases');
  await expect(page.locator('.phrases .example').first()).toBeVisible();
  await expect(page.locator('.points, .plan')).toHaveCount(0); // une chose à la fois
  await back(page);
  await part(page, 'Raconter au passé');
  await expect(page.locator('.rule-page .pair')).toBeVisible();
  await back(page);
  await part(page, 'mots');
  await page.locator('[data-key="vocab:demo/gare/nomu"] summary').click();
  await page.locator('[data-key="vocab:demo/gare/nomu"]').getByText('Voir ses formes').click();
  await expect(page.locator('.form')).toHaveCount(4); // d’abord celles vues en cours
  await page.getByRole('button', { name: 'Toutes les formes' }).click();
  await expect(page.locator('.form')).toHaveCount(FORM_IDS.length);
  const te = page.locator('[data-form=te]');
  await expect(te).toContainText('んで');
  await te.click();
  await expect(page.locator('.hero .rule')).toContainText('み devient ん');
  await page.goBack(); // la leçon, à la page quittée
  await expect(page.locator('[data-key="vocab:demo/gare/nomu"]')).toBeVisible();
});

test('accueil : toutes les leçons sur un seul écran, sans défiler', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await start(page, '#reglages');
  const p = demoRaw(); p.id = 'serie'; p.title = 'Série';
  p.lessons = Array.from({ length: 15 }, (_, i) => ({ ...p.lessons[0], id: `n${i}`, order: i + 1, title: `Titre ${i + 1}, suite du titre` }));
  await upload(page, JSON.stringify(p));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await tab(page, 'Cours');
  await expect(page.locator('.latest')).toContainText('Leçon 15');
  await expect(page.locator('#tabs a')).toHaveCount(3);
  await expect(page.locator('.lessons a')).toHaveCount(16); // les quinze, et celle du lot d'essai
  expect(await page.locator('main').evaluate((m) => m.scrollHeight - m.clientHeight)).toBe(0);
  // Quatre par ligne, une couleur par ligne, le marque-page sur celle où l'on en est.
  const seen = await page.locator('.lessons a').evaluateAll((as) => as.map((a) => [Math.round(a.getBoundingClientRect().top), getComputedStyle(a).backgroundColor].join()));
  expect(new Set(seen).size).toBe(4);
  await expect(page.locator('.lessons a:has(.ribbon)')).toHaveAccessibleName(/Leçon 15, Titre 15, suite du titre/);
  await page.getByRole('link', { name: /Leçon 5, Titre 5/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Titre 5, suite du titre' })).toBeVisible();
});

const next = (page: Page, name: string) => page.locator('.step-foot').getByRole('button', { name, exact: true }).click();

test('suivi : chaque étape se coche, l’accueil propose la suite, la fleur vient à la fin', async ({ page }) => {
  await start(page);
  await expect(page.locator('.latest')).toContainText('Commencer la leçon');
  await page.locator('.latest').click();
  await expect(page.locator('.plan-title small')).toHaveText('4 points');
  await expect(page.locator('.plan .now, .counts .now')).toHaveCount(1);
  await expect(page.locator('.plan li').first().locator('.now .ribbon')).toBeVisible();
  await page.locator('.plan a').first().click();
  await expect(page.locator('.step-head')).toContainText('1 sur 4');
  await expect(page.getByRole('button', { name: 'Précédent' })).toHaveCount(0);
  await next(page, 'Compris, point 2');
  await expect(page.locator('.step-head')).toContainText('2 sur 4');
  await expect(page.locator('.trail .on')).toHaveCount(2);
  expect(await page.locator('main').evaluate((m) => m.scrollTop)).toBe(0);
  await back(page);
  await expect(page.locator('.plan-title small')).toHaveText('1 point lu sur 4');
  await expect(page.locator('.plan .read')).toHaveCount(1);
  await expect(page.locator('.plan li').nth(1).locator('.now .ribbon')).toBeVisible();
  await back(page);
  await expect(page.getByRole('img', { name: 'Étapes lues : 1 sur 7' })).toBeVisible();
  await page.locator('.latest', { hasText: 'Continuer au point 2' }).click();
  await expect(page.locator('.step-head')).toContainText('2 sur 4');
  for (const name of ['Compris, point 3', 'Compris, point 4', 'Compris, les phrases', 'Compris, les mots']) await next(page, name);
  await back(page);
  await part(page, 'kanji'); // dans le désordre : il restera les mots
  await next(page, 'C’est lu');
  await expect(page.locator('.hanamaru')).toHaveCount(0);
  await expect(page.locator('.counts .now')).toContainText('mots');
  await part(page, 'mots');
  await next(page, 'Compris, les kanji'); // la dernière étape manquante : retour au plan, avec la fleur
  await expect(page.locator('.lesson-head .hanamaru')).toBeInViewport();
  await expect(page.locator('.read-note')).toContainText(/Leçon lue le \d+/);
  await expect(page.locator('.ribbon')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'S’exercer sur cette leçon' })).toBeVisible();
  await page.reload();
  await expect(page.locator('.plan .read, .counts .read')).toHaveCount(7); // gardé sur le téléphone
  await page.locator('.plan a').first().click();
  await expect(page.locator('.step-foot').getByRole('button', { name: 'Point 2' })).toBeVisible();
  await page.getByRole('button', { name: 'Marquer comme non lu' }).click();
  await expect(page.locator('.hanamaru')).toHaveCount(0);
  await expect(page.locator('.plan .read, .counts .read')).toHaveCount(6);
});

test('suivi : le retour du téléphone ramène au plan, puis à l’accueil, sans repasser par chaque étape', async ({ page }) => {
  await start(page);
  await page.locator('.latest').click();
  await page.locator('.plan a').first().click();
  await next(page, 'Compris, point 2'); await next(page, 'Compris, point 3'); await next(page, 'Précédent');
  await expect(page.locator('.step-head')).toContainText('2 sur 4');
  await page.goBack();
  await expect(page.locator('.plan-title small')).toHaveText('2 points lus sur 4');
  await part(page, 'kanji'); await next(page, 'C’est lu');
  await expect(page.locator('.counts .read')).toHaveCount(1);
  await page.goBack();
  await expect(page.locator('.search')).toBeVisible();
});

test('suivi : toute la leçon d’un coup, dans les deux sens', async ({ page }) => {
  await start(page, '#cours/demo/gare');
  await page.getByRole('button', { name: 'Tout marquer comme lu' }).click();
  await expect(page.locator('.lesson-head .hanamaru')).toBeInViewport();
  await expect(page.locator('.plan .read, .counts .read')).toHaveCount(7);
  await page.getByRole('button', { name: 'Marquer comme non lue' }).click();
  await expect(page.locator('.hanamaru, .read')).toHaveCount(0);
  await tab(page, 'Cours');
  await expect(page.locator('.latest')).toContainText('Commencer la leçon');
});

test('suivi : la liste des leçons dit où en est chacune', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(signsRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#cours/signes/un');
  await part(page, 'kanji'); await next(page, 'C’est lu');
  await expect(page.locator('.lesson-head .hanamaru')).toBeVisible();
  await start(page, '#cours/demo/gare/grammaire/tai');
  await next(page, 'Compris, point 2');
  await tab(page, 'Cours');
  await expect(page.locator('.latest')).toContainText('À la gare'); // la lecture commencée passe devant la leçon la plus récente
  await expect(page.locator('.lessons li', { hasText: 'Premiers signes' }).locator('.hanamaru')).toBeVisible();
  await expect(page.getByRole('link', { name: /Premiers signes, lue$/ })).toBeVisible();
  await expect(page.locator('.lessons li', { hasText: 'Les premiers kanji' }).locator('.hanamaru')).toHaveCount(0);
});

test('un point : la phrase modèle, le mot important, la règle, sans répéter la phrase', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 500 });
  await start(page, '#cours/demo/gare');
  await page.locator('.plan a', { hasText: 'Raconter au passé' }).scrollIntoViewIfNeeded();
  const top = await page.locator('main').evaluate((m) => m.scrollTop);
  await part(page, 'Raconter au passé');
  await expect(page.locator('.compare .ending')).toHaveText('ました');
  await expect(page.locator('.rule-page')).toContainText('raconter au passé');
  await page.goBack(); // le plan, là où on l'avait laissé
  await expect.poll(() => page.locator('main').evaluate((m) => m.scrollTop)).toBe(top);
  await expect(page.locator('.back-link')).toHaveText('Retour : Cours');
  await part(page, 'Dire son envie');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dire son envie');
  await expect(page.locator('.goal mark')).toHaveText('たいです');
  await expect(page.locator('.back-link')).toHaveText('Retour : À la gare');
  const said = (await page.locator('.goal .example .jp').innerText()).replace(/\s/g, '');
  for (const other of await page.locator('.rule-page .example .jp').allInnerTexts()) expect(other.replace(/\s/g, '')).not.toBe(said);
});

test('une leçon sans résumé montre ses règles en tuiles, et un point inconnu ramène au plan', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(countRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#cours/compte/un');
  await expect(page.getByRole('heading', { name: 'Les règles' })).toBeVisible();
  await expect(page.locator('.plan a')).toHaveCount(2);
  await page.locator('.plan a').first().click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('〜ない');
  for (const gone of ['essentiel', 'grammaire', 'grammaire/disparue', 'nimporte']) { await start(page, `#cours/compte/un/${gone}`); await expect(page.locator('.plan')).toBeVisible(); }
});

test('recherche : le mot cherché vient en premier ; introuvable, il se note, puis se révise', async ({ page }) => {
  await start(page);
  const search = page.getByRole('searchbox');
  for (const asked of ['boire', 'nomu', 'のみます']) { await search.fill(asked); await expect(page.locator('.entry').first()).toHaveAttribute('data-key', 'vocab:demo/gare/nomu'); }
  await search.fill('mochiron');
  await page.getByRole('link', { name: 'Noter ce mot' }).click();
  const field = (name: string) => page.getByRole('textbox', { name });
  await field('En français').fill('mochiron'); await field('En français').fill('');
  await field('En japonais').fill('mochiron');
  await expect(page.locator('.typed')).toContainText('もちろん');
  await page.getByRole('button', { name: 'Noter', exact: true }).click();
  await expect(page.locator('.error:visible')).toHaveText('Écris le sens en français.');
  await field('En français').fill('bien sûr');
  await page.getByRole('button', { name: 'Noter', exact: true }).click();
  await expect(page.locator('.typed')).toContainText('もちろん est noté');
  await field('En japonais').fill('写真');
  await expect(field('Lecture des kanji')).toBeVisible();
  await field('Lecture des kanji').fill('shashin'); await field('En français').fill('photo');
  await field('En français').press('Enter');
  await page.getByRole('link', { name: 'Voir mes mots' }).click();
  await expect(page.locator('.az-word')).toHaveCount(2);
  await expect(page.locator('.az-word').filter({ hasText: 'photo' }).locator('rt')).toHaveText('しゃしん');
  await page.reload();
  await expect(page.locator('.az-word')).toHaveCount(2); // gardé sur le téléphone
  await tab(page, 'Cours');
  await search.fill('bien sur');
  await expect(page.locator('.entry').first()).toContainText('もちろん');
  await start(page, '#cartes');
  await expect(page.locator('.flash')).toHaveAttribute('data-key', /^vocab:moi\/mots\//); // avant ceux des leçons
});

const listed = (page: Page, fr: string) => page.locator('.az-word').filter({ has: page.locator('.fr', { hasText: new RegExp(`^${fr}$`) }) });
const letter = (page: Page, l: string) => page.locator('.rail button', { hasText: new RegExp(`^${l}$`) });

test('de A à Z : la liste suit l’alphabet français, une lettre y mène, le défilement allume la bonne', async ({ page }) => {
  await start(page, '#reperes');
  await page.locator('.shelf').getByRole('link', { name: 'De A à Z' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Mots de A à Z/);
  await expect(page.locator('.count')).toHaveText('15 mots');
  const fr = await page.locator('.az-word .fr').allTextContents();
  expect(fr.length).toBeGreaterThanOrEqual(15); expect(fr[0]).toBe('acheter');
  expect(fr).toEqual([...fr].sort(new Intl.Collator('fr').compare));
  expect(await page.locator('.rail button').allTextContents()).toEqual(await page.locator('section[data-letter]').evaluateAll((all) => all.map((e) => (e as HTMLElement).dataset['letter'])));
  const top = (l: string) => page.locator(`section[data-letter=${l}]`).evaluate((e) => Math.round(e.getBoundingClientRect().top - e.closest('main')!.getBoundingClientRect().top));
  await letter(page, 'B').click();
  expect(await top('B')).toBe(8); await expect(letter(page, 'B')).toHaveAttribute('aria-current', 'true');
  await letter(page, 'V').click(); // la dernière ne monte pas jusqu'en haut, mais elle est à l'écran, et allumée
  await expect(page.locator('section[data-letter=V]')).toBeInViewport(); await expect(page.locator('.rail [aria-current]')).toHaveText('V');
  await page.locator('main').evaluate((e) => { e.scrollTop = 0; });
  await expect(page.locator('.rail [aria-current]')).toHaveText('A');
  await letter(page, 'M').focus(); await page.keyboard.press('Enter'); await expect(page.locator('section[data-letter=M]')).toBeInViewport();
});

test('de A à Z : le doigt glisse d’une lettre à l’autre, et la lettre se lit en grand', async ({ page }) => {
  await start(page, '#glossaire');
  const at = async (l: string) => { const r = (await letter(page, l).boundingBox())!; return [r.x + r.width / 2, r.y + r.height / 2] as const; };
  await page.mouse.move(...await at('A')); await page.mouse.down();
  await expect(page.locator('.bubble')).toHaveText('A');
  await page.mouse.move(...await at('M'), { steps: 6 });
  await expect(page.locator('.bubble')).toHaveText('M'); await expect(page.locator('section[data-letter=M]')).toBeInViewport();
  await page.mouse.move(20, 5); await expect(page.locator('.bubble')).toHaveText('A'); // le doigt sort de la bande : la plus proche
  await page.mouse.up(); await expect(page.locator('.bubble')).toBeHidden();
});

test('de A à Z : ajouter un mot, le retrouver dans « Mes mots », le retirer et le remettre', async ({ page }) => {
  await start(page, '#glossaire/miens');
  await expect(page.locator('main')).toContainText('Rien ici pour le moment'); await expect(page.locator('.rail')).toHaveCount(0); await expect(page.locator('.az-word')).toHaveCount(0);
  await page.getByRole('link', { name: 'Tous les mots' }).click();
  const plus = (name: string) => page.getByRole('button', { name: `${name} dans mes mots` });
  await expect(plus('買います')).toHaveCount(0); await expect(plus('買う')).toHaveAttribute('aria-pressed', 'false'); // la leçon d'essai enseigne la forme neutre
  await plus('買う').click(); await expect(plus('買う')).toHaveAttribute('aria-pressed', 'true'); await plus('電車').click();
  await listed(page, 'manger').locator('summary').click();
  await expect(listed(page, 'manger').locator('rt').first()).toHaveText('た'); // toujours ses furigana
  await expect(listed(page, 'manger').getByRole('link', { name: 'À la gare' })).toHaveAttribute('href', '#cours/demo/gare/mots');
  await page.getByRole('link', { name: 'Mes mots' }).click();
  await expect(page.locator('.az-word .fr')).toHaveText(['acheter', 'train']); await expect(page.locator('.count')).toHaveText('2 mots');
  await expect(letter(page, 'B')).toBeDisabled(); await expect(letter(page, 'T')).toBeEnabled();
  await plus('買う').click(); await expect(page.locator('.count')).toHaveText('1 mot'); await expect(listed(page, 'acheter')).toBeVisible();
  await plus('買う').click(); await expect(page.locator('.count')).toHaveText('2 mots'); // un appui de trop se rattrape
  await plus('買う').click(); await expect(page.locator('.count')).toHaveText('1 mot');
  await page.reload(); await expect(page.locator('.az-word .fr')).toHaveText(['train']);
  // depuis la recherche de l'accueil
  await tab(page, 'Cours'); await page.getByRole('searchbox').fill('acheter');
  await page.locator('.entry summary').first().click();
  await page.getByRole('button', { name: 'Ajouter à mes mots' }).first().click();
  await expect(page.getByRole('button', { name: 'Dans mes mots' }).first()).toHaveAttribute('aria-pressed', 'true');
  await start(page, '#glossaire/miens'); await expect(page.locator('.az-word .fr')).toHaveText(['acheter', 'train']);
});

test('de A à Z : un mot à deux sens est à ses deux lettres, et ses deux lignes changent ensemble', async ({ page }) => {
  const p = demoRaw(); p.id = 'deux'; p.lessons[0].vocab = [{ id: 'deru', jp: '出[で]る', fr: 'sortir, partir', group: 'ichidan' }]; delete p.lessons[0].goals;
  await start(page, '#reglages'); await upload(page, JSON.stringify(p)); await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#glossaire');
  await expect(page.locator('section[data-letter=P] .fr').filter({ hasText: 'partir, sortir' })).toBeVisible(); await expect(page.locator('section[data-letter=S] .fr').filter({ hasText: 'sortir, partir' })).toBeVisible();
  await expect(page.locator('.count')).toHaveText('16 mots');
  const both = page.getByRole('button', { name: '出る dans mes mots' }); await expect(both).toHaveCount(2);
  await both.first().click(); await expect(both.last()).toHaveAttribute('aria-pressed', 'true');
  await start(page, '#glossaire/miens'); await expect(page.locator('.count')).toHaveText('1 mot'); await expect(page.locator('.az-word')).toHaveCount(2);
});

test('mes mots : écrire, corriger et effacer un mot à soi, et signaler un mot déjà dans une leçon', async ({ page }) => {
  await start(page, '#glossaire/miens');
  await page.getByRole('link', { name: 'Écrire un mot' }).click();
  const field = (name: string) => page.getByRole('textbox', { name });
  await field('En japonais').fill('かう');
  await expect(page.locator('.typed')).toContainText('Déjà vu, à la gare');
  await page.getByRole('button', { name: 'Ajouter à mes mots' }).click(); // un doigt suffit, rien à écrire
  await field('En japonais').fill('ぜひ'); await field('En français').fill('avec plaisr'); await field('En français').press('Enter');
  await page.getByRole('link', { name: 'Voir mes mots' }).click();
  await expect(page.locator('.az-word .fr')).toHaveText(['acheter', 'avec plaisr']);
  await listed(page, 'avec plaisr').locator('summary').click();
  await page.getByRole('link', { name: 'Corriger' }).click();
  await expect(field('En japonais')).toHaveValue('ぜひ');
  await field('En français').fill('avec plaisir');
  await page.getByRole('button', { name: 'Corriger' }).click();
  await expect(page.locator('.az-word .fr')).toHaveText(['acheter', 'avec plaisir']);
  await page.getByRole('link', { name: 'Tous les mots' }).click(); await expect(listed(page, 'avec plaisir')).toBeVisible(); await expect(page.locator('.count')).toHaveText('16 mots');
  await page.getByRole('button', { name: 'ぜひ dans mes mots' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Effacer' }).click();
  await expect(listed(page, 'avec plaisir')).toHaveCount(0); await expect(page.locator('.count')).toHaveText('15 mots');
  await start(page, '#glossaire/noter'); await back(page); await expect(page.getByRole('link', { name: 'Mes mots' })).toHaveAttribute('aria-current', 'true');
  await start(page, '#glossaire/corriger/inconnu'); await expect(page.getByRole('link', { name: 'Mes mots' })).toHaveAttribute('aria-current', 'true');
  await start(page, '#glossaire/nimporte'); await expect(page.locator('.az-word').first()).toBeVisible();
});

test('cartes en japonais : le français d’abord, sa propre progression', async ({ page }) => {
  await start(page, '#exercices');
  await page.getByRole('link', { name: /Du français au japonais, 10 cartes/ }).click();
  await expect(page.locator('.flash .front .jp')).toHaveCount(0); // rien ne donne la réponse
  await expect(page.locator('.flash .front .meaning')).toBeVisible();
  await page.getByRole('button', { name: 'Voir la réponse' }).click();
  await expect(page.locator('.flash .back .huge')).toBeVisible();
  await page.getByRole('button', { name: 'Facile' }).click();
  await expect(page.locator('.count')).toHaveText('9 à revoir');
  await tab(page, 'Réviser');
  await expect(page.getByRole('link', { name: /10 cartes pour aujourd’hui/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Du français au japonais, 9 cartes/ })).toBeVisible();
});

test('plusieurs leçons : on les choisit, on choisit la longueur, la série ne sort pas de là', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(knownRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#exercices');
  await page.getByRole('link', { name: 'Plusieurs leçons' }).click();
  await expect(page.locator('[aria-disabled]')).toHaveText('Choisis au moins une leçon');
  await page.locator('.pick label', { hasText: 'Étape 1' }).click();
  await page.locator('.pick label', { hasText: 'Étape 5' }).click();
  await page.getByRole('button', { name: '30 questions' }).click();
  await page.getByRole('link', { name: 'Commencer, 2 leçons' }).click();
  await expect(page.locator('.exercise')).toBeVisible();
  await back(page);
  await expect(page.locator('.pick :checked')).toHaveCount(2); // le choix est resté
  await page.reload();
  await start(page, '#exercices/lecons/serie'); // sans choix, on revient le faire
  await expect(page.locator('.pick')).toBeVisible();
});

test('repères : rangés par usage, sans catégorie vide', async ({ page }) => {
  await start(page, '#reperes');
  await expect(page.locator('main h2')).toHaveText(['Construire la phrase', 'Lire et écrire', 'Compter et dater', 'Découvrir']);
  await expect(page.locator('.shelf a')).toHaveText([/Grammaire/, /Verbes/, /Formes/, /Kana/, /Kanji/, /De A à Z/, /Calendrier/, /Les habits/, /Fêtes/]);
  await start(page, '#reglages');
  await upload(page, JSON.stringify(countRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await tab(page, 'Repères');
  await expect(page.locator('.shelf a')).toHaveText([/Grammaire/, /Verbes/, /Formes/, /Kana/, /Kanji/, /De A à Z/, /Classificateurs/, /Calendrier/, /Les habits/, /Fêtes/]);
  expect(await page.locator('main').evaluate((m) => m.scrollHeight - m.clientHeight)).toBe(0); // tout se voit sans défiler
  await expect(page.locator('.shelf .scene svg path').first()).toBeVisible();
  await page.getByRole('link', { name: 'Classificateurs' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Classificateurs');
});

test('repères : les voisines d’une rubrique sont à un geste, dans la même couleur', async ({ page }) => {
  await start(page, '#formes');
  const tabs = page.getByRole('navigation', { name: 'Construire la phrase' }), bar = page.locator('#top');
  const paint = () => bar.evaluate((b) => getComputedStyle(b).backgroundColor);
  await expect(tabs.locator('[aria-current]')).toHaveText(/Formes/);
  const blue = await paint();
  await tabs.getByRole('link', { name: 'Verbes' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verbes');
  await expect(tabs.locator('[aria-current]')).toHaveText(/Verbes/);
  expect(await paint()).toBe(blue);
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', blue);
  await start(page, '#kana');
  expect(await paint()).not.toBe(blue);
  await start(page, '#formes/te-imasu'); // une fiche garde la couleur, sans les intercalaires
  await expect(page.getByRole('navigation', { name: 'Construire la phrase' })).toHaveCount(0);
  expect(await paint()).toBe(blue);
  await start(page, '#exercices');
  expect(await paint()).not.toBe(blue);
});

test('repères : chaque rubrique a sa tuile, détachée des autres', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await start(page, '#reperes');
  const boxes = await page.locator('.shelf a').evaluateAll((as) => as.map((a) => { const r = a.getBoundingClientRect(); return { x: r.left, end: r.right, y: Math.round(r.top), paint: getComputedStyle(a).backgroundColor, cut: a.scrollWidth > a.clientWidth }; }));
  for (const [i, b] of boxes.entries()) {
    expect(b.cut).toBe(false);
    const next = boxes[i + 1];
    if (next?.y === b.y) { expect(next.x - b.end).toBeGreaterThanOrEqual(4); expect(next.paint).toBe(b.paint); } else if (next) expect(next.paint).not.toBe(b.paint);
  }
});

test('#verbes/<forme> ouvre une forme, les autres sont à un bouton de là', async ({ page }) => {
  await start(page, '#verbes/tewaikemasen');
  await expect(page.locator('.hero')).toContainText('il ne faut pas faire');
  await page.getByRole('button', { name: 'Seulement les formes vues en cours' }).or(page.getByRole('button', { name: 'Toutes les formes' })).click();
  await expect(page.locator('.form').first()).toBeVisible();
});

test('un repère ouvert depuis une leçon y ramène, rubriques et position gardées', async ({ page }) => {
  await gestes(page, '#cours/gestes/un');
  await part(page, 'mots');
  await unfold(page, 'Gestes');
  await page.locator('[data-key="vocab:gestes/un/oyogu"] summary').click();
  await page.locator('[data-key="vocab:gestes/un/oyogu"]').getByText('Voir ses formes').hover(); // au-dessus de « Compris », donc prêt à être touché
  const top = await page.locator('main').evaluate((m) => m.scrollTop);
  expect(top).toBeGreaterThan(0);
  await page.locator('[data-key="vocab:gestes/un/oyogu"]').getByText('Voir ses formes').click();
  await expect(page.locator('.hero')).toContainText('nager');
  await expect(page.locator('.back-link')).toHaveText('Retour : Leçon 3');
  await page.getByRole('link', { name: 'Liste', exact: true }).click(); // un détour par un autre repère ne perd pas la leçon
  await expect(page.locator('.segments [aria-current]')).toHaveText('Liste');
  await back(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Les mots');
  await expect(page.locator('[data-key="vocab:gestes/un/oyogu"]')).toBeVisible(); // le thème est resté ouvert
  await expect.poll(() => page.locator('main').evaluate((m) => m.scrollTop)).toBe(top);
  await tab(page, 'Repères');
  await page.getByRole('link', { name: 'Verbes' }).click();
  await expect(page.locator('.back-link')).toHaveText('Retour : Repères');
});

test('kanji : la fiche suit la feuille du cours, lectures, mots, écriture', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(signsRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await tab(page, 'Repères');
  await page.getByRole('link', { name: 'Kanji' }).click();
  await expect(page.locator('.fold[open] .signs li')).toHaveCount(3); // les fiches du chapitre, dans l’ordre du cours
  await page.locator('.signs a', { hasText: 'soleil' }).click();
  await expect(page.locator('main h2')).toHaveText(['Lectures', 'Mots', 'Écriture']);
  await expect(page.locator('.reads .on')).toHaveText(['ニチ', 'ジツ']);
  await expect(page.locator('.reads .kun')).toHaveText(['ひ', 'か']);
  await expect(page.locator('.words li')).toHaveCount(2);
  await expect(page.locator('main')).toContainText('4 traits');
  await expect(page.locator('.frames li')).toHaveCount(4);
  await expect(page.locator('.frames li').nth(2).locator('.now')).toHaveCount(1);
  await expect(page.locator('.frames li').nth(2).locator('.done')).toHaveCount(2);
  await page.getByRole('link', { name: 'Suivant : un' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('un');
  await expect(page.locator('.frames li')).toHaveCount(1);
  await back(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kanji');
  await page.getByRole('link', { name: 'Lire l’introduction' }).click();
  await expect(page.locator('.lesson-head')).toContainText('Les premiers kanji');
  await part(page, 'tableau');
  await expect(page.getByRole('table')).toContainText('seul'); // seul, il est déjà ouvert
});

test('kanji : une série de questions, sans donner la lecture', async ({ page }) => {
  await start(page, '#exercices/theme/kanji');
  await page.getByRole('link', { name: 'Lire et reconnaître' }).click();
  for (let i = 0; i < 4; i++) {
    await expect(page.locator('.prompt rt')).toHaveCount(0);
    await page.locator('.choices .tile').first().click();
    await page.getByRole('button', { name: 'Vérifier' }).click();
    await expect(page.locator('.verdict')).toBeVisible();
    await page.getByRole('button', { name: 'Continuer' }).click();
  }
  await back(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kanji');
});

test('réviser : une série mélangée depuis la page', async ({ page }) => {
  await start(page, '#exercices');
  await page.getByRole('link', { name: 'Série mélangée' }).click();
  await expect(page.locator('.exercise')).toBeVisible();
  await page.goBack();
  await page.getByRole('link', { name: /cartes pour aujourd’hui/ }).click();
  await expect(page.locator('.flash')).toBeVisible();
});

test('réviser arrive même si ses exercices tardent', async ({ page }) => {
  await page.route(/workshop-.*\.js/, async (r) => { await new Promise((ok) => setTimeout(ok, 400)); await r.continue(); });
  await start(page);
  await tab(page, 'Réviser');
  await page.goBack(); // on n'attend pas : l'écran demandé ensuite l'emporte
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Que veux-tu revoir ?');
  await tab(page, 'Réviser');
  await expect(page.getByRole('link', { name: 'Série mélangée' })).toBeVisible();
});

test.describe('sans copie hors ligne', () => {
  test.use({ serviceWorkers: 'block' });
  test('réviser : un chargement impossible est expliqué, le reste marche', async ({ page }) => {
    await page.route(/workshop-.*\.js/, (r) => r.abort());
    await start(page);
    await tab(page, 'Réviser');
    await expect(page.locator('#toast.show.bad')).toContainText('exercices');
    await tab(page, 'Repères');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Repères');
  });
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
  await start(page, '#cartes');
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
  await start(page, '#verbes/conjuguer');
  await page.getByLabel('Verbe').selectOption({ label: '泳ぐ (およぐ) : nager' });
  await expect(page.locator('.form')).toHaveCount(4); // seulement les formes vues en cours
  await page.getByRole('button', { name: 'Toutes les formes' }).click();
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
  expect(file.suggestedFilename()).toMatch(/^hiori-\d{4}-\d\d-\d\d\.json$/);
  const text = readFileSync(await file.path(), 'utf8');

  // Un autre téléphone, vide.
  const other = await (await browser.newContext({ baseURL: baseURL! })).newPage();
  await start(other, '#reglages');
  await upload(other, text);
  await expect(other.locator('#toast')).toContainText('restaurée');
  await start(other, '#cartes');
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
  await start(page, '#exercices/theme/verbes');
  await page.getByRole('link', { name: 'Construire une forme' }).click();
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
  await page.getByRole('group', { name: 'Furigana' }).getByRole('button', { name: 'Aucun' }).click();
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
  await upload(page, JSON.stringify(signsRaw()));
  await expect(page.locator('.packs li')).toHaveCount(5);
  await upload(page, JSON.stringify(countRaw()));
  await expect(page.locator('.packs li')).toHaveCount(6);
  await upload(page, JSON.stringify(scenesRaw()));
  await expect(page.locator('.packs li')).toHaveCount(7);
  for (const hash of ['#kanji', '#kanji/signes/un/k6c34', '#cours/signes/intro', '#cours/riche/un', '#cours/riche/un/mots', '#cours/riche/un/dialogue', '#cours/riche/un/tableaux', '#cours/demo/gare', '#cours/demo/gare/grammaire/tai', '#cours/demo/gare/dialogue', '#cours/demo/gare/kanji', '#glossaire', '#glossaire/miens', '#glossaire/noter', '#exercices/lecons', '#cartes/francais', '#grammaire', '#reperes', '#exercices/theme/verbes', '#exercices/theme/kanji', '#heure', '#formes', '#formes/te-imasu', '#formes/ta', '#formes/te/construire', '#formes/ta/construire', '#formes/dictionnaire/construire', '#calendrier', '#fetes', '#fetes/tanabata', '#habits', '#exercices/bilan', '#exercices/notion/kanji/ecriture', '#exercices/notion/sens/te-imasu', '#exercices/notion/dates', '#exercices/notion/habits', '#verbes/groupes', '#verbes/gestes/un/oyogu', '#cours/gestes/un', '#adjectifs', '#adjectifs/traits/un/takai', '#nuances', '#corps', '#cours/traits/un', '#exercices/traits/un', '#cours', '#cours/demo/gare', '#cours/riche/un', '#exercices/riche/un', '#kana', '#kana/き', '#kana/シ', '#cours/scenes/un/grammaire', '#verbes/machine', '#verbes/conjuguer', '#exercices/defi', '#exercices/defi/4721', '#formes/nom', '#compter', '#compter/compte/un/hon', '#formes/nai/construire', '#exercices/theme/compter', '#verbes', '#exercices', '#cartes', '#reglages']) {
    await start(page, hash);
    await page.locator('.fold, .az-word details').evaluateAll((es) => es.forEach((e) => { if (e instanceof HTMLDetailsElement) e.open = true; }));
    await page.waitForTimeout(30);
    expect(await page.evaluate(() => [...document.querySelectorAll('#app *')].filter((e) => !e.closest('.demo-stage svg *') && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className || e.tagName)), hash).toEqual([]);
  }
});

test('leçon riche : dialogue, tableau, thèmes, puis une série sur cette leçon', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(richRaw()));
  await expect(page.locator('#toast')).toContainText('Lot riche');
  await start(page, '#cours/riche/un');
  await part(page, 'dialogue');
  await expect(page.locator('.reply')).toHaveCount(3);
  await expect(page.locator('.reply .name-of')).toHaveText(['みせ', 'アナ', 'みせ']);
  await expect(page.locator('.reply .fr').first()).toBeVisible();
  await page.getByRole('button', { name: 'Cacher le français' }).click();
  await expect(page.locator('.reply .fr').first()).toBeHidden();
  await back(page);
  await part(page, 'tableaux');
  await unfold(page, 'Long ou court');
  await expect(page.getByRole('table')).toContainText('immeuble');
  await back(page);
  await part(page, 'mots');
  await unfold(page, 'Fruits');
  await expect(page.locator('[data-key="vocab:riche/un/ringo"]')).toBeVisible();
  await back(page);
  await page.getByRole('link', { name: 'S’exercer sur cette leçon' }).click();
  await expect(page.locator('.exercise')).toBeVisible();
  await back(page);
  await expect(page.locator('.lesson-head')).toContainText('Au marché');
});

test('kana : tableaux, puis dix questions', async ({ page }) => {
  await start(page, '#kana');
  await expect(page.locator('.kana')).toHaveCount(104);
  await page.getByRole('button', { name: 'Katakana' }).click();
  await expect(page.locator('.kana')).toHaveCount(122);
  await page.getByRole('link', { name: 'S’exercer' }).click();
  await page.getByRole('link', { name: 'Hiragana' }).click();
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
  await tab(page, 'Réglages');
  await upload(page, JSON.stringify(richRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#compter');
  await page.locator('.counters a').click();
  await expect(page.locator('.tally > div')).toHaveCount(11); // dix nombres et « combien »
  await expect(page.locator('.tally .odd')).toHaveCount(5);
  await tab(page, 'Cours');
  await page.getByRole('searchbox').fill('sanbon');
  await page.locator('.entry.counter summary').click();
  await page.getByRole('link', { name: 'Voir le tableau' }).click();
  await expect(page.locator('.tally .odd')).toHaveCount(5);
  await tab(page, 'Réviser');
  await page.getByRole('link', { name: 'Compter' }).click();
  await expect(page.locator('.choices .tile')).toHaveCount(4);
});

test('compter : une vignette par classificateur, une fiche, puis choisir le bon', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(countRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await tab(page, 'Repères');
  await page.getByRole('link', { name: 'Classificateurs' }).click();
  await expect(page.locator('.counters li')).toHaveCount(5);
  await expect(page.locator('.counters .scene svg path').first()).toBeVisible();
  await page.locator('.counters a', { hasText: 'choses en général' }).click();
  await expect(page.locator('.tally .odd')).toHaveCount(0); // 〜つ a ses propres nombres, rien n'est « irrégulier »
  await expect(page.locator('main')).toContainText('ひとつ');
  await expect(page.locator('.things')).toContainText('clé');
  await back(page);
  await expect(page.locator('.counters li')).toHaveCount(5);
  await page.getByRole('link', { name: 'S’exercer' }).click();
  const asks: string[] = [];
  for (let i = 0; i < 4; i++) {
    asks.push(await page.locator('.ask').innerText());
    await expect(page.locator('.choices .tile')).toHaveCount(4);
    await page.locator('.choices .tile').first().click();
    await page.getByRole('button', { name: 'Vérifier' }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();
  }
  expect(asks.filter((a) => a.startsWith('Quel mot pour compter')).length).toBe(2);
  expect(asks.filter((a) => a.startsWith('Comment dit-on')).length).toBe(2);
});

test('forme en ない : le tableau du cours, ses exceptions, et l’exercice', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(countRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#formes/nai');
  await page.getByRole('link', { name: 'La construire' }).click();
  const row = (name: string) => page.locator('.fold > summary', { hasText: name });
  await expect(page.locator('.te-line')).toHaveCount(0);
  await row('わない').click();
  await expect(page.locator('.te-line .to')).toHaveText('買かわない'); // 買 et sa lecture か
  await expect(page.locator('.fold[open] .note')).toContainText('わ, et pas あ');
  await row('らない').click();
  await expect(page.locator('.fold[open] .te-line.odd .to')).toHaveText('ない');
  await row('来').click();
  await expect(page.locator('.fold[open] .te-line', { hasText: 'venir' }).locator('.to')).toHaveText('来こない');
  await page.getByRole('button', { name: 'Cacher les réponses et me tester' }).click();
  await expect(page.locator('.te-line .to').first()).toHaveText('？');
  await start(page, '#exercices/theme/verbes');
  await page.getByRole('link', { name: 'Forme en ない' }).click();
  await expect(page.locator('.ask')).toHaveText('Mets ce verbe à la forme en ない.');
  await expect(page.locator('.choices .tile')).toHaveCount(4);
});

test('questions de cours, dessins et nombres', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(richRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#cours/riche/un/mots');
  await unfold(page, 'En images');
  await expect(page.locator('.gallery .scene svg')).toBeVisible();
  await expect(page.locator('.lesson-head')).toContainText('Leçon 1');
  await tab(page, 'Réviser');
  await page.getByRole('link', { name: 'Grammaire' }).click();
  await expect(page.locator('.exercise .scene')).toBeVisible();
  await page.locator('.tile[data-value="うえ"]').click();
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.locator('.verdict.good')).toBeVisible();
  await tab(page, 'Réviser');
  await page.getByRole('link', { name: 'Nombres' }).click();
  await expect(page.locator('.choices .tile')).toHaveCount(4);
});

test('verbe appris en ます : affiché ainsi dans la fiche, les verbes et les cartes', async ({ page }) => {
  await start(page, '#reglages');
  const p = demoRaw(); p.id = 'poli'; p.title = 'Lot poli';
  Object.assign(p.lessons[0], { id: 'un', order: 9, title: 'Aller', kanji: [], grammar: [], sentences: [], goals: [], vocab: [{ id: 'iku', jp: '行[い]く', fr: 'aller', group: 'godan', polite: true }] });
  await upload(page, JSON.stringify(p));
  await expect(page.locator('#toast')).toContainText('Lot poli');
  await start(page, '#cours/poli/un/mots');
  await expect(page.locator('.entry .head')).toContainText('きます');
  await page.locator('.entry summary').click();
  await page.getByRole('link', { name: 'Voir ses formes' }).click();
  await expect(page.locator('.hero h2')).toContainText('きます');
  await start(page, '#cartes');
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
  await gestes(page, '#formes/te');
  await page.getByRole('link', { name: 'La construire' }).click();
  await expect(page.locator('.segments [aria-current]')).toHaveText('La construire');
  await expect(page.locator('.te-line')).toHaveCount(0); // le tableau tient sur un écran, les verbes sont dessous
  await page.locator('.fold > summary').evaluateAll((es) => es.forEach((e) => (e as HTMLElement).click()));
  const line = (id: string) => page.locator(`[data-key="vocab:gestes/un/${id}"]`);
  await expect(line('oyogu').locator('.to')).toContainText('いで');
  await expect(line('iku')).toHaveClass(/odd/);
  await expect(page.getByText('Exception :')).toBeVisible();
  await page.getByRole('button', { name: 'Cacher les réponses et me tester' }).click();
  await expect(line('oyogu').locator('.to')).toHaveText('？');
  await line('oyogu').click();
  await expect(line('oyogu').locator('.to')).toContainText('いで');
  await line('oyogu').click(); // une fois la réponse vue, la ligne mène au verbe
  await expect(page.locator('.hero')).toContainText('nager');
  await expect(page.locator('.hero .scene svg path').first()).toBeAttached();
});

test('liste des verbes : classée comme sur la feuille, et une colonne à cacher pour apprendre', async ({ page }) => {
  await gestes(page, '#verbes');
  await expect(page.locator('.sheet [data-group="1"] .kin .sound').first()).toBeVisible();
  // Chaque verbe du groupe 1 finit par le son de son bloc.
  for (const kin of await page.locator('[data-group="1"] .kin').all()) {
    const sound = await kin.locator('.sound').textContent();
    for (const mark of await kin.locator('.verb mark').allTextContents()) expect(mark).toBe(sound);
  }
  const verb = page.locator('.verb[data-key="vocab:gestes/un/oyogu"]'), meaning = verb.locator('small');
  await expect(verb).toContainText('nager');
  await page.getByRole('button', { name: 'Cacher le français' }).click();
  await expect(meaning).toHaveCSS('visibility', 'hidden');
  await verb.click(); // un premier appui montre la réponse
  await expect(meaning).toHaveCSS('visibility', 'visible');
  await expect(page).toHaveURL(/#verbes$/);
  await verb.click(); // un second ouvre le verbe
  await expect(page.locator('.hero')).toContainText('nager');
  await expect(page.locator('.segments [aria-current]')).toHaveText('Conjuguer');
});

test('liste des verbes : les exceptions, leur suite et les paires à ne pas confondre', async ({ page }) => {
  await gestes(page, '#verbes/groupes');
  await expect(page.locator('.exceptions .verb')).toHaveCount(3); // 見る, 起きる, 借りる
  await unfold(page, 'Les formes des exceptions');
  await expect(page.locator('tbody tr')).toHaveCount(3);
  await expect(page.locator('[data-fold=formes]')).toContainText('plus tard');
  await unfold(page, 'À ne pas confondre');
  await expect(page.locator('.versus')).toHaveCount(1);
  await expect(page.locator('.versus')).toContainText('poser');
  await page.locator('.exceptions .verb', { hasText: 'emprunter' }).click();
  await expect(page.locator('.hero')).toContainText('emprunter');
  await expect(page.getByRole('link', { name: 'voir les autres' })).toBeVisible();
});

test('horloge : la lecture suit les réglages', async ({ page }) => {
  await gestes(page, '#cours/gestes/un/mots');
  await back(page);
  await page.getByRole('link', { name: 'L’heure' }).click();
  await page.getByLabel('Heures', { exact: true }).fill('8');
  await page.getByLabel('Minutes', { exact: true }).fill('55');
  await expect(page.locator('.clock strong')).toHaveText('8:55');
  await expect(page.locator('main')).toContainText('くじ ごふんまえ');
  await page.getByRole('button', { name: 'Heures : plus un' }).click();
  await expect(page.locator('.pair .stem')).toHaveText('くじ');
});

test('verbes et heure : une série de chaque', async ({ page }) => {
  await gestes(page, '#exercices');
  for (const name of ['Forme en て', 'Trouver le groupe', 'Verbes en images', 'L’heure']) {
    await start(page, name === 'L’heure' ? '#exercices' : '#exercices/theme/verbes');
    await page.getByRole('link', { name, exact: true }).click();
    if (name === 'Verbes en images') await expect(page.locator('.exercise .scene svg path').first()).toBeAttached();
    if (name === 'L’heure') await expect(page.locator('.exercise .clock svg')).toBeVisible();
    await page.locator('.choices .tile').first().click();
    await page.getByRole('button', { name: 'Vérifier' }).click();
    await expect(page.locator('.verdict')).toBeVisible();
    await back(page);
  }
});

async function traits(page: Page, hash: string): Promise<void> {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(traitsRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, hash);
}

test('adjectifs : galerie par contraires, filtre, puis les formes', async ({ page }) => {
  await traits(page, '#cours/traits/un/mots');
  await page.getByRole('link', { name: 'Les adjectifs en dessins' }).click();
  await expect(page.locator('.duo')).toHaveCount(6);
  await expect(page.locator('.duo.solo')).toHaveCount(1);
  await expect(page.locator('.duo .scene svg path').first()).toBeAttached(); // les dessins arrivent d’un module à part
  await page.getByRole('button', { name: 'en な' }).click();
  await expect(page.locator('.duo')).toHaveCount(2);
  await page.getByRole('link', { name: 'calme' }).click();
  await expect(page.locator('.form')).toHaveCount(8);
  await page.locator('[data-form=kunakatta]').click();
  await expect(page.locator('.pair .ending')).toHaveText('じゃ ありませんでした');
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
  for (const name of ['Adjectifs', 'Nuances']) {
    await page.getByRole('link', { name }).click();
    if (name === 'Adjectifs') { // plusieurs séries possibles, mais rien sur une forme pas encore vue
      await expect(page.locator('main .btn')).toHaveText(['Un peu de tout', 'Dessins', 'Contraires']);
      await page.getByRole('link', { name: 'Un peu de tout' }).click();
    } else await expect(page.locator('.choices .tile').first()).toBeVisible();
    for (let i = 0; i < 4; i++) {
      await page.locator('.choices .tile').first().click();
      await page.getByRole('button', { name: 'Vérifier' }).click();
      await expect(page.locator('.verdict')).toBeVisible();
      await page.getByRole('button', { name: 'Continuer' }).click();
    }
    await back(page);
    if (name === 'Adjectifs') await back(page); // la série, puis le menu du thème
  }
});

test('nuances : toucher une marche montre la phrase entière', async ({ page }) => {
  await traits(page, '#reperes');
  await page.getByRole('link', { name: 'Nuances' }).click();
  await expect(page.locator('.spoken')).toContainText('C’est très grand.');
  await page.getByRole('button', { name: 'ぜんぜん' }).click();
  await expect(page.locator('.spoken .say')).toHaveText('これは ぜんぜん おおきくないです。');
  await expect(page.locator('.spoken')).toContainText('Ce n’est pas grand du tout.');
});

test('corps en 3D : le personnage se dessine, tourne et montre les mots', async ({ page }) => {
  await traits(page, '#reperes');
  await page.getByRole('link', { name: 'Le corps' }).click();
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

/** Suit un tracé avec la souris, comme un doigt. */
async function trace(page: Page, d: string, reverse = false): Promise<void> {
  const box = (await page.locator('.pad').boundingBox())!, points = pathPoints(d).map(([x, y]) => [box.x + (x / 109) * box.width, box.y + (y / 109) * box.height] as const);
  if (reverse) points.reverse();
  await page.mouse.move(...points[0]!); await page.mouse.down();
  for (const p of points.slice(1)) await page.mouse.move(...p, { steps: 4 });
  await page.mouse.up();
}

test('dessiner un kanji : chaque trait est vérifié, puis on recommence de mémoire', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(signsRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#kanji/signes/un/k65e5');
  const strokes: string[] = signsRaw().lessons[0].kanji[0].strokes, say = page.locator('.pad-say');
  await page.getByRole('button', { name: 'Dessiner' }).click();
  await page.locator('.pad').scrollIntoViewIfNeeded();
  await trace(page, strokes[0]!, true);
  await expect(say).toContainText('sens'); // à l'envers : refusé, avec la raison
  await expect(page.locator('.pad .done')).toHaveCount(0);
  await trace(page, strokes[0]!);
  await expect(say).toHaveText('Trait 2 sur 4');
  await trace(page, strokes[3]!);
  await expect(page.locator('.pad .done')).toHaveCount(1); // le quatrième trait ne passe pas avant le deuxième
  for (const d of strokes.slice(1)) await trace(page, d);
  await expect(say).toContainText('Terminé');
  await page.getByRole('button', { name: 'De mémoire' }).click();
  await expect(page.locator('.pad .ghost, .pad .hint-stroke')).toHaveCount(0);
  await page.getByRole('button', { name: 'Un indice' }).click();
  await expect(page.locator('.pad .hint-stroke')).toHaveCount(1);
  await page.getByRole('button', { name: 'Recommencer' }).click();
  for (const d of strokes) await trace(page, d);
  await expect(say).toHaveText('Terminé, sans hésiter.');
  await start(page, '#exercices/bilan'); // seul le dessin de mémoire compte
  await expect(page.locator('.fold > summary', { hasText: 'Kanji : les écrire' })).toContainText('1 sur 1');
});

test('points faibles : proposés dans Réviser, relus, retravaillés, puis oubliés une fois réussis', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-05-10T10:00:00'));
  await start(page, '#exercices');
  await expect(page.getByText('tes points à retravailler s’afficheront ici')).toBeVisible();
  const save = newSave(new Date('2026-05-09')), at = new Date('2026-05-09').toISOString();
  save.answers = { 'mots/demo/gare': { log: '10000', missed: ['vocab:demo/gare/nomu'], at }, 'forme/te': { log: '0100', missed: ['vocab:demo/gare/nomu'], at }, 'regle/demo/gare/tai': { log: '000', missed: [], at }, 'kana/hiragana': { log: '1111111111', missed: [], at } };
  await start(page, '#reglages');
  await upload(page, serializeBackup(save, [demoRaw()], new Date('2026-05-09')));
  await expect(page.locator('#toast')).toContainText('restaur');
  await tab(page, 'Réviser');
  await expect(page.getByRole('heading', { name: 'À retravailler' })).toBeVisible();
  await expect(page.locator('main .fold')).toHaveCount(5); // trois notions, la leçon à relire, le bilan
  await page.locator('.fold > summary', { hasText: 'La forme en て' }).click();
  const open = page.locator('.fold[open]');
  await expect(open).toContainText('boire');
  await expect(open.getByRole('link', { name: 'Revoir le tableau' })).toHaveAttribute('href', '#formes/te');
  await open.getByRole('link', { name: 'M’exercer' }).click();
  await expect(page.locator('.ask')).toHaveText('Mets ce verbe à la forme en て.');
  await expect(page.locator('.prompt')).toContainText('飲'); // ce qui a été manqué passe en premier
  await page.locator('.choices .tile', { hasText: 'んで' }).click();
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.locator('.verdict.good')).toBeVisible();
  await start(page, '#exercices/bilan');
  await expect(page.locator('.fold > summary', { hasText: 'La forme en て' })).toContainText('2 sur 5');
  await expect(page.locator('main h2')).toHaveText(['À retravailler', 'Ça tient']);
  await expect(page.locator('.rows').last()).toContainText('Les hiragana');
});

test('formes : trois idées pour て います, et l’exercice pour les reconnaître', async ({ page }) => {
  await start(page, '#reperes');
  await page.getByRole('link', { name: 'Formes' }).click();
  await expect(page.locator('.signed li')).toHaveCount(7);
  await page.locator('.signed a', { hasText: 'En cours, un état, une habitude' }).click();
  await expect(page.locator('.idea strong')).toHaveText([/Action en cours/, /État qui dure/, /Habitude/]);
  await expect(page.locator('.idea .moment')).toHaveCount(3);
  await page.locator('.ideas summary').first().click();
  await expect(page.locator('.fold[open]')).toContainText('Pas encore vue en cours');
  await page.getByRole('link', { name: 'Reconnaître les idées' }).click();
  await page.locator('.choices .tile').first().click();
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.locator('.verdict')).toBeVisible();
  await back(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Forme en て います');
});

test('calendrier : la date du jour, un jour au nom irrégulier, un mois férié', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-04-15T10:00:00'));
  await page.setViewportSize({ width: 360, height: 740 });
  await start(page, '#calendrier');
  await expect(page.locator('.day-info .fr')).toHaveText('mercredi 15 avril 2026');
  // Seul dimanche est en rouge : l'en-tête du samedi l'était aussi, contrairement à ses jours.
  await expect(page.locator('.dow.rest .sr')).toHaveText(['dimanche']);
  await page.getByRole('button', { name: '20 avril' }).click();
  await expect(page.locator('.day-info')).toContainText('はつか');
  await page.getByRole('button', { name: 'Mois suivant' }).click();
  await expect(page.locator('.month-head small')).toHaveText('mai 2026');
  await page.getByRole('button', { name: '5 mai, férié' }).click();
  await expect(page.locator('.day-info')).toContainText('Férié');
  await page.getByRole('link', { name: /^Voir / }).click();
  await expect(page.locator('.feast svg path').first()).toBeVisible();
  await page.goBack();
  await unfold(page, 'Hier, demain');
  await page.getByRole('button', { name: 'Année' }).click();
  await expect(page.locator('.fold[open] .words')).toContainText('らいねん');
  await unfold(page, 'Compter une durée');
  const units = page.getByRole('group', { name: 'Unité' });
  await units.getByRole('button', { name: 'Heures' }).click();
  await expect(page.locator('.tally')).toContainText('いちじかん');
  // Aucune durée ne se coupe en deux lignes, de いちねん à はっしゅうかん.
  for (const unit of ['Années', 'Mois', 'Semaines', 'Jours', 'Minutes', 'Heures']) {
    await units.getByRole('button', { name: unit }).click();
    expect(await page.locator('.tally .jp').evaluateAll((all) => all.filter((e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1; }).map((e) => e.textContent))).toEqual([]);
  }
  // Six unités ne tiennent pas sur une ligne : elles passent sur deux, sans se chevaucher.
  const boxes = await units.getByRole('button').evaluateAll((all) => all.map((b) => { const r = b.getBoundingClientRect(), t = b.querySelector('span')!.getBoundingClientRect(); return { y: Math.round(r.y), fits: t.width <= r.width }; }));
  expect(boxes).toHaveLength(6); expect(new Set(boxes.map((b) => b.y)).size).toBe(2); expect(boxes.every((b) => b.fits)).toBe(true);
  await page.getByRole('link', { name: 'S’exercer : durées' }).click();
  await expect(page.locator('.choices .tile')).toHaveCount(4);
});

test('une leçon de conseils : le passé, l’air, le verbe devant un nom', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(dureesRaw()));
  await page.goto('./#formes/nom');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verbe devant un nom');
  await expect(page.locator('main')).not.toContainText('Pas encore vue');
  await page.goto('./#exercices/theme/adjectifs');
  await expect(page.locator('main .btn')).toHaveText(['Un peu de tout', 'Dessins', 'Contraires', 'Au passé', 'Avoir l’air']);
  await page.getByRole('link', { name: 'Au passé' }).click();
  await expect(page.locator('.choices .tile')).toHaveCount(4);
  await page.goto('./#cours/durees/deux/grammaire/passe');
  await page.locator('main a[href="#adjectifs"]').first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Adjectifs');
});

test('fêtes : la prochaine d’abord, une fiche par fête, les usages de tous les jours', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-07-06T10:00:00'));
  await start(page, '#fetes');
  await expect(page.locator('.next-feast')).toContainText('C’est demain');
  await expect(page.locator('.feasts li')).toHaveCount(10);
  await page.locator('.feasts a').first().click();
  await expect(page.locator('.words li').first()).toBeVisible();
  await page.getByRole('link', { name: /^Suivante/ }).click();
  await expect(page.locator('.feast-card')).toContainText('3 février');
  await back(page);
  await unfold(page, 'À table');
  await expect(page.locator('.fold[open]')).toContainText('いただきます');
});

test('habits : on touche un verbe autour du corps, puis un vêtement', async ({ page }) => {
  await start(page, '#habits');
  await page.locator('.dresser.ready').waitFor();
  const verb = (name: string) => page.locator('.spot', { hasText: name }), item = (name: string) => page.locator('.hanger', { hasText: name });
  await expect(page.locator('.spot')).toHaveCount(6);
  await expect(page.locator('.hanger')).toHaveText([/シャツ/, /セーター/, /コート/, /スーツ/, /kimono/]);
  await expect(page.locator('.hanger .photo canvas')).toHaveCount(5); // chaque vêtement est montré en image
  await verb('かぶります').click();
  await item('chapeau').click();
  await expect(page.locator('.worn-now')).toContainText('mettre un chapeau');
  await expect(page.locator('.worn-now')).toContainText('かぶります');
  await verb('はきます').click();
  await item('ズボン').click();
  await expect(page.locator('.gestures')).toContainText('はいて います');
  await expect(page.locator('.outfit')).toContainText('はいて、');
  await item('スカート').click(); // la jupe remplace le pantalon
  await expect(item('ズボン')).toHaveAttribute('aria-pressed', 'false');
  await item('スカート').click(); // la toucher encore l'enlève
  await expect(page.locator('.worn-now')).toContainText('enlever la jupe');
  await verb('つけます').click();
  await item('ネクタイ').click(); // la chemise vient avec la cravate
  await expect(page.locator('.outfit')).toContainText('シャツ');
  await verb('ちます').click(); // un parapluie se tient à la main
  await item('parapluie').click();
  await expect(page.locator('.worn-now')).toContainText('prendre un parapluie');
  await page.getByRole('button', { name: 'Tout enlever' }).click();
  await expect(page.locator('.hanger[aria-pressed=true]')).toHaveCount(0);
  await page.getByRole('link', { name: 'M’exercer' }).click();
  await expect(page.locator('.choices .tile').first()).toBeVisible();
  await back(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Les habits');
});

test('habits : tout tient sur un écran, aucune étiquette n’en touche une autre', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await start(page, '#habits');
  await page.locator('.dresser.ready').waitFor();
  for (const name of ['着', 'つけます', 'はきます']) {
    await page.locator('.spot', { hasText: name }).click();
    const boxes = await page.locator('.spot').evaluateAll((bs) => bs.map((b) => { const r = b.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] as const; }));
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) expect(a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]).toBe(false);
    const cut = await page.locator('.hanger').evaluateAll((bs) => bs.filter((b) => b.scrollWidth > b.clientWidth).length);
    expect(cut).toBe(0);
    const [rack, bar] = await Promise.all([page.locator('.rack').boundingBox(), page.locator('#tabs').boundingBox()]);
    expect(rack!.y + rack!.height).toBeLessThanOrEqual(bar!.y);
  }
});

test('habits : sans 3D, les mots et les verbes restent là', async ({ page }) => {
  await page.addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: Parameters<typeof real>) { return a[0] === 'webgl' ? null : real.apply(this, a); } as typeof real; });
  await start(page, '#habits');
  await page.locator('.dresser.flat').waitFor();
  await page.locator('.spot', { hasText: 'はきます' }).click();
  await page.locator('.hanger', { hasText: 'chaussures' }).click();
  await expect(page.locator('.worn-now')).toContainText('mettre des chaussures');
  await expect(page.getByRole('button', { name: 'Tourner' })).toHaveCount(0);
});

test('voix : sans voix japonaise, aucun bouton d’écoute, et les réglages expliquent', async ({ page }) => {
  await giveVoice(page, ['fr-FR']);
  await start(page, '#cours/demo/gare/mots');
  await expect(page.locator('.ear:visible, .listen-all:visible')).toHaveCount(0);
  await start(page, '#exercices');
  await expect(page.getByRole('link', { name: 'Écoute' })).toHaveCount(0);
  await start(page, '#reglages');
  await expect(page.getByText('Aucune voix japonaise trouvée.')).toBeVisible();
});

test('voix : les mots à la suite, un mot seul, et la vitesse lente gardée', async ({ page }) => {
  await giveVoice(page);
  await start(page, '#reglages');
  await upload(page, JSON.stringify(richRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#cours/riche/un');
  await part(page, 'dialogue');
  await page.getByRole('button', { name: 'Écouter le dialogue' }).click();
  await expect(page.getByRole('button', { name: 'Arrêter' })).toBeVisible();
  await expect.poll(async () => (await spoken(page)).length).toBe(3);
  await expect(page.getByRole('button', { name: 'Écouter le dialogue' })).toBeVisible();
  const said = await spoken(page);
  expect(new Set(said.map((s) => s.pitch)).size).toBe(2); // deux personnages, deux voix
  for (const { text, lang, rate } of said) { expect(text).not.toMatch(/[[\]]/); expect(lang).toBe('ja-JP'); expect(rate).toBe(0.9); }
  await start(page, '#reglages');
  await page.getByRole('button', { name: 'Lente' }).click();
  await tab(page, 'Repères');
  await page.waitForTimeout(200); // le réglage s'écrit sur le téléphone
  await page.reload();
  await start(page, '#kana/き');
  await page.locator('.ear').first().click();
  await expect.poll(async () => (await spoken(page)).at(-1)).toMatchObject({ text: 'キ', rate: 0.6 });
});

test('voix : quitter l’écran la fait taire', async ({ page }) => {
  await giveVoice(page);
  await start(page, '#reglages');
  await upload(page, JSON.stringify(richRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#cours/riche/un');
  await page.evaluate(() => { (window as unknown as { pace: number }).pace = 400; });
  await part(page, 'dialogue');
  await page.getByRole('button', { name: 'Écouter le dialogue' }).click();
  await expect(page.locator('.speaking')).toHaveCount(1);
  await tab(page, 'Repères');
  await page.waitForTimeout(1200);
  expect(await spoken(page)).toHaveLength(1);
});

test('écoute : on entend, on choisit, et on peut réentendre plus lentement', async ({ page }) => {
  await giveVoice(page);
  await start(page, '#exercices');
  await page.getByRole('link', { name: 'Écoute' }).click();
  await page.getByRole('link', { name: 'Les sons' }).click();
  await expect.poll(async () => (await spoken(page)).length).toBe(1);
  await page.getByRole('button', { name: 'Plus lentement' }).click();
  const [first, slow] = await spoken(page);
  expect(slow!.text).toBe(first!.text); expect(slow!.rate).toBeLessThan(first!.rate);
  for (let i = 0; i < 20 && !(await page.locator('.score').isVisible()); i++) {
    await page.locator('.choices .tile').first().click();
    await page.getByRole('button', { name: 'Vérifier' }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();
  }
  await expect(page.locator('.score')).toContainText('/ 10');
});

test('kana : un signe s’entend, se trace et se dessine', async ({ page }) => {
  await giveVoice(page);
  await start(page, '#kana');
  await page.locator('.kana', { hasText: 'き' }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Le signe き');
  await expect.poll(async () => (await spoken(page)).map((s) => s.text)).toEqual(['キ']);
  await expect(page.getByText('4 traits')).toBeVisible();
  await page.getByRole('button', { name: 'Dessiner' }).click();
  await expect(page.locator('.pad')).toBeVisible();
  await back(page);
  await expect(page.locator('.kana').first()).toBeVisible();
  await start(page, '#kana/ギャ'); // deux signes : sur une ligne, avec un lien vers chacun
  const sign = page.locator('.lesson-head .emblem');
  expect(await sign.evaluate((e) => e.getBoundingClientRect().height < 2 * parseFloat(getComputedStyle(e).fontSize) && e.scrollWidth <= e.clientWidth)).toBe(true);
  await expect(page.locator('.signs a')).toHaveCount(2);
  await page.locator('.signs a', { hasText: 'ヤ' }).click();
  await expect(page.getByText('2 traits')).toBeVisible();
});

test('animations : chacune vit dans sa règle, et la scène l’annonce', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(scenesRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#cours/scenes/un');
  await expect(page.locator('.demo')).toHaveCount(0); // rien ne joue sur le plan
  await page.locator('.plan a').first().click();
  const line = page.locator('.demo-say .model');
  await expect(line).toContainText('います');
  await page.getByRole('group', { name: 'Position' }).getByRole('button').nth(1).click();
  await expect(line.locator('mark')).toContainText('下');
  await page.getByRole('button', { name: 'La balle' }).click();
  await expect(line).toContainText('あります');
});

test('animations : dans les repères, là où elles servent', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(scenesRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  const line = page.locator('.demo-say .model');
  await start(page, '#heure');
  await page.getByLabel('Fin').fill('9');
  await expect(line).toContainText('九時');
  await expect(page.locator('.demo-say')).toContainText('Attention à 4, 7 et 9');
  await start(page, '#calendrier');
  await unfold(page, 'Compter une durée');
  await expect(page.locator('.demo')).toBeVisible();
  await start(page, '#verbes/machine');
  await expect(page.getByRole('button', { name: 'Transformer' })).toBeVisible();
  await start(page, '#formes/te-imasu');
  await page.getByLabel('Le temps qui passe').fill('50');
  await expect(line).toContainText('いま');
  await expect(line).toContainText('んで');
  await page.getByLabel('Le temps qui passe').fill('100');
  await expect(line).toContainText('ました');
  await page.getByRole('link', { name: 'Relire la règle, leçon 1' }).click(); // et retour à la règle du cours
  await expect(page.locator('.rule-page .demo')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('règle 8');
});

test('animations : les adjectifs se comparent, deviennent, ont l’air', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(traitsRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#adjectifs');
  for (const name of ['Comparer', 'Devenir', 'Avoir l’air']) {
    await unfold(page, name);
    await expect(page.locator('.fold[open]', { hasText: name }).locator('.demo')).toBeVisible();
  }
});

test('animations : la machine d’une règle s’ouvre dans la leçon, même sans mouvement', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await start(page, '#cours/demo/gare/grammaire/tekudasai');
  const demo = page.locator('.demo');
  await expect(demo.getByRole('button', { name: 'Transformer' })).toBeVisible();
  await demo.getByRole('button', { name: 'Transformer' }).click();
  await expect(demo.locator('.model')).toContainText(/[てで]/);
  await demo.getByRole('button', { name: 'ない' }).click();
  await demo.getByRole('button', { name: 'Transformer' }).click();
  await expect(demo.locator('.model')).toContainText('ない');
});

test('un lien d’invitation passe par le serveur, même une fois le site installé', async ({ page }) => {
  await start(page);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  expect((await page.goto('./'))!.fromServiceWorker()).toBe(true);
  expect((await page.goto('./entrer?cle=essai'))!.fromServiceWorker()).toBe(false);
});

/** Le mot écrit ainsi, et s'il montre sa lecture. */
const word = (page: Page, box: string, text: string) => page.locator(`${box} ruby`).filter({ hasText: new RegExp(`^${text}[ぁ-ゖ]+$`) }).first();
test('furigana : un kanji connu les perd dans les phrases, le toucher les rend', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(knownRaw()));
  await expect(page.getByText('16 sur 18 aujourd’hui')).toBeVisible(); // ceux de la leçon d'essai sont trop récents
  await start(page, '#cours/connus/cinq/dialogue');
  const drink = word(page, '.reply', '飲');
  await expect(drink.locator('rt')).toBeHidden();
  await expect(word(page, '.reply', '今日').locator('rt')).toBeVisible(); // lecture spéciale
  await expect(word(page, '.reply', '来').locator('rt')).toBeVisible();
  await expect(word(page, '.reply', '紅茶').locator('rt')).toBeVisible(); // jamais appris
  await drink.click();
  await expect(drink.locator('rt')).toBeVisible();
  await expect(word(page, '.reply', '店').locator('rt')).toBeHidden(); // seulement celui que l'on touche
  await drink.click();
  await expect(drink.locator('rt')).toBeHidden();
  // Sur le plan, toucher un mot ouvre sa page ; là, le toucher montre sa lecture.
  await back(page);
  await word(page, '.plan', '飲').click();
  const goal = word(page, '.goal', '飲');
  await expect(goal.locator('rt')).toBeHidden();
  await goal.click();
  await expect(goal.locator('rt')).toBeVisible();
});

test('furigana : les listes de mots, les fiches et la carte retournée les gardent', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(knownRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#cours/connus/un/mots');
  await expect(word(page, '.entry.vocab', '飲').locator('rt')).toBeVisible();
  await page.locator('.entry.vocab > summary', { hasText: 'boire' }).click();
  await expect(word(page, '.entry.vocab .example', '飲').locator('rt')).toBeHidden(); // la phrase d'exemple, elle, se lit
  await start(page, '#verbes/connus/un/nomu');
  await expect(word(page, '.hero h2', '飲').locator('rt')).toBeVisible();
  await start(page, '#cartes');
  const front = page.locator('.flash .front');
  for (let i = 0; i < 12 && !(await front.locator('ruby.known').count()); i++) {
    await page.getByRole('button', { name: 'Voir la réponse' }).click();
    await page.getByRole('button', { name: 'Facile' }).click();
    await page.waitForTimeout(60);
  }
  await expect(front.locator('ruby.known rt').first()).toBeHidden();
  await page.getByRole('button', { name: 'Voir la réponse' }).click();
  await expect(front.locator('ruby.known rt').first()).toBeVisible();
});

test('furigana : un kanji manqué à un exercice les retrouve, une bonne réponse les enlève', async ({ page }) => {
  await start(page, '#reglages');
  const few = knownRaw(); few.lessons[0].kanji.length = 4; // moins qu'une série : 飲 est toujours demandé
  await upload(page, JSON.stringify(few));
  await page.locator('.packs li').filter({ hasNotText: 'Lot connus' }).getByRole('button').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Retirer' }).click();
  await expect(page.locator('.packs li')).toHaveCount(1);
  const answer = async (right: boolean): Promise<void> => {
    await start(page, '#exercices/notion/kanji/sens');
    for (let i = 0; i < 10; i++) {
      const sign = await page.locator('.prompt').innerText(), wanted = sign === '飲';
      const tile = page.locator('.choices .tile');
      await (wanted ? (right ? tile.filter({ hasText: /^boire$/ }) : tile.filter({ hasNotText: /^boire$/ }).first()) : tile.first()).click();
      await page.getByRole('button', { name: 'Vérifier' }).click();
      if (wanted) { await expect(page.locator(right ? '.verdict.good' : '.verdict.bad')).toBeVisible(); await page.waitForTimeout(100); return; }
      await page.getByRole('button', { name: 'Continuer' }).click();
    }
    throw new Error('飲 n’a jamais été demandé');
  };
  const reading = async () => { await start(page, '#cours/connus/cinq/grammaire/de'); return word(page, '.goal', '飲').locator('rt'); };
  await answer(false);
  await expect(await reading()).toBeVisible();
  await answer(true);
  await expect(await reading()).toBeHidden();
});

test('réglages : tous les furigana, sauf connus, ou aucun ; le choix est gardé', async ({ page }) => {
  await start(page, '#reglages');
  await upload(page, JSON.stringify(knownRaw()));
  await expect(page.locator('.packs li')).toHaveCount(2);
  const pick = async (name: string): Promise<void> => {
    await start(page, '#reglages');
    await page.getByRole('group', { name: 'Furigana' }).getByRole('button', { name }).click();
    await page.waitForTimeout(150); // le temps d'écrire sur le disque
    await page.goto('./#cours/connus/cinq/dialogue'); await page.reload();
    await page.locator('.reply').first().waitFor();
  };
  const known = word(page, '.reply', '飲').locator('rt'), special = word(page, '.reply', '今日').locator('rt');
  await expect(page.getByRole('group', { name: 'Furigana' }).locator('[aria-pressed=true]')).toHaveText('Sauf connus');
  await pick('Tous');
  await expect(known).toBeVisible(); await expect(special).toBeVisible();
  await pick('Aucun');
  await expect(known).toBeHidden(); await expect(special).toBeHidden();
  await word(page, '.reply', '今日').click();
  await expect(special).toBeVisible();
  await pick('Sauf connus');
  await expect(known).toBeHidden(); await expect(special).toBeVisible();
});

const look = (page: Page, name: string) => page.getByRole('group', { name: 'Thème' }).getByRole('button', { name }).click();
const worn = (page: Page) => page.locator('html').getAttribute('data-theme');
/** La copie hors ligne est prête, et c'est elle qui répond. */
const covered = (page: Page) => page.evaluate(() => navigator.serviceWorker.ready.then(() => new Promise<void>((ok) => {
  if (navigator.serviceWorker.controller) ok(); else navigator.serviceWorker.addEventListener('controllerchange', () => ok());
})));
const barColor = (page: Page) => page.locator('meta[name=theme-color]').getAttribute('content');

test('thème : il change tout de suite, reste après un rechargement, et on revient à celui d’origine', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/themes/')) asked.push(r.url().split('/').pop()!.replace(/-[\w-]{8}\./, '.')); });
  await start(page, '#reglages');
  const group = page.getByRole('group', { name: 'Thème' });
  await expect(group.getByRole('button', { name: 'Pastel' })).toHaveAttribute('aria-pressed', 'true');
  const [before, bar] = [await page.locator('body').evaluate((b) => getComputedStyle(b).fontFamily), await barColor(page)];
  expect(asked).toEqual([]); // rien n'est demandé à qui garde la charte d'origine
  await look(page, 'Café rétro');
  await expect(group.getByRole('button', { name: 'Café rétro' })).toHaveAttribute('aria-pressed', 'true');
  expect(await worn(page)).toBe('cafe');
  await expect(page.locator('body')).toHaveCSS('font-family', /Zen Maru/);
  await expect.poll(() => barColor(page)).not.toBe(bar);
  await page.reload();
  await page.locator('#view main').waitFor();
  expect(await worn(page)).toBe('cafe');
  await tab(page, 'Cours');
  await expect(page.locator('.lessons .emblem').first()).toHaveCSS('border-radius', '50%');
  expect(await page.evaluate(() => document.fonts.load('500 20px "Zen Maru JP"', '食べます').then((f) => f.length))).toBe(1);
  expect(asked.filter((f) => /shippori|figtree|indigo/.test(f))).toEqual([]);
  await start(page, '#reglages');
  await look(page, 'Indigo');
  await expect.poll(() => worn(page)).toBe('indigo');
  await look(page, 'Pastel');
  await expect.poll(() => worn(page)).toBe('base');
  await expect(page.locator('body')).toHaveCSS('font-family', before);
  await expect.poll(() => barColor(page)).toBe(bar);
});

test('thème : gardé hors ligne avec ses polices, et suivi par la sauvegarde', async ({ page, context }) => {
  await start(page, '#reglages');
  await covered(page);
  await look(page, 'Indigo');
  await expect.poll(() => worn(page)).toBe('indigo');
  await tab(page, 'Cours');
  await page.evaluate(() => document.fonts.ready);
  await expect.poll(() => page.evaluate(() => caches.open('nihongo-tabi-themes').then((c) => c.keys()).then((k) => k.length))).toBe(4); // la feuille et ses trois polices
  await context.setOffline(true);
  await page.reload();
  await page.locator('.lessons').waitFor();
  expect(await worn(page)).toBe('indigo');
  expect(await page.evaluate(() => document.fonts.load('600 20px "Shippori Mincho"', '食').then((f) => f.length))).toBe(1);
  await context.setOffline(false);
  await start(page, '#reglages');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exporter ma sauvegarde' }).click()]);
  const text = readFileSync(await file.path(), 'utf8');
  await look(page, 'Pastel');
  await expect.poll(() => worn(page)).toBe('base');
  await upload(page, text); // rien n'a encore été appris : le site ne demande pas avant de remplacer
  await expect.poll(() => worn(page)).toBe('indigo');
  await expect(page.getByRole('group', { name: 'Thème' }).getByRole('button', { name: 'Indigo' })).toHaveAttribute('aria-pressed', 'true');
});

test.describe('thème qui ne se charge pas', () => {
  test.use({ serviceWorkers: 'block' });
  test('l’ancien reste, le site l’explique, et un second essai marche', async ({ page }) => {
    await start(page, '#reglages');
    await page.route(/themes\/cafe-.*\.css/, (r) => r.abort());
    await look(page, 'Café rétro');
    await expect(page.locator('#toast.show.bad')).toContainText('thème');
    expect(await worn(page)).toBe('base');
    await expect(page.getByRole('group', { name: 'Thème' }).getByRole('button', { name: 'Pastel' })).toHaveAttribute('aria-pressed', 'true');
    await look(page, 'Café rétro'); // toujours pas de réseau : il ne doit pas croire que la feuille est là
    await expect(page.locator('#toast.show.bad')).toContainText('thème');
    expect(await worn(page)).toBe('base');
    await page.unroute(/themes\/cafe-.*\.css/);
    await look(page, 'Café rétro');
    await expect.poll(() => worn(page)).toBe('cafe');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(241, 248, 244)');
    // Au démarrage, la charte d'origine plutôt qu'une page vide.
    await page.route(/themes\/cafe-.*\.css/, (r) => r.abort());
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Réglages');
    expect(await worn(page)).not.toBe('cafe');
  });
});

// Le て de « forme en て » prenait le fond blanc de la pastille, avec un texte blanc.
test('formes à construire : le japonais se lit dans une pastille cochée', async ({ page }) => {
  await start(page, '#exercices/theme/verbes');
  await page.getByText('Formes à construire').click();
  const sign = page.locator('.chips label:has(input[value=te]) .jp');
  await expect(sign).toBeVisible();
  await page.locator('.chips input[value=te]').check({ force: true });
  await expect(sign).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(sign).toHaveCSS('color', 'rgb(255, 255, 255)');
});

for (const name of ['Pastel', 'Indigo', 'Café rétro']) {
  test(`${name} : l’accueil et Repères tiennent sans défiler, sans rien qui dépasse`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await start(page, '#reglages');
    await look(page, name);
    await expect(page.getByRole('group', { name: 'Thème' }).getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
    for (const to of ['Cours', 'Repères']) {
      await tab(page, to);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.locator('#view main').evaluate((m) => [m.scrollHeight - m.clientHeight, m.scrollWidth - m.clientWidth].map((n) => Math.max(0, n))), to).toEqual([0, 0]);
    }
  });
}
