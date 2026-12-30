import { expect, test, type Page } from '@playwright/test';
import { part, start, upload } from './helpers';
import { richRaw } from '../helpers';

const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const answers = (page: Page) => page.locator('.duel .choices button');
const TRAP = '<img src=x onerror="window.pwned=1">';

/** Deux téléphones, chacun son navigateur : l'un crée un défi, l'autre le rejoint par le lien. */
async function together(a: Page, b: Page, topic = 'Habits'): Promise<string> {
  await start(a, '#exercices');
  await a.getByRole('link', { name: 'Défi à deux téléphones' }).click();
  await click(a, topic); await click(a, 'Créer le défi');
  const code = (await a.locator('.code').textContent())!;
  expect(code).toMatch(/^\d{4}$/);
  await start(b, `#exercices/defi/${code}`);
  await expect(b.getByRole('textbox', { name: 'Code du défi' })).toHaveValue(code);
  await click(b, 'Rejoindre');
  return code;
}

test('défi : mêmes questions au même moment, score, fin et revanche', async ({ browser }) => {
  test.setTimeout(60_000);
  const one = await browser.newContext(), two = await browser.newContext(), a = await one.newPage(), b = await two.newPage();
  await together(a, b);
  for (let i = 1; i <= 10; i++) {
    for (const p of [a, b]) await expect(p.locator('.board .hint')).toHaveText(`${i} / 10`);
    await expect(a.locator('.told-so')).toBeAttached(); await expect(b.locator('.told-so')).toBeAttached();
    const [asked, same] = await Promise.all([a, b].map((p) => p.locator('.ex-body').innerText()));
    expect(same).toBe(asked);
    await answers(a).first().click();
    if (i === 1) { await expect(a.locator('.told-so')).toHaveText('Répondu. L’autre réfléchit…'); await expect(b.locator('.told-so')).toHaveText('L’autre a répondu.'); await expect(a.locator('.verdict')).toHaveCount(0); }
    await answers(b).last().click();
    if (i < 10) await expect(a.locator('.verdict')).toBeVisible();
  }
  for (const p of [a, b]) await expect(p.getByRole('heading', { level: 1 })).toHaveText(/^(Gagné\s!|Perdu|Égalité)$/);
  const [mine, theirs] = await Promise.all([a, b].map((p) => p.locator('.code').textContent()));
  expect(mine!.split(' – ').reverse().join(' – ')).toBe(theirs);
  await click(a, 'Revanche'); await click(b, 'Accepter la revanche');
  for (const p of [a, b]) await expect(p.locator('.board .hint')).toHaveText('1 / 10');
  await b.locator('.back-link').click();
  await expect(a.locator('main')).toContainText('L’autre a quitté le défi.');
  await one.close(); await two.close();
});

test('défi : la page rechargée retrouve la partie, un troisième téléphone est refusé', async ({ browser }) => {
  const [a, b, c] = await Promise.all([1, 2, 3].map(async () => (await browser.newContext()).newPage()));
  const code = await together(a!, b!);
  await expect(a!.locator('.board')).toBeVisible();
  await b!.reload();
  await expect(b!.locator('.board')).toBeVisible();
  await start(c!, `#exercices/defi/${code}`);
  await click(c!, 'Rejoindre');
  await expect(c!.locator('#toast.show.bad')).toContainText('Ce défi se joue déjà à deux.');
  for (const p of [a, b, c]) await p!.context().close();
});

test('défi : un code faux ou une coupure de réseau s’expliquent', async ({ page, context }) => {
  await start(page, '#exercices/defi');
  await page.getByRole('textbox', { name: 'Code du défi' }).fill('47'); await click(page, 'Rejoindre');
  await expect(page.locator('#toast.show.bad')).toContainText('Le code fait quatre chiffres.');
  await page.getByRole('textbox', { name: 'Code du défi' }).fill('0000'); await click(page, 'Rejoindre');
  await expect(page.locator('#toast.show.bad')).toContainText('Aucun défi avec ce code.');
  await context.setOffline(true);
  await click(page, 'Créer le défi');
  await expect(page.locator('#toast.show.bad')).toContainText('Vérifie ta connexion');
  await expect(page.getByRole('button', { name: 'Créer le défi' })).toBeEnabled();
});

test('sécurité : des questions piégées venues de l’autre téléphone restent du texte', async ({ page, request, baseURL }) => {
  const at = (path: string) => new URL(`defi/${path}`, baseURL).href, question = { ask: TRAP, prompt: TRAP, options: [TRAP, 'b'], answer: 'b', explain: TRAP };
  const { code, token } = await (await request.post(at(''), { data: { questions: [question] } })).json() as { code: string; token: string };
  await start(page, `#exercices/defi/${code}`);
  await click(page, 'Rejoindre');
  // L'autre téléphone, réduit à son flux : la partie commence quand les deux écoutent.
  const other = new AbortController();
  void fetch(at(`${code}/suivre?token=${token}`), { signal: other.signal }).then((r) => r.text()).catch(() => undefined);
  await expect(page.locator('.ex-body')).toContainText('<img');
  await answers(page).first().click();
  await request.post(at(`${code}/repondre`), { data: { token, index: 0, choice: 'b', ms: 10 } });
  await expect(page.locator('.verdict')).toContainText('<img');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Perdu');
  await expect(page.locator('.review-list')).toContainText('<img');
  expect(await page.locator('#app img').count()).toBe(0);
  expect(await page.evaluate(() => 'pwned' in window)).toBe(false);
  other.abort();
});

test('leçon : chaque dialogue a son titre et son écoute, ceux écrits en plus le disent', async ({ page }) => {
  await start(page, '#reglages');
  const p = richRaw(), l = p.lessons[0];
  l.dialogue[0].title = 'Au marché';
  l.dialogue.push({ who: 'みか', jp: 'なしですか。', fr: 'C’est une poire ?', title: 'Le panier', extra: true }, { who: 'けん', jp: 'いいえ、ももです。', fr: 'Non, une pêche.' });
  l.sentences = [{ id: 's1', tokens: ['これは', 'もも', 'です'], fr: 'C’est une pêche.' }];
  await upload(page, JSON.stringify(p));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#cours/riche/un');
  await part(page, 'dialogues');
  const talks = page.locator('.talk');
  await expect(talks.locator('h2')).toHaveText(['Au marché', 'Le panier']);
  await expect(talks.nth(0).locator('.reply')).toHaveCount(3);
  await expect(talks.nth(1).locator('.reply')).toHaveCount(2);
  await expect(page.getByText('il n’est pas du cours')).toHaveCount(1);
  await expect(talks.nth(1)).toContainText('il n’est pas du cours');
  await click(page, 'Cacher le français');
  for (const fr of await page.locator('.reply .fr').all()) await expect(fr).toBeHidden();
  await page.locator('.fold > summary', { hasText: 'Les phrases de la leçon' }).click();
  await expect(page.locator('.fold')).toContainText('C’est une pêche.');
});

test('leçon : le verbe du vêtement s’apprend sur le corps, avant le texte', async ({ page }) => {
  await start(page, '#reglages');
  const p = richRaw();
  p.lessons[0].grammar = [{ id: 'porter', title: 'Porter', summary: 'Le verbe change avec l’endroit.', demo: 'habits', examples: [{ jp: '帽子[ぼうし]を かぶります。', fr: 'Je mets un chapeau.' }] }];
  p.lessons[0].goals = [{ say: 'Dire ce que l’on porte', rule: 'porter', rows: [{ label: 'La tête', jp: '帽子[ぼうし]を かぶります' }, { label: 'Le bas', jp: 'ズボンを はきます' }] }];
  await upload(page, JSON.stringify(p));
  await expect(page.locator('.packs li')).toHaveCount(2);
  await start(page, '#cours/riche/un/grammaire/porter');
  await expect(page.locator('.fitting')).toBeVisible({ timeout: 15_000 });
  const top = async (s: string) => (await page.locator(s).first().boundingBox())!.y;
  expect(await top('.fitting')).toBeLessThan(await top('.compare'));
  await expect(page.locator('.compare .garment canvas')).toHaveCount(2, { timeout: 15_000 });
});
