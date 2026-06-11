import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Build-time only; avoids pulling in @types/node for one variable.
declare const process: { env: Record<string, string | undefined> };

export default defineConfig({
  root: 'src/web',
  // GitHub Pages serves from /<repo>/ — set DEMO_BASE in that build.
  base: process.env.DEMO_BASE || '/',
  plugins: [react()],
  build: {
    outDir: '../../dist/web',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
});
