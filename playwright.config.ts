import { defineConfig, devices } from '@playwright/test';

// BASE_URL permet de lancer les tests de fumée sur le site en ligne.
const baseURL = process.env['BASE_URL'] ?? 'http://localhost:4173/';
const project = (name: string) => ({ name, testMatch: `${name}.spec.ts` });

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: 0,
  timeout: 45_000,
  reporter: process.env['CI'] ? [['github'], ['list']] : 'list',
  use: { ...devices['Pixel 7'], baseURL, locale: 'fr-FR', screenshot: 'only-on-failure' },
  projects: [
    project('smoke'), project('e2e'), project('security'), project('regression'), project('defi'),
    // Mesures : après les autres, pour ne pas partager le processeur.
    { ...project('perf'), dependencies: process.env['PERF_ALONE'] ? [] : ['smoke', 'e2e', 'security', 'regression', 'defi'], fullyParallel: false },
  ],
  ...(process.env['BASE_URL'] ? {} : { webServer: { command: 'npx vite preview --port 4173 --strictPort', url: baseURL, reuseExistingServer: !process.env['CI'], env: { DEFI_RYTHME: '{"countdown":500,"reveal":700}' } } }),
});
