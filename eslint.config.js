import js from '@eslint/js';
import ts from 'typescript-eslint';
export default ts.config(
  { ignores: ['dist', 'coverage', 'test-results', 'playwright-report', 'private'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  { files: ['src/sw.template.js'], languageOptions: { globals: { self: 'readonly', caches: 'readonly', fetch: 'readonly', URL: 'readonly', Request: 'readonly', __FILES__: 'readonly', __THEMES__: 'readonly' } } },
  { files: ['deploy/**/*.mjs'], languageOptions: { globals: { Buffer: 'readonly', URL: 'readonly', console: 'readonly', process: 'readonly', setTimeout: 'readonly', clearTimeout: 'readonly', setInterval: 'readonly', clearInterval: 'readonly' } } },
  // Les tests fabriquent volontairement des fichiers invalides.
  { files: ['tests/**/*.ts'], rules: { '@typescript-eslint/no-explicit-any': 'off' } },
  {
    files: ['src/**/*.ts'],
    rules: {
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      // Le texte des leçons vient de fichiers importés : jamais de HTML brut.
      'no-restricted-properties': ['error',
        ...['innerHTML', 'outerHTML', 'insertAdjacentHTML'].map((property) => ({ property, message: 'Utiliser h() / jpNode().' })),
        { object: 'document', property: 'write' }],
    },
  },
);
