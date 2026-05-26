import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@/shared': resolve(__dirname, 'src/shared'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, 'src/offscreen/offscreen.ts'),
      formats: ['iife'],
      name: 'MeetOffscreen',
      fileName: () => 'offscreen.js',
    },
  },
});
