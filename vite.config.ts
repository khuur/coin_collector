import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { serviceWorker } from './vite/serviceWorker.ts';

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), serviceWorker()],
  resolve: { alias: { '@': path('./src'), '@shared': path('./shared') } },
  build: { assetsInlineLimit: 0 },
  server: { proxy: { '/api': 'http://localhost:8080' } },
  test: {
    globals: true,
    restoreMocks: true,
    // Logika teče v Nodu, komponente (.tsx) pa v navideznem brskalniku.
    projects: [
      {
        extends: true,
        test: {
          name: 'logika',
          include: ['{src,server,shared}/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        extends: true,
        test: {
          name: 'komponente',
          include: ['src/**/*.test.tsx'],
          environment: 'jsdom',
          setupFiles: './src/test/setup.ts',
        },
      },
    ],
  },
});
