import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    fileParallelism: false,
    include: [
      'test/config.test.ts',
      'test/migrate.test.ts',
      'test/repository.test.ts',
      'test/spec.test.ts',
      'test/tools.test.ts',
      'test/e2e.test.ts',
    ],
  },
});
