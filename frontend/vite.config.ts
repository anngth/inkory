import { defineConfig } from 'vite';
import vinext from 'vinext';
import path from 'node:path';

export default defineConfig({
  plugins: [vinext()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: { port: 5173 },
  // Pre-bundle deps that are only reached via lazy import (editor preview),
  // so the dev server doesn't re-optimize and reload the page mid-edit.
  optimizeDeps: {
    include: ['react-markdown', 'remark-gfm', 'react-syntax-highlighter/dist/esm/prism'],
  },
});
