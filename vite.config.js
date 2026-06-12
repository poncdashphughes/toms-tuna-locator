import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig(({ command }) => ({
  // Production builds are served from https://<user>.github.io/toms-tuna-locator/
  base: command === 'build' ? '/toms-tuna-locator/' : '/',
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
}));
