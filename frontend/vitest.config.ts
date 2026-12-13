import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // Not node_modules/.vite: a running dev server re-optimizes that cache, and Vitest then
  // loads a second copy of itself ("failed to find the current suite").
  cacheDir: 'node_modules/.vitest',
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
});
