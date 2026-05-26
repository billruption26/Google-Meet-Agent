import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, cpSync } from 'fs';

function copyStaticFiles() {
  return {
    name: 'copy-static-files',
    closeBundle() {
      copyFileSync(resolve(__dirname, 'manifest.json'), resolve(__dirname, 'dist/manifest.json'));
      cpSync(resolve(__dirname, 'public'), resolve(__dirname, 'dist'), { recursive: true });
    },
  };
}

export default defineConfig({
  plugins: [react(), copyStaticFiles()],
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
    emptyOutDir: true,
    rollupOptions: {
      input: {
        'service-worker': resolve(__dirname, 'src/background/service-worker.ts'),
        'sidepanel': resolve(__dirname, 'sidepanel/index.html'),
        'options': resolve(__dirname, 'options/index.html'),
      },
      output: {
        entryFileNames: (chunk) => {
          if (chunk.name === 'service-worker') return '[name].js';
          return 'assets/[name]-[hash].js';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
});
