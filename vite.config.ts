import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base relativa: el mismo build sirve en https://usuario.github.io/<repo>/ y en cualquier subcarpeta.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
        entryFileNames: 'assets/app.js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
});
