import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-motion', test: /node_modules[\\/]motion/ },
            { name: 'vendor-radix', test: /node_modules[\\/]radix-ui/ },
            { name: 'vendor-router', test: /node_modules[\\/]react-router/ },
          ],
        },
      },
    },
  },
});
