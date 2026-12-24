import type { Page } from '@playwright/test';

export async function start(page: Page, hash = '#cours'): Promise<void> {
  await page.goto(`./${hash}`);
  await page.locator('#view main').waitFor();
}
export const tab = (page: Page, name: string) => page.getByRole('link', { name, exact: true }).click();
export const upload = (page: Page, text: string, name = 'lecon.json') =>
  page.locator('input[type=file]').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });
export const TABS = [['Cours', 'Que veux-tu revoir ?'], ['Repères', 'Repères'], ['Réviser', 'Réviser'], ['Réglages', 'Réglages']] as const;
/** Écrans sans onglet, et leur titre. */
export const SCREENS = [['#grammaire', 'Grammaire'], ['#verbes', 'Verbes'], ['#adjectifs', 'Adjectifs'], ['#kanji', 'Kanji'], ['#kana', 'Kana'], ['#compter', 'Classificateurs'], ['#heure', 'L’heure'], ['#corps', 'Le corps'], ['#nuances', 'Nuances'], ['#formes', 'Formes'], ['#calendrier', 'Le calendrier'], ['#fetes', 'Fêtes et culture'], ['#habits', 'Les habits'], ['#cartes', 'Cartes']] as const;
/** Ouvre une partie de leçon, puis une de ses rubriques. */
export const part = (page: Page, name: string) => page.getByRole('group', { name: 'Partie de la leçon' }).getByRole('button', { name }).click();
export const unfold = (page: Page, name: string) => page.locator('.fold > summary', { hasText: name }).first().click();
export const back = (page: Page) => page.locator('.back-link').click();
