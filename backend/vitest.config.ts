import { defineConfig } from 'vitest/config';

// On Windows, starting Vitest from a lowercase drive (c:\…) makes it load itself twice, under
// c:\ and C:\, and every file then fails with "Vitest failed to find the current suite".
// Changing the directory here is too late, so stop with a message that says what to do.
if (/^[a-z]:/.test(process.cwd())) {
  throw new Error(
    `Run the tests from ${process.cwd()[0].toUpperCase()}${process.cwd().slice(1)} ` +
      `(an uppercase drive letter). From ${process.cwd()} Vitest loads itself twice.`,
  );
}

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./test/setup.ts'],
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
    // Tests share one Neon database, so files run one after another.
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/server.ts', 'src/index.ts'],
      reporter: ['text', 'html'],
    },
  },
});
