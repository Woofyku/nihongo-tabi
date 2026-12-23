import { expect, type Page } from '@playwright/test';
import { conjugate } from '../../src/domain/conjugation';
import type { StepData } from '../../src/domain/pack';
import { demoPack } from '../helpers';

export const lesson = demoPack().lessons[0]!;

export async function start(page: Page, hash = ''): Promise<void> {
  await page.goto(`./${hash}`);
  if (!hash) await page.locator('.stage[data-ready]').waitFor();
}
const pick = (page: Page, box: string, value: string) => page.locator(`${box} .tile[data-value="${value}"]`).first().click();

export async function answer(page: Page, step: StepData): Promise<void> {
  const ex = page.locator(`.exercise[data-type=${step.type}]`);
  await expect(ex).toBeVisible();
  if (step.type === 'conjugate') {
    const v = lesson.vocab.find((x) => x.id === step.vocab)!;
    const c = conjugate({ jp: v.jp, group: v.group! }, step.form);
    await pick(page, '.choices.stem', c.stem); await pick(page, '.choices.ending', c.ending);
  } else if (step.type === 'choice') await ex.locator('.tile').nth(step.answer).click();
  else {
    const s = lesson.sentences.find((x) => x.id === step.sentence)!;
    if (step.type === 'particle') await pick(page, '.choices', s.tokens[s.particle!]!);
    else for (const t of s.tokens) await pick(page, '.bank', t);
  }
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.locator('.verdict.good')).toBeVisible();
  await page.getByRole('button', { name: 'Continuer' }).click();
}

export async function playQuest(page: Page, index: number): Promise<void> {
  const q = lesson.quests[index]!;
  await expect(page.locator('.goal strong')).toHaveText(q.goal);
  await page.getByRole('button', { name: 'Y aller' }).click();
  await expect(page.locator('.sheet')).toBeVisible();
  for (let i = 0; i < q.intro.length; i++) await page.getByRole('button', { name: 'Continuer' }).click();
  await page.getByRole('button', { name: 'J’essaie' }).click();
  for (const s of q.steps) await answer(page, s);
  for (let i = 0; i < q.outro.length; i++) await page.getByRole('button', { name: 'Continuer' }).click();
  await expect(page.getByText('Nouvel outil dans ton sac')).toBeVisible();
  await page.getByRole('button', { name: 'Continuer le voyage' }).click();
  await expect(page.locator('.sheet')).toBeHidden();
}

export const upload = (page: Page, text: string, name = 'lecon.json') =>
  page.locator('input[type=file]').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });
