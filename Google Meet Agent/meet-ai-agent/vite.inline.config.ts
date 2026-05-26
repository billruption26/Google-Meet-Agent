import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, 'src/content/meet-inline.ts'),
      formats: ['iife'],
      name: 'MeetInline',
      fileName: () => 'meet-inline.js',
    },
  },
});
