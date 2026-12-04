import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@asset': path.resolve(__dirname, 'asset'),
      '@animation': path.resolve(__dirname, 'animation'),
    },
  },
  assetsInclude: ['**/*.glb', '**/*.gltf', '**/*.webp'],
  server: {
    fs: {
      allow: ['.'],
    },
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      // ART-14R: explicit independent review page; production entry remains unchanged.
      input: {
        main: path.resolve(__dirname, 'index.html'),
        cinematicReview: path.resolve(__dirname, 'docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/visual-resource-lab-265/index.html'),
      },
      output: {
        manualChunks: {
          three: ['three'],
          react: ['react', 'react-dom'],
        },
      },
    },
  },
});
