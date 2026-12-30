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
export const SCREENS = [['#grammaire', 'Grammaire'], ['#verbes', 'Verbes'], ['#verbes/conjuguer', 'Verbes'], ['#exercices/defi', 'Défi à deux'], ['#adjectifs', 'Adjectifs'], ['#kanji', 'Kanji'], ['#glossaire', 'Mots de A à Z'], ['#glossaire/miens', 'Mots de A à Z'], ['#glossaire/noter', 'Écrire un mot'], ['#exercices/lecons', 'Plusieurs leçons'], ['#cartes/francais', 'En japonais'], ['#kana', 'Kana'], ['#kana/き', 'き'], ['#verbes/machine', 'Verbes'], ['#compter', 'Classificateurs'], ['#heure', 'L’heure'], ['#corps', 'Le corps'], ['#nuances', 'Nuances'], ['#formes', 'Formes'], ['#calendrier', 'Le calendrier'], ['#fetes', 'Fêtes et culture'], ['#habits', 'Les habits'], ['#cartes', 'Cartes']] as const;
/** Ouvre une partie de leçon, puis une de ses rubriques. */
/** Une tuile du plan d'une leçon : un point, le dialogue, les mots, les kanji ou les tableaux. */
export const part = (page: Page, name: string) => page.locator('.plan a, .counts a').filter({ hasText: name }).first().click();
export const unfold = (page: Page, name: string) => page.locator('.fold > summary', { hasText: name }).first().click();
export const back = (page: Page) => page.locator('.back-link').click();

/** Une voix japonaise de théâtre : elle ne fait pas de bruit, mais retient ce qu'on lui demande (`spoken`). */
export const giveVoice = (page: Page, langs = ['fr-FR', 'ja_JP']) => page.addInitScript((all) => {
  const w = window as unknown as { said: { text: string; rate: number; pitch: number; lang: string }[]; pace?: number };
  w.said = [];
  let now: SpeechSynthesisUtterance | null = null;
  const over = (u: SpeechSynthesisUtterance): void => { if (now === u) { now = null; u.onend?.({} as SpeechSynthesisEvent); } };
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class { constructor(public text: string) {} } });
  Object.defineProperty(window, 'speechSynthesis', { value: {
    getVoices: () => all.map((lang) => ({ lang, name: lang, localService: true })),
    speak(u: SpeechSynthesisUtterance) { w.said.push({ text: u.text, rate: u.rate, pitch: u.pitch, lang: u.lang }); now = u; setTimeout(over, w.pace ?? 60, u); },
    cancel() { const u = now; now = null; if (u) setTimeout(() => u.onerror?.({ error: 'interrupted' } as SpeechSynthesisErrorEvent), 0); },
  } });
}, langs);
export const spoken = (page: Page) => page.evaluate(() => (window as unknown as { said: { text: string; rate: number; pitch: number; lang: string }[] }).said);
