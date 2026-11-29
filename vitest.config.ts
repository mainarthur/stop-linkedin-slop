import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts'],
    exclude: ['**/node_modules/**', 'tests/unit/theme.test.ts'],
    globals: true,
    restoreMocks: true,
  },
});
