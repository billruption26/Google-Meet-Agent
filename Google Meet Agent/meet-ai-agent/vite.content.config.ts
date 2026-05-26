import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@/shared': resolve(__dirname, 'src/shared'),
      '@/ai': resolve(__dirname, 'src/ai'),
      '@/integrations': resolve(__dirname, 'src/integrations'),
      '@/persistence': resolve(__dirname, 'src/persistence'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, 'src/content/index.ts'),
      formats: ['iife'],
      name: 'MeetContent',
      fileName: () => 'content.js',
    },
  },
});
