import { readFileSync } from 'node:fs';
import { configDefaults, defineConfig } from 'vitest/config';

const liveE2e = Boolean(process.env.LIVE_E2E);

export default defineConfig({
  plugins: [
    {
      name: 'svg-text-loader',
      enforce: 'pre',
      load(id) {
        if (id.endsWith('.svg')) {
          const svg = readFileSync(id, 'utf-8');
          return `export default ${JSON.stringify(svg)}`;
        }
      },
    },
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    exclude: liveE2e
      ? configDefaults.exclude
      : [...configDefaults.exclude, '**/*.e2e.test.*'],
  },
});

