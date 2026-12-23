import { expect, test } from '@playwright/test';
import { demoRaw } from '../helpers';
import { start, upload } from './player';

test('une leçon piégée s’affiche comme du texte, sans s’exécuter', async ({ page }) => {
  const evil = '<img src=x onerror="window.pwned=1"><script>window.pwned=1</script>';
  const p = demoRaw(); p.id = 'evil'; p.title = evil;
  const l = p.lessons[0]; l.title = evil; l.order = -0; l.summary = evil;
  l.vocab[0].fr = evil; l.vocab[0].note = evil; l.grammar[0].title = evil; l.grammar[0].summary = evil;
  l.quests[0].speaker = evil; l.quests[0].intro[0].fr = evil;
  await start(page, '#sac');
  await upload(page, JSON.stringify(p));
  await expect(page.locator('.packs')).toContainText('<img');
  await page.getByText('Carnet', { exact: true }).click();
  await page.locator('.entry').evaluateAll((es) => es.forEach((e) => { (e as HTMLDetailsElement).open = true; }));
  await expect(page.locator('.results')).toContainText('onerror');
  await page.getByText('Cartes', { exact: true }).click();
  await page.getByText('Aventure', { exact: true }).click();
  await page.locator('.stage[data-ready]').waitFor();
  expect(await page.evaluate(() => (window as any).pwned)).toBeUndefined();
  expect(await page.locator('#app img, #app script').count()).toBe(0);
});

test('un fichier refusé est expliqué et ne change rien', async ({ page }) => {
  await start(page, '#sac');
  for (const bad of ['pas du json', '{"format":"nihongo-tabi-pack","__proto__":{"x":1}}', '{"a":1}']) {
    await upload(page, bad);
    await expect(page.locator('#toast.show.bad')).toBeVisible();
  }
  await expect(page.locator('.packs li')).toHaveCount(1);
});

test('la politique de sécurité bloque scripts ajoutés, eval et envois vers l’extérieur', async ({ page }) => {
  await start(page, '#sac');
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
  for (const t of ['Carnet', 'Atelier', 'Cartes', 'Sac', 'Aventure']) await page.getByRole('navigation').getByText(t).click();
  await page.locator('.stage[data-ready]').waitFor();
  expect({ outside, violations, cookies: await context.cookies() }).toEqual({ outside: [], violations: [], cookies: [] });
});
