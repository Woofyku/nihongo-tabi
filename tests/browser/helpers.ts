import type { Page } from '@playwright/test';

export async function start(page: Page, hash = '#cours'): Promise<void> {
  await page.goto(`./${hash}`);
  await page.locator('#view main').waitFor();
}
export const tab = (page: Page, name: string) => page.getByRole('link', { name, exact: true }).click();
export const upload = (page: Page, text: string, name = 'lecon.json') =>
  page.locator('input[type=file]').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });
export const TABS = [['Cours', 'Que veux-tu revoir ?'], ['Verbes', 'Verbes'], ['Adjectifs', 'Adjectifs'], ['Compter', 'Classificateurs'], ['Exercices', 'Exercices'], ['Cartes', 'Cartes'], ['Réglages', 'Réglages']] as const;
