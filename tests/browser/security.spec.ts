import { expect, test } from '@playwright/test';
import { demoRaw } from '../helpers';
import { SCREENS, TABS, start, tab, upload } from './helpers';

test('une leçon piégée s’affiche comme du texte, sans s’exécuter', async ({ page }) => {
  const evil = '<img src=x onerror="window.pwned=1"><script>window.pwned=1</script>';
  const p = demoRaw(); p.id = 'evil'; p.title = evil;
  const l = p.lessons[0]; l.title = evil; l.order = -0; l.summary = evil;
  l.vocab[0].fr = evil; l.vocab[0].gloss = { core: true, fr: '<img src=x onerror=x>' }; l.vocab[0].note = evil; l.grammar[0].title = evil; l.grammar[0].summary = evil;
  l.goals[0].say = evil; l.goals[0].fr = evil; l.goals[1] = { say: 'x', jp: evil, key: '<script>', fr: evil }; l.goals[3].rows[1].label = evil; l.points[0] = evil; l.sentences[0].fr = evil;
  await start(page, '#reglages');
  await upload(page, JSON.stringify(p));
  await expect(page.locator('.packs')).toContainText('<img');
  await tab(page, 'Cours');
  await expect(page.locator('main')).toContainText('<img');
  await page.locator('.lessons a[href="#cours/evil/gare"]').click();
  await expect(page.locator('main')).toContainText('onerror');
  const pages = await page.locator('.plan a, .counts a').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
  expect(pages.length).toBeGreaterThan(6);
  for (const to of pages) {
    await start(page, to);
    for (const what of ['.fold', '.entry']) await page.locator(what).evaluateAll((es) => es.forEach((e) => { (e as HTMLDetailsElement).open = true; }));
    if (/tai$|but-2|dialogue|mots/.test(to)) await expect(page.locator('main')).toContainText('onerror');
  }
  await start(page, '#glossaire/verbes'); await expect(page.locator('main')).toContainText('<img src=x');
  await start(page, `#glossaire/noter/${encodeURIComponent('<img src=x onerror="window.pwned=1">')}`); await expect(page.getByRole('textbox', { name: 'En français' })).toHaveValue(/<img/);
  await start(page, '#glossaire/noter/%E0%A4%A'); await expect(page.locator('form')).toBeVisible(); // adresse abîmée
  for (const [hash] of SCREENS) await start(page, hash);
  expect(await page.evaluate(() => (window as any).pwned)).toBeUndefined();
  expect(await page.locator('#app img, #app script').count()).toBe(0);
});

test('un fichier refusé est expliqué et ne change rien', async ({ page }) => {
  await start(page, '#reglages');
  for (const bad of ['pas du json', '{"format":"nihongo-tabi-pack","__proto__":{"x":1}}', '{"a":1}']) {
    await upload(page, bad);
    await expect(page.locator('#toast.show.bad')).toBeVisible();
  }
  await expect(page.locator('.packs li')).toHaveCount(1);
});

test('la politique de sécurité bloque scripts ajoutés, eval et envois vers l’extérieur', async ({ page }) => {
  await start(page, '#reglages');
  const r = await page.evaluate(async () => {
    const s = document.createElement('script'); s.textContent = 'window.inline=1'; document.body.append(s);
    // Dans un minuteur : Playwright désactive la protection pendant son propre appel.
    const evaled = await new Promise<boolean>((ok) => setTimeout(() => { try { ok((0, eval)('1') === 1); } catch { ok(false); } }, 50));
    const sent = await fetch('https://example.com/?data=1').then(() => true, () => false);
    return { inline: 'inline' in window, evaled, sent };
  });
  expect(r).toEqual({ inline: false, evaled: false, sent: false });
});

test('aucune requête externe, aucun cookie, aucune violation pendant l’usage normal', async ({ page, context, baseURL }) => {
  const outside: string[] = [], violations: string[] = [];
  page.on('request', (q) => { if (!q.url().startsWith(baseURL!) && !/^(data|blob):/.test(q.url())) outside.push(q.url()); });
  page.on('console', (m) => { if (/Content Security Policy|Refused/.test(m.text())) violations.push(m.text()); });
  await start(page);
  for (const [name] of TABS) await tab(page, name);
  for (const [hash] of SCREENS) await start(page, hash);
  await page.locator('.flash').waitFor();
  await start(page, '#kanji/demo/gare/k-mizu');
  await page.getByRole('button', { name: 'Revoir le tracé' }).click();
  expect({ outside, violations, cookies: await context.cookies() }).toEqual({ outside: [], violations: [], cookies: [] });
});
