import { configDefaults, defineConfig } from 'vitest/config';

const liveE2e = Boolean(process.env.LIVE_E2E);

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    exclude: liveE2e
      ? configDefaults.exclude
      : [...configDefaults.exclude, '**/*.e2e.test.*'],
  },
});

