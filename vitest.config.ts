import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: { include: ['src/domain/**', 'src/storage/**'], thresholds: { lines: 90, functions: 90, branches: 80 } },
  },
});
