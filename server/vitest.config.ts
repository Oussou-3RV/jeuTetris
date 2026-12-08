import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      // index.ts ne fait que démarrer le serveur : il est vérifié à la main.
      include: ['src/**'],
      exclude: ['src/index.ts'],
      reporter: ['text-summary', 'text'],
    },
  },
});
